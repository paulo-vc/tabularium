/**
 * Relay WebSocket cego (zero-knowledge) para o Tabularium RPG.
 *
 * Roda gratuitamente no Deno Deploy (porta 443 wss://, sem cartão) e usa `BroadcastChannel`
 * nativo para propagar mensagens entre datacenters/isolates automaticamente.
 *
 * O servidor NUNCA vê o ID real da campanha, o segredo nem o conteúdo das fichas: recebe apenas
 * um tópico opaco (hash SHA-256) e payloads já cifrados em AES-256-GCM pelo cliente.
 */

const MAX_PEERS_PER_ROOM = 20;
const MAX_PAYLOAD_CHARS = 750_000; // ~550 KB em base64 (cobre MAX_MESSAGE_BYTES = 512 KB)
const ROOM_PATTERN = /^[a-z0-9_-]{8,64}$/i;
const PEER_PATTERN = /^[a-z0-9_-]{4,32}$/i;

interface PeerConn {
  id: string;
  socket: WebSocket;
}

interface RoomState {
  peers: Map<string, PeerConn>;
  channel: BroadcastChannel;
}

type ChannelEvent =
  | { kind: 'join'; origin: string; peerId: string }
  | { kind: 'who'; origin: string; requesterId: string }
  | { kind: 'here'; origin: string; peerId: string; to: string }
  | { kind: 'leave'; origin: string; peerId: string }
  | { kind: 'send'; origin: string; from: string; to: string; d: string };

const instanceId = crypto.randomUUID().slice(0, 8);
const rooms = new Map<string, RoomState>();

function sendJson(socket: WebSocket, payload: unknown): void {
  if (socket.readyState !== WebSocket.OPEN) return;
  try {
    socket.send(JSON.stringify(payload));
  } catch {
    // Socket fechou no meio do envio.
  }
}

function getOrCreateRoom(roomId: string): RoomState {
  const existing = rooms.get(roomId);
  if (existing) return existing;

  const peers = new Map<string, PeerConn>();
  const channel = new BroadcastChannel(`tabula-room:${roomId}`);

  channel.onmessage = (event: MessageEvent<ChannelEvent>) => {
    const msg = event.data;
    if (!msg || msg.origin === instanceId) return;

    if (msg.kind === 'join') {
      for (const peer of peers.values()) {
        if (peer.id !== msg.peerId) sendJson(peer.socket, { t: 'join', id: msg.peerId });
      }
      return;
    }

    if (msg.kind === 'who') {
      for (const peer of peers.values()) {
        if (peer.id !== msg.requesterId) {
          channel.postMessage({
            kind: 'here',
            origin: instanceId,
            peerId: peer.id,
            to: msg.requesterId,
          } satisfies ChannelEvent);
        }
      }
      return;
    }

    if (msg.kind === 'here') {
      const target = peers.get(msg.to);
      if (target) sendJson(target.socket, { t: 'join', id: msg.peerId });
      return;
    }

    if (msg.kind === 'leave') {
      for (const peer of peers.values()) {
        sendJson(peer.socket, { t: 'leave', id: msg.peerId });
      }
      return;
    }

    if (msg.kind === 'send') {
      const target = peers.get(msg.to);
      if (target) sendJson(target.socket, { t: 'msg', from: msg.from, d: msg.d });
    }
  };

  const state: RoomState = { peers, channel };
  rooms.set(roomId, state);
  return state;
}

function cleanupRoom(roomId: string, state: RoomState): void {
  if (state.peers.size > 0) return;
  state.channel.close();
  if (rooms.get(roomId) === state) rooms.delete(roomId);
}

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'cache-control': 'no-store',
};

// @ts-expect-error -- Runtime global do Deno Deploy
Deno.serve((req: Request): Response => {
  const url = new URL(req.url);

  if (url.pathname === '/' || url.pathname === '/health') {
    return new Response('Tabularium Relay OK', { status: 200, headers: CORS_HEADERS });
  }

  if (url.pathname !== '/ws' || req.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
    return new Response('Use WebSocket em /ws?room=<hash>&peer=<id>', {
      status: 400,
      headers: CORS_HEADERS,
    });
  }

  const roomId = url.searchParams.get('room') ?? '';
  const peerId = url.searchParams.get('peer') ?? '';
  if (!ROOM_PATTERN.test(roomId) || !PEER_PATTERN.test(peerId)) {
    return new Response('Parâmetros inválidos', { status: 400, headers: CORS_HEADERS });
  }

  const room = getOrCreateRoom(roomId);
  if (room.peers.size >= MAX_PEERS_PER_ROOM && !room.peers.has(peerId)) {
    return new Response('Sala cheia', { status: 429, headers: CORS_HEADERS });
  }

  // @ts-expect-error -- API nativa do Deno para upgrade WebSocket
  const { socket, response } = Deno.upgradeWebSocket(req) as {
    socket: WebSocket;
    response: Response;
  };

  let joined = false;

  socket.onopen = () => {
    joined = true;
    const prev = room.peers.get(peerId);
    if (prev && prev.socket !== socket) {
      try {
        prev.socket.close();
      } catch {
        // Ignora erro ao fechar conexão duplicada.
      }
    }
    const existingIds = [...room.peers.keys()].filter((id) => id !== peerId);
    room.peers.set(peerId, { id: peerId, socket });

    // Informa quem já está neste isolate e pergunta aos outros isolates da mesma sala.
    sendJson(socket, { t: 'peers', ids: existingIds });
    for (const peer of room.peers.values()) {
      if (peer.id !== peerId) sendJson(peer.socket, { t: 'join', id: peerId });
    }
    room.channel.postMessage({ kind: 'join', origin: instanceId, peerId } satisfies ChannelEvent);
    room.channel.postMessage({
      kind: 'who',
      origin: instanceId,
      requesterId: peerId,
    } satisfies ChannelEvent);
  };

  socket.onmessage = (event: MessageEvent) => {
    if (typeof event.data !== 'string' || event.data.length > MAX_PAYLOAD_CHARS) return;
    let msg: { t?: string; to?: string; d?: string; ts?: number };
    try {
      msg = JSON.parse(event.data) as { t?: string; to?: string; d?: string; ts?: number };
    } catch {
      return;
    }
    if (msg.t === 'ping' && typeof msg.ts === 'number') {
      sendJson(socket, { t: 'pong', ts: msg.ts });
      return;
    }
    if (msg.t === 'send' && typeof msg.to === 'string' && typeof msg.d === 'string') {
      const localTarget = room.peers.get(msg.to);
      if (localTarget) {
        sendJson(localTarget.socket, { t: 'msg', from: peerId, d: msg.d });
      } else {
        room.channel.postMessage({
          kind: 'send',
          origin: instanceId,
          from: peerId,
          to: msg.to,
          d: msg.d,
        } satisfies ChannelEvent);
      }
    }
  };

  const leave = () => {
    if (!joined) return;
    joined = false;
    if (room.peers.get(peerId)?.socket === socket) {
      room.peers.delete(peerId);
      for (const peer of room.peers.values()) {
        sendJson(peer.socket, { t: 'leave', id: peerId });
      }
      room.channel.postMessage({
        kind: 'leave',
        origin: instanceId,
        peerId,
      } satisfies ChannelEvent);
      cleanupRoom(roomId, room);
    }
  };

  socket.onclose = leave;
  socket.onerror = leave;

  return response;
});
