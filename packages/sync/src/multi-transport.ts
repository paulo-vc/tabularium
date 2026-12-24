import type { EncryptedRelayTransport } from './nostr-relay-transport';
import type { ConnectionInfo, SyncTransport, TransportHandlers } from './transport';

export interface PrimaryLayer {
  /** Prefixo curto para isolar `peerId` desta camada (ex.: `'n'`, `'m'`). */
  prefix: string;
  transport: SyncTransport;
}

/** Tempo sem nenhum par WebRTC direto antes de acionar o relay cifrado na porta 443. */
export const DEFAULT_FALLBACK_DELAY_MS = 4_500;

/** De quanto em quanto tempo chamar pelo relay enquanto ainda falta alguém. */
export const FALLBACK_RETRY_MS = 1_000;

/**
 * Combina múltiplas camadas de transporte (`primary`: WebRTC direto por Nostr + MQTT;
 * `fallback`: relay cifrado na porta 443) atrás de um único `SyncTransport`.
 *
 * - As camadas primárias conectam em paralelo (quem fechar primeiro ganha).
 * - O fallback fica em escuta passiva; se faltar alguém por `fallbackDelayMs`, ou se uma
 *   camada primária reportar `onConnectionFailure` (CGNAT / NAT simétrico), ele é ativado,
 *   e de novo a cada `FALLBACK_RETRY_MS`, até não faltar mais.
 * - Falta alguém quando não há nenhum par primário ou, se quem usa o transporte procura uma
 *   pessoa certa (`setSeeking`), enquanto ela não aparecer: estar ligado direto a outro
 *   jogador não ajuda quem não alcança o Mestre.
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

  let seeking: boolean | null = null;
  const missing = () => seeking ?? primaryPeers.size === 0;

  const scheduleFallback = (delayMs = fallbackDelayMs) => {
    if (closed || !fallback || !missing() || fallbackTimer !== undefined) return;
    fallbackTimer = setTimeout(() => {
      fallbackTimer = undefined;
      if (closed || !missing()) return;
      fallback.activate();
      scheduleFallback(FALLBACK_RETRY_MS);
    }, delayMs);
  };
  const review = () => {
    if (missing()) scheduleFallback();
    else clearFallbackTimer();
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
          review();
        }
        handlers?.onPeerJoin(id);
      },
      onPeerLeave: (rawId) => {
        if (closed) return;
        const id = tag(rawId);
        allPeers.delete(id);
        if (isPrimary) {
          primaryPeers.delete(id);
          review();
        }
        handlers?.onPeerLeave(id);
      },
      onMessage: (rawId, data) => {
        if (closed) return;
        handlers?.onMessage(tag(rawId), data);
      },
      onConnectionFailure: (rawId) => {
        if (closed) return;
        // Falha direta de WebRTC/ICE: ativa o relay cifrado imediatamente, sem esperar.
        if (isPrimary && missing()) fallback?.activate(true);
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
    setSeeking(next) {
      seeking = next;
      review();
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
