import type { EncryptedRelayTransport } from './nostr-relay-transport';
import { createRelayCrypto, type RelayCrypto } from './relay-crypto';
import { MAX_EARLY_MESSAGES, type ConnectionInfo, type TransportHandlers } from './transport';

const PING_MS = 20_000;
const RECONNECT_MS = 2_500;

const enc = new TextEncoder();
const dec = new TextDecoder();

type RelayWire = { t: 'hi'; ts: number } | { t: 'ack'; ts: number } | { t: 'msg'; d: string };

type ServerMessage =
  | { t: 'peers'; ids: string[] }
  | { t: 'join'; id: string }
  | { t: 'leave'; id: string }
  | { t: 'msg'; from: string; d: string }
  | { t: 'pong'; ts: number };

function randomId(len = 12): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => (b % 36).toString(36)).join('');
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array | null {
  try {
    const binary = atob(value);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

/** Normaliza uma URL de relay (aceita `https://`, `http://`, `wss://`, `ws://`) ou retorna `null`. */
export function normalizeRelayUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const withScheme = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `wss://${trimmed}`;
    const url = new URL(withScheme);
    if (url.protocol === 'https:') url.protocol = 'wss:';
    else if (url.protocol === 'http:') url.protocol = 'ws:';
    if (url.protocol !== 'wss:' && url.protocol !== 'ws:') return null;
    url.pathname = url.pathname.replace(/\/+$/, '');
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Transporte pelo relay WebSocket próprio do Tabularium (`services/relay/main.ts`, Deno Deploy).
 *
 * - 100% cifrado ponta a ponta em AES-256-GCM (o servidor só vê o hash opaco da sala e bytes cifrados).
 * - Fica conectado em escuta passiva para responder na hora se algum jogador precisar do fallback;
 *   quando `activate()` é chamado (WebRTC falhou ou demorou > 3 s), anuncia presença a todos os
 *   pares na sala e fecha a conexão em ~200 ms.
 */
export function createWsRelayTransport({
  roomId,
  secret,
  relayUrl,
}: {
  roomId: string;
  secret: string;
  relayUrl: string;
}): EncryptedRelayTransport {
  const baseUrl = normalizeRelayUrl(relayUrl);
  const selfId = randomId(12);
  let handlers: TransportHandlers | null = null;
  const early: [string, Uint8Array][] = [];
  /** Pares presentes na sala do servidor (ainda podem não estar usando o relay). */
  const roomPeers = new Set<string>();
  /** Pares que de fato ativaram o relay e foram expostos à camada superior. */
  const activePeers = new Set<string>();

  let cryptoReady: RelayCrypto | null = null;
  let socket: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let active = false;
  let closed = false;
  let rttMs: number | null = null;

  const sendRaw = (payload: unknown) => {
    if (closed || !socket || socket.readyState !== WebSocket.OPEN) return;
    try {
      socket.send(JSON.stringify(payload));
    } catch {
      // Ignora socket fechando.
    }
  };

  const sendEncrypted = (to: string, packet: RelayWire) => {
    if (closed || !cryptoReady) return;
    const ready = cryptoReady;
    void (async () => {
      try {
        const cipher = await ready.encrypt(enc.encode(JSON.stringify(packet)));
        if (closed) return;
        sendRaw({ t: 'send', to, d: cipher });
      } catch {
        // Ignora erro transitório.
      }
    })();
  };

  const exposePeer = (peerId: string) => {
    if (activePeers.has(peerId)) return;
    activePeers.add(peerId);
    handlers?.onPeerJoin(peerId);
  };

  const announceTo = (peerId: string) => {
    if (!active || closed) return;
    sendEncrypted(peerId, { t: 'hi', ts: Date.now() });
  };

  const announceAll = () => {
    if (!active || closed) return;
    for (const peerId of roomPeers) announceTo(peerId);
  };

  const handleEncrypted = async (from: string, cipher: string) => {
    if (closed || !cryptoReady) return;
    const plain = await cryptoReady.decrypt(cipher);
    if (!plain || closed) return;
    let packet: RelayWire;
    try {
      packet = JSON.parse(dec.decode(plain)) as RelayWire;
    } catch {
      return;
    }
    if (!packet || typeof packet !== 'object') return;
    roomPeers.add(from);

    if (packet.t === 'hi') {
      active = true;
      exposePeer(from);
      sendEncrypted(from, { t: 'ack', ts: packet.ts });
      return;
    }
    if (packet.t === 'ack') {
      rttMs = Math.max(1, Math.min(30_000, Date.now() - packet.ts));
      exposePeer(from);
      return;
    }
    if (packet.t === 'msg' && typeof packet.d === 'string') {
      const bytes = fromBase64(packet.d);
      if (!bytes) return;
      exposePeer(from);
      if (handlers) handlers.onMessage(from, bytes);
      else if (early.length < MAX_EARLY_MESSAGES) early.push([from, bytes]);
    }
  };

  const connect = () => {
    if (closed || !cryptoReady || !baseUrl) return;
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    const wsUrl = `${baseUrl}/ws?room=${encodeURIComponent(cryptoReady.topic)}&peer=${encodeURIComponent(selfId)}`;
    try {
      const ws = new WebSocket(wsUrl);
      socket = ws;

      ws.onopen = () => {
        if (closed) {
          ws.close();
          return;
        }
        sendRaw({ t: 'ping', ts: Date.now() });
      };

      ws.onmessage = (event) => {
        if (closed || typeof event.data !== 'string') return;
        let msg: ServerMessage;
        try {
          msg = JSON.parse(event.data) as ServerMessage;
        } catch {
          return;
        }
        if (msg.t === 'pong' && typeof msg.ts === 'number') {
          rttMs = Math.max(1, Math.min(30_000, Date.now() - msg.ts));
          return;
        }
        if (msg.t === 'peers' && Array.isArray(msg.ids)) {
          for (const id of msg.ids) {
            if (typeof id === 'string' && id !== selfId) {
              roomPeers.add(id);
              if (active) announceTo(id);
            }
          }
          return;
        }
        if (msg.t === 'join' && typeof msg.id === 'string' && msg.id !== selfId) {
          roomPeers.add(msg.id);
          if (active) announceTo(msg.id);
          return;
        }
        if (msg.t === 'leave' && typeof msg.id === 'string') {
          roomPeers.delete(msg.id);
          if (activePeers.delete(msg.id)) handlers?.onPeerLeave(msg.id);
          return;
        }
        if (msg.t === 'msg' && typeof msg.from === 'string' && typeof msg.d === 'string') {
          void handleEncrypted(msg.from, msg.d);
        }
      };

      const scheduleReconnect = () => {
        if (socket === ws) socket = null;
        if (closed || reconnectTimer !== undefined) return;
        reconnectTimer = setTimeout(() => {
          reconnectTimer = undefined;
          connect();
        }, RECONNECT_MS);
      };
      ws.onerror = () => scheduleReconnect();
      ws.onclose = () => scheduleReconnect();
    } catch {
      // Ignora erro síncrono de WebSocket.
    }
  };

  const pingInterval = setInterval(() => {
    if (closed) return;
    sendRaw({ t: 'ping', ts: Date.now() });
  }, PING_MS);

  const onWake = () => {
    if (closed) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    connect();
    if (active) announceAll();
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('online', onWake);
    document.addEventListener('visibilitychange', onWake);
  }

  void createRelayCrypto(roomId, secret).then((ready) => {
    if (closed) return;
    cryptoReady = ready;
    connect();
  });

  return {
    activate() {
      if (closed || active) return;
      active = true;
      connect();
      announceAll();
    },
    send(peerId, data) {
      if (closed || !activePeers.has(peerId)) return;
      sendEncrypted(peerId, { t: 'msg', d: toBase64(data) });
    },
    setHandlers(next) {
      handlers = next;
      for (const peerId of activePeers) next.onPeerJoin(peerId);
      for (const [peerId, bytes] of early.splice(0)) next.onMessage(peerId, bytes);
    },
    async leave() {
      if (closed) return;
      closed = true;
      clearInterval(pingInterval);
      clearTimeout(reconnectTimer);
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        window.removeEventListener('online', onWake);
        document.removeEventListener('visibilitychange', onWake);
      }
      if (socket) {
        try {
          socket.close();
        } catch {
          // Ignora erro ao fechar.
        }
        socket = null;
      }
      roomPeers.clear();
      activePeers.clear();
    },
    async connectionInfo(peerId): Promise<ConnectionInfo | null> {
      if (!activePeers.has(peerId)) return null;
      return { path: 'retransmitida', rttMs };
    },
  };
}
