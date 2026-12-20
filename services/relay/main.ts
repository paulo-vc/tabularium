/**
 * Relay WebSocket cego (zero-knowledge) para o Tabularium RPG.
 *
 * Roda gratuitamente no Cloudflare Workers + Durable Objects (plano Free, porta 443 wss://,
 * sem cartão) com WebSocket Hibernation — a sala hiberna sem derrubar a conexão e sem
 * consumir cota enquanto espera a próxima mensagem.
 *
 * O servidor NUNCA vê o ID real da campanha, o segredo nem o conteúdo das fichas: recebe apenas
 * um tópico opaco (hash SHA-256) e payloads já cifrados em AES-256-GCM pelo cliente.
 */

import { DurableObject } from 'cloudflare:workers';

const MAX_PEERS_PER_ROOM = 20;
const MAX_PAYLOAD_CHARS = 750_000; // ~550 KB em base64 (cobre MAX_MESSAGE_BYTES = 512 KB)
const ROOM_PATTERN = /^[a-z0-9_-]{8,64}$/i;
const PEER_PATTERN = /^[a-z0-9_-]{4,32}$/i;

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'cache-control': 'no-store',
};

interface PeerAttachment {
  peerId: string;
}

interface Env {
  RELAY_ROOM: DurableObjectNamespace;
}

interface CloudflareWebSocket extends WebSocket {
  serializeAttachment(value: unknown): void;
  deserializeAttachment(): unknown;
}

interface DurableObjectStateLike {
  acceptWebSocket(ws: WebSocket, tags?: string[]): void;
  getWebSockets(tag?: string): CloudflareWebSocket[];
}

interface DurableObjectStubLike {
  fetch(request: Request): Promise<Response>;
}

interface DurableObjectNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): DurableObjectStubLike;
}

declare const WebSocketPair: {
  new (): { 0: CloudflareWebSocket; 1: CloudflareWebSocket };
};

function sendJson(socket: WebSocket, payload: unknown): void {
  try {
    socket.send(JSON.stringify(payload));
  } catch {
    // Socket fechou no meio do envio.
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/' || url.pathname === '/health') {
      return new Response('Tabularium Relay OK', { status: 200, headers: CORS_HEADERS });
    }

    if (url.pathname !== '/ws' || request.headers.get('upgrade')?.toLowerCase() !== 'websocket') {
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

    const id = env.RELAY_ROOM.idFromName(roomId);
    const stub = env.RELAY_ROOM.get(id);
    return stub.fetch(request);
  },
};

export class RelayRoom extends DurableObject {
  declare ctx: DurableObjectStateLike;

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const peerId = url.searchParams.get('peer') ?? '';
    if (!PEER_PATTERN.test(peerId)) {
      return new Response('Peer inválido', { status: 400, headers: CORS_HEADERS });
    }

    const existingSockets = this.ctx.getWebSockets();
    const otherPeerIds = new Set<string>();
    const samePeerSockets: CloudflareWebSocket[] = [];

    for (const ws of existingSockets) {
      const att = ws.deserializeAttachment() as PeerAttachment | null;
      if (!att?.peerId) continue;
      if (att.peerId === peerId) {
        samePeerSockets.push(ws);
      } else {
        otherPeerIds.add(att.peerId);
      }
    }

    if (otherPeerIds.size >= MAX_PEERS_PER_ROOM && samePeerSockets.length === 0) {
      return new Response('Sala cheia', { status: 429, headers: CORS_HEADERS });
    }

    for (const old of samePeerSockets) {
      try {
        old.close(1000, 'replaced');
      } catch {
        // Ignora erro ao fechar conexão duplicada.
      }
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    this.ctx.acceptWebSocket(server, [peerId]);
    server.serializeAttachment({ peerId } satisfies PeerAttachment);

    sendJson(server, { t: 'peers', ids: [...otherPeerIds] });
    for (const ws of existingSockets) {
      const att = ws.deserializeAttachment() as PeerAttachment | null;
      if (att?.peerId && att.peerId !== peerId) {
        sendJson(ws, { t: 'join', id: peerId });
      }
    }

    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  webSocketMessage(ws: CloudflareWebSocket, message: string | ArrayBuffer): void {
    if (typeof message !== 'string' || message.length > MAX_PAYLOAD_CHARS) return;

    const att = ws.deserializeAttachment() as PeerAttachment | null;
    const fromId = att?.peerId;
    if (!fromId) return;

    let msg: { t?: string; to?: string; d?: string; ts?: number };
    try {
      msg = JSON.parse(message) as { t?: string; to?: string; d?: string; ts?: number };
    } catch {
      return;
    }

    if (msg.t === 'ping' && typeof msg.ts === 'number') {
      sendJson(ws, { t: 'pong', ts: msg.ts });
      return;
    }

    if (msg.t === 'send' && typeof msg.to === 'string' && typeof msg.d === 'string') {
      const targets = this.ctx.getWebSockets(msg.to);
      for (const target of targets) {
        sendJson(target, { t: 'msg', from: fromId, d: msg.d });
      }
    }
  }

  webSocketClose(ws: CloudflareWebSocket, code: number, reason: string): void {
    try {
      ws.close(code, reason);
    } catch {
      // Já fechado.
    }
    this.notifyLeave(ws);
  }

  webSocketError(ws: CloudflareWebSocket): void {
    try {
      ws.close(1011, 'error');
    } catch {
      // Já fechado.
    }
    this.notifyLeave(ws);
  }

  private notifyLeave(closingWs: CloudflareWebSocket): void {
    const att = closingWs.deserializeAttachment() as PeerAttachment | null;
    const peerId = att?.peerId;
    if (!peerId) return;

    const remainingSamePeer = this.ctx.getWebSockets(peerId).some((ws) => ws !== closingWs);
    if (remainingSamePeer) return;

    for (const ws of this.ctx.getWebSockets()) {
      if (ws === closingWs) continue;
      const other = ws.deserializeAttachment() as PeerAttachment | null;
      if (other?.peerId && other.peerId !== peerId) {
        sendJson(ws, { t: 'leave', id: peerId });
      }
    }
  }
}
