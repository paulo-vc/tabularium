import { createEvent } from 'trystero/nostr';
import {
  createRelayCrypto,
  RelayFrameAssembler,
  splitRelayFrames,
  type RelayCrypto,
  type RelayFrame,
} from './relay-crypto';
import {
  MAX_EARLY_MESSAGES,
  type ConnectionInfo,
  type SyncTransport,
  type TransportHandlers,
} from './transport';

/**
 * Relays públicos Nostr na porta 443 usados como último recurso quando não há relay próprio.
 * Sem `nos.lol` nem `relay.damus.io` (que aplicam rate-limit/ban agressivo em eventos efêmeros).
 */
export const ENCRYPTED_RELAY_URLS = [
  'wss://relay.primal.net',
  'wss://nostr.mom',
  'wss://relay.degmods.com',
  'wss://relay.grigic.org',
] as const;

/** Mesmo cálculo de kind efêmero (20000–29999) usado por `trystero/nostr`. */
function topicKind(topic: string): number {
  let sum = 0;
  for (let i = 0; i < topic.length; i++) sum += topic.charCodeAt(i);
  return (sum % 10_000) + 20_000;
}

/**
 * REQ com folga de 3 minutos em `since` para suportar diferença de relógio (clock skew)
 * entre PC e celular — `subscribe()` do Trystero usa `since: now()` exato e perdia eventos.
 */
function buildReq(subId: string, topic: string): string {
  const since = Math.floor(Date.now() / 1000) - 180;
  return JSON.stringify(['REQ', subId, { kinds: [topicKind(topic)], since, '#x': [topic] }]);
}

const HEARTBEAT_MS = 12_000;
const PEER_TIMEOUT_MS = 42_000;
const RECONNECT_MS = 3_000;

const enc = new TextEncoder();
const dec = new TextDecoder();

type WirePacket =
  | { t: 'hi'; from: string; ts: number; to?: string }
  | { t: 'ack'; from: string; to: string; ts: number }
  | { t: 'bye'; from: string }
  | { t: 'msg'; from: string; to: string; f: RelayFrame };

export interface EncryptedRelayTransport extends SyncTransport {
  /**
   * Chama pelo relay quem está na sala (o WebRTC direto demorou ou falhou). Repetir é
   * inofensivo. Sem `urgent`, quem acabou de chegar ainda tem um tempo para conectar direto.
   */
  activate(urgent?: boolean): void;
}

function randomId(len = 12): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => (b % 36).toString(36)).join('');
}

/**
 * Transporte de último recurso 100% porta 443 (`wss://`): trafega pacotes da sessão cifrados
 * em AES-256-GCM (com o segredo da campanha) por eventos efêmeros Nostr.
 *
 * Atravessa CGNAT, 4G/5G com NAT simétrico e firewalls corporativos onde WebRTC UDP falha.
 * Começa em modo passivo (só escuta, sem mandar nada) até `activate()` ser chamado ou até
 * outro participante pedir conexão pelo relay.
 */
export function createNostrRelayTransport({
  roomId,
  secret,
  urls = ENCRYPTED_RELAY_URLS,
}: {
  roomId: string;
  secret: string;
  urls?: readonly string[];
}): EncryptedRelayTransport {
  const selfId = randomId(12);
  let handlers: TransportHandlers | null = null;
  const early: [string, Uint8Array][] = [];
  const peers = new Map<string, { lastSeen: number; rttMs: number | null }>();
  const assembler = new RelayFrameAssembler();
  const seenEvents = new Set<string>();
  const sockets = new Map<string, WebSocket>();
  const reconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

  let cryptoReady: RelayCrypto | null = null;
  let active = false;
  let closed = false;
  let seq = 0;

  const publishPacket = (packet: WirePacket): void => {
    if (closed || !cryptoReady) return;
    const ready = cryptoReady;
    void (async () => {
      try {
        const cipher = await ready.encrypt(enc.encode(JSON.stringify(packet)));
        if (closed) return;
        const event = await createEvent(ready.topic, cipher);
        if (closed) return;
        for (const ws of sockets.values()) {
          if (ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(event);
            } catch {
              // Ignora socket em fechamento.
            }
          }
        }
      } catch {
        // Ignora erro transitório de rede.
      }
    })();
  };

  const announce = (target?: string) => {
    if (!active || closed) return;
    publishPacket(
      target
        ? { t: 'hi', from: selfId, ts: Date.now(), to: target }
        : { t: 'hi', from: selfId, ts: Date.now() },
    );
  };

  const touchPeer = (peerId: string, rttMs?: number) => {
    const existing = peers.get(peerId);
    const now = Date.now();
    if (!existing) {
      peers.set(peerId, { lastSeen: now, rttMs: rttMs ?? null });
      handlers?.onPeerJoin(peerId);
    } else {
      existing.lastSeen = now;
      if (rttMs !== undefined) existing.rttMs = rttMs;
    }
  };

  const handleEventContent = async (eventId: string, content: string) => {
    if (closed || !cryptoReady || seenEvents.has(eventId)) return;
    seenEvents.add(eventId);
    if (seenEvents.size > 1024) {
      const first = seenEvents.values().next().value;
      if (first !== undefined) seenEvents.delete(first);
    }
    const plain = await cryptoReady.decrypt(content);
    if (!plain || closed) return;
    let packet: WirePacket;
    try {
      packet = JSON.parse(dec.decode(plain)) as WirePacket;
    } catch {
      return;
    }
    if (!packet || typeof packet !== 'object' || packet.from === selfId) return;

    if (packet.t === 'hi') {
      if (packet.to && packet.to !== selfId) return;
      // Alguém precisou do relay: ativa o nosso lado também para responder na hora.
      const wasActive = active;
      active = true;
      const isNew = !peers.has(packet.from);
      touchPeer(packet.from);
      if (isNew || !wasActive) {
        publishPacket({ t: 'ack', from: selfId, to: packet.from, ts: packet.ts });
      }
      return;
    }

    if (packet.t === 'ack') {
      if (packet.to !== selfId) return;
      const rtt = Math.max(1, Math.min(30_000, Date.now() - packet.ts));
      touchPeer(packet.from, rtt);
      return;
    }

    if (packet.t === 'bye') {
      if (!peers.delete(packet.from)) return;
      handlers?.onPeerLeave(packet.from);
      return;
    }

    if (packet.t === 'msg') {
      if (packet.to !== selfId) return;
      touchPeer(packet.from);
      const assembled = assembler.add(packet.f);
      if (!assembled) return;
      if (handlers) handlers.onMessage(packet.from, assembled);
      else if (early.length < MAX_EARLY_MESSAGES) early.push([packet.from, assembled]);
    }
  };

  const openSocket = (url: string, topic: string) => {
    if (closed) return;
    const prev = sockets.get(url);
    if (prev && (prev.readyState === WebSocket.OPEN || prev.readyState === WebSocket.CONNECTING)) {
      return;
    }
    try {
      const ws = new WebSocket(url);
      sockets.set(url, ws);
      const subId = `s-${randomId(10)}`;
      ws.onopen = () => {
        if (closed) {
          ws.close();
          return;
        }
        try {
          ws.send(buildReq(subId, topic));
        } catch {
          return;
        }
        if (active) announce();
      };
      ws.onmessage = (ev) => {
        if (closed || typeof ev.data !== 'string') return;
        try {
          const parsed = JSON.parse(ev.data) as unknown[];
          if (parsed[0] !== 'EVENT') return;
          const payload = parsed[2] as { id?: string; content?: string } | undefined;
          if (payload?.id && typeof payload.content === 'string') {
            void handleEventContent(payload.id, payload.content);
          }
        } catch {
          // Ignora frame malformado do relay.
        }
      };
      const scheduleReconnect = () => {
        if (sockets.get(url) === ws) sockets.delete(url);
        if (closed || reconnectTimers.has(url)) return;
        const timer = setTimeout(() => {
          reconnectTimers.delete(url);
          if (!closed && cryptoReady) openSocket(url, cryptoReady.topic);
        }, RECONNECT_MS);
        reconnectTimers.set(url, timer);
      };
      ws.onerror = () => scheduleReconnect();
      ws.onclose = () => scheduleReconnect();
    } catch {
      // Ignora erro síncrono de WebSocket indisponível.
    }
  };

  const heartbeat = setInterval(() => {
    if (closed) return;
    const now = Date.now();
    for (const [peerId, info] of peers) {
      if (now - info.lastSeen > PEER_TIMEOUT_MS) {
        peers.delete(peerId);
        handlers?.onPeerLeave(peerId);
      }
    }
    if (active) announce();
  }, HEARTBEAT_MS);

  const onWake = () => {
    if (closed || !cryptoReady) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    for (const url of urls) openSocket(url, cryptoReady.topic);
    if (active) announce();
  };
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('online', onWake);
    document.addEventListener('visibilitychange', onWake);
  }

  void createRelayCrypto(roomId, secret).then((ready) => {
    if (closed) return;
    cryptoReady = ready;
    for (const url of urls) openSocket(url, ready.topic);
    if (active) announce();
  });

  return {
    activate() {
      if (closed || active) return;
      active = true;
      announce();
    },
    send(peerId, data) {
      if (closed || !peers.has(peerId)) return;
      const msgId = `${selfId}-${++seq}`;
      const frames = splitRelayFrames(msgId, data);
      for (const f of frames) {
        publishPacket({ t: 'msg', from: selfId, to: peerId, f });
      }
    },
    setHandlers(next) {
      handlers = next;
      for (const peerId of peers.keys()) next.onPeerJoin(peerId);
      for (const [peerId, bytes] of early.splice(0)) next.onMessage(peerId, bytes);
    },
    async leave() {
      if (closed) return;
      if (active) publishPacket({ t: 'bye', from: selfId });
      closed = true;
      clearInterval(heartbeat);
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        window.removeEventListener('online', onWake);
        document.removeEventListener('visibilitychange', onWake);
      }
      for (const timer of reconnectTimers.values()) clearTimeout(timer);
      reconnectTimers.clear();
      for (const ws of sockets.values()) {
        try {
          ws.close();
        } catch {
          // Ignora erro ao fechar.
        }
      }
      sockets.clear();
      peers.clear();
    },
    async connectionInfo(peerId): Promise<ConnectionInfo | null> {
      const info = peers.get(peerId);
      if (!info) return null;
      return { path: 'retransmitida', rttMs: info.rttMs };
    },
  };
}
