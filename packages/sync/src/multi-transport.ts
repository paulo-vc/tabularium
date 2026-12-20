import type { EncryptedRelayTransport } from './nostr-relay-transport';
import type { ConnectionInfo, SyncTransport, TransportHandlers } from './transport';

export interface PrimaryLayer {
  /** Prefixo curto para isolar `peerId` desta camada (ex.: `'n'`, `'m'`). */
  prefix: string;
  transport: SyncTransport;
}

/** Tempo sem nenhum par WebRTC direto antes de acionar o relay cifrado na porta 443. */
export const DEFAULT_FALLBACK_DELAY_MS = 4_500;

/**
 * Combina múltiplas camadas de transporte (`primary`: WebRTC direto por Nostr + MQTT;
 * `fallback`: relay cifrado na porta 443) atrás de um único `SyncTransport`.
 *
 * - As camadas primárias conectam em paralelo (quem fechar primeiro ganha).
 * - O fallback fica em escuta passiva; se nenhum par primário conectar dentro de
 *   `fallbackDelayMs`, ou se qualquer camada primária reportar `onConnectionFailure`
 *   (CGNAT / NAT simétrico), o fallback é ativado automaticamente.
 */
export function createMultiTransport({
  primaries,
  fallback,
  fallbackDelayMs = DEFAULT_FALLBACK_DELAY_MS,
}: {
  primaries: readonly PrimaryLayer[];
  fallback?: EncryptedRelayTransport | undefined;
  fallbackDelayMs?: number | undefined;
}): SyncTransport {
  let handlers: TransportHandlers | null = null;
  let closed = false;
  const primaryPeers = new Set<string>();
  const allPeers = new Map<string, { layer: SyncTransport; rawId: string }>();

  let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
  const clearFallbackTimer = () => {
    clearTimeout(fallbackTimer);
    fallbackTimer = undefined;
  };

  const activateFallback = () => {
    if (closed || !fallback) return;
    clearFallbackTimer();
    fallback.activate();
  };

  const scheduleFallback = () => {
    if (closed || !fallback || primaryPeers.size > 0 || fallbackTimer !== undefined) return;
    fallbackTimer = setTimeout(() => {
      fallbackTimer = undefined;
      if (!closed && primaryPeers.size === 0) fallback.activate();
    }, fallbackDelayMs);
  };

  const wireLayer = (prefix: string, layer: SyncTransport, isPrimary: boolean) => {
    const tag = (rawId: string) => `${prefix}:${rawId}`;
    layer.setHandlers({
      onPeerJoin: (rawId) => {
        if (closed) return;
        const id = tag(rawId);
        allPeers.set(id, { layer, rawId });
        if (isPrimary) {
          primaryPeers.add(id);
          clearFallbackTimer();
        }
        handlers?.onPeerJoin(id);
      },
      onPeerLeave: (rawId) => {
        if (closed) return;
        const id = tag(rawId);
        allPeers.delete(id);
        if (isPrimary) {
          primaryPeers.delete(id);
          if (primaryPeers.size === 0) scheduleFallback();
        }
        handlers?.onPeerLeave(id);
      },
      onMessage: (rawId, data) => {
        if (closed) return;
        handlers?.onMessage(tag(rawId), data);
      },
      onConnectionFailure: (rawId) => {
        if (closed) return;
        if (isPrimary && primaryPeers.size === 0) {
          // Falha direta de WebRTC/ICE: ativa o relay cifrado imediatamente, sem esperar.
          activateFallback();
        }
        handlers?.onConnectionFailure?.(tag(rawId));
      },
    });
  };

  for (const { prefix, transport } of primaries) {
    wireLayer(prefix, transport, true);
  }
  if (fallback) {
    wireLayer('r', fallback, false);
    scheduleFallback();
  }

  return {
    send(peerId, data) {
      if (closed) return;
      const target = allPeers.get(peerId);
      if (target) target.layer.send(target.rawId, data);
    },
    setHandlers(next) {
      handlers = next;
      for (const peerId of allPeers.keys()) next.onPeerJoin(peerId);
    },
    async leave() {
      if (closed) return;
      closed = true;
      clearFallbackTimer();
      allPeers.clear();
      primaryPeers.clear();
      const all: SyncTransport[] = [...primaries.map((p) => p.transport)];
      if (fallback) all.push(fallback);
      await Promise.allSettled(all.map((t) => t.leave()));
    },
    async connectionInfo(peerId): Promise<ConnectionInfo | null> {
      const target = allPeers.get(peerId);
      if (!target) return null;
      return (await target.layer.connectionInfo?.(target.rawId)) ?? null;
    },
  };
}
