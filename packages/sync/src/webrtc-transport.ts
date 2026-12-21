import { joinRoom as joinNostrRoom, resumeRelayReconnection } from 'trystero/nostr';
import { createMultiTransport } from './multi-transport';
import { createNostrRelayTransport } from './nostr-relay-transport';
import { MAX_MESSAGE_BYTES } from './protocol';
import {
  MAX_EARLY_MESSAGES,
  type ConnectionInfo,
  type SyncTransport,
  type TransportHandlers,
} from './transport';
import { createWsRelayTransport, normalizeRelayUrl } from './ws-relay-transport';

/**
 * Identifica o app nos relays de sinalização (separa as nossas salas das de outros apps).
 * Continua com o nome antigo de propósito: mudá-lo separaria a mesa de quem está numa
 * versão anterior à mudança de nome (Tabularium).
 */
export const APP_ID = 'tabula-rpg';

/**
 * Relays públicos Nostr usados na sinalização da sessão.
 * Mantém os 4 relays ativos da escolha padrão do Trystero para `tabula-rpg` (compatibilidade
 * com versões anteriores) e troca o relay fora do ar por 3 relays públicos estáveis.
 */
export const SESSION_RELAYS = [
  'wss://nos.lol',
  'wss://relay.degmods.com',
  'wss://relay.grigic.org',
  'wss://nostr.rblb.it',
  'wss://relay.primal.net',
  'wss://nostr.mom',
] as const;

/** URL padrão do relay WebSocket próprio (Cloudflare Workers), usada como fallback automático. */
export const DEFAULT_RELAY_URL = 'wss://tabularium-relay.paulovin70.workers.dev';

let activeRooms = 0;
let stopWakeListeners: (() => void) | null = null;

/**
 * Acorda a reconexão dos relays assim que o aparelho volta da suspensão (celular/aba)
 * ou recupera rede, evitando esperar o intervalo longo de backoff do WebSocket.
 */
function retainWakeListeners(): () => void {
  activeRooms += 1;
  if (activeRooms === 1 && typeof window !== 'undefined' && typeof document !== 'undefined') {
    const wake = () => {
      if (document.visibilityState === 'hidden') return;
      resumeRelayReconnection();
    };
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    stopWakeListeners = () => {
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeRooms = Math.max(0, activeRooms - 1);
    if (activeRooms === 0) {
      stopWakeListeners?.();
      stopWakeListeners = null;
    }
  };
}

export interface WebRtcRoom {
  /** Sala: o ID da campanha. */
  roomId: string;
  /** Segredo da campanha: cifra os dados de conexão trocados pelos relays públicos. */
  secret: string;
  /** URL opcional do relay WebSocket próprio (ex.: `wss://tabularium-relay.paulovin70.workers.dev`). */
  relayUrl?: string | undefined;
}

type TrysteroRoom = ReturnType<typeof joinNostrRoom>;

function wrapTrysteroRoom(room: TrysteroRoom, onLeave?: () => void): SyncTransport {
  let handlers: TransportHandlers | null = null;
  const failures: string[] = [];
  const peers = new Set<string>();
  const early: [string, Uint8Array][] = [];
  const channel = room.makeAction<Uint8Array>('sessao');

  room.onPeerJoin = (peerId) => {
    peers.add(peerId);
    handlers?.onPeerJoin(peerId);
  };
  room.onPeerLeave = (peerId) => {
    peers.delete(peerId);
    handlers?.onPeerLeave(peerId);
  };
  channel.onMessage = (payload, { peerId }) => {
    const data: unknown = payload;
    const bytes =
      data instanceof Uint8Array
        ? data
        : data instanceof ArrayBuffer
          ? new Uint8Array(data)
          : ArrayBuffer.isView(data)
            ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
            : null;
    if (!bytes) return;
    if (handlers) handlers.onMessage(peerId, bytes);
    else if (early.length < MAX_EARLY_MESSAGES) early.push([peerId, bytes]);
  };

  return {
    send(peerId, data) {
      if (peers.has(peerId)) void channel.send(data, { target: peerId });
    },
    setHandlers(next) {
      handlers = next;
      for (const peerId of peers) next.onPeerJoin(peerId);
      for (const peerId of failures.splice(0)) next.onConnectionFailure?.(peerId);
      for (const [peerId, bytes] of early.splice(0)) next.onMessage(peerId, bytes);
    },
    leave: async () => {
      onLeave?.();
      await room.leave();
    },
    connectionInfo: async (peerId) => {
      const connection = room.getPeers()[peerId];
      return connection ? readConnectionInfo(connection) : null;
    },
  };
}

/**
 * Transporte real em camadas, sem configuração pelo usuário:
 * 1. WebRTC direto via Nostr (compatível com versões anteriores);
 * 2. Relay cifrado na porta 443 (`wss://`, AES-256-GCM) ativado automaticamente se o
 *    WebRTC direto demorar (4,5 s) ou falhar (4G/5G CGNAT, NAT simétrico, firewalls).
 *
 * Só funciona no navegador; os testes usam `MemoryNetwork`.
 */
export function createWebRtcTransport({ roomId, secret, relayUrl }: WebRtcRoom): SyncTransport {
  const releaseWake = retainWakeListeners();

  let nostrFailure: ((peerId: string) => void) | undefined;

  const nostrRoom = joinNostrRoom(
    {
      appId: APP_ID,
      password: secret,
      maxReceiveBytes: MAX_MESSAGE_BYTES,
      relayConfig: { urls: [...SESSION_RELAYS], redundancy: SESSION_RELAYS.length },
      rtcConfig: { iceCandidatePoolSize: 4 },
    },
    roomId,
    { onJoinError: ({ peerId }) => nostrFailure?.(peerId) },
  );
  const nostrLayer = wrapTrysteroRoom(nostrRoom, releaseWake);
  const nostrSetHandlers = nostrLayer.setHandlers.bind(nostrLayer);
  nostrLayer.setHandlers = (next) => {
    nostrFailure = next.onConnectionFailure;
    nostrSetHandlers(next);
  };

  const dedicatedUrl = normalizeRelayUrl(relayUrl ?? DEFAULT_RELAY_URL);
  const relayFallback = dedicatedUrl
    ? createWsRelayTransport({ roomId, secret, relayUrl: dedicatedUrl })
    : createNostrRelayTransport({ roomId, secret });

  return createMultiTransport({
    primaries: [{ prefix: 'n', transport: nostrLayer }],
    fallback: relayFallback,
    // Com relay próprio dedicado, cai em 3 s se o WebRTC direto não fechar.
    fallbackDelayMs: dedicatedUrl ? 3_000 : 4_500,
  });
}

/**
 * Lê nas estatísticas do WebRTC o par de candidatos em uso: se a conexão é direta ou passa
 * por um servidor de retransmissão, e a latência de ida e volta.
 */
async function readConnectionInfo(connection: RTCPeerConnection): Promise<ConnectionInfo | null> {
  let stats: RTCStatsReport;
  try {
    stats = await connection.getStats();
  } catch {
    return null;
  }
  const byId = new Map<string, Record<string, unknown>>();
  let selectedPairId: string | undefined;
  stats.forEach((report: Record<string, unknown> & { id: string; type: string }) => {
    byId.set(report.id, report);
    if (report.type === 'transport' && typeof report.selectedCandidatePairId === 'string') {
      selectedPairId = report.selectedCandidatePairId;
    }
  });
  const pair =
    (selectedPairId ? byId.get(selectedPairId) : undefined) ??
    [...byId.values()].find(
      (report) =>
        report.type === 'candidate-pair' &&
        report.state === 'succeeded' &&
        report.nominated === true,
    );
  if (!pair) return null;
  const local = byId.get(String(pair.localCandidateId));
  const remote = byId.get(String(pair.remoteCandidateId));
  const types = [local?.candidateType, remote?.candidateType];
  const path: ConnectionInfo['path'] = types.includes('relay') ? 'retransmitida' : 'direta';
  const rtt = pair.currentRoundTripTime;
  return { path, rttMs: typeof rtt === 'number' ? Math.round(rtt * 1000) : null };
}
