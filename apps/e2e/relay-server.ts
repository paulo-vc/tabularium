import { randomUUID } from 'node:crypto';
import { WebSocketServer, type WebSocket } from 'ws';

/**
 * Relay local dos testes de ponta a ponta: faz o papel da sinalização + WebRTC, repassando
 * as mensagens entre os navegadores da mesma sala. O app usa o transporte
 * `apps/web/src/testing/relay-transport.ts` quando é construído com `VITE_E2E_RELAY`.
 *
 * Em `/amigos`, faz o papel dos relays Nostr dos amigos: guarda o evento mais novo de cada caixa.
 *
 * Roda direto no Node 24 (`node relay-server.ts`), sem etapa de build.
 */
const port = Number(process.env.E2E_RELAY_PORT ?? 4510);
const rooms = new Map<string, Map<string, WebSocket>>();
const server = new WebSocketServer({ port, maxPayload: 1024 * 1024 });

interface NostrEvent {
  id: string;
  pubkey: string;
  created_at: number;
  tags: string[][];
}
type NostrFilter = { authors?: string[]; '#d'?: string[] };
const stored = new Map<string, NostrEvent>();
const readers = new Map<WebSocket, NostrFilter[]>();
const boxOf = (event: NostrEvent) => event.tags.find(([name]) => name === 'd')?.[1] ?? '';
const wants = (filters: NostrFilter[], event: NostrEvent) =>
  filters.some(
    (filter) => filter.authors?.includes(event.pubkey) ?? filter['#d']?.includes(boxOf(event)),
  );

function serveFriends(socket: WebSocket) {
  const send = (target: WebSocket, ...message: unknown[]) => target.send(JSON.stringify(message));
  socket.on('message', (raw) => {
    const [type, first, ...filters] = JSON.parse(String(raw)) as [
      string,
      unknown,
      ...NostrFilter[],
    ];
    if (type === 'REQ') {
      readers.set(socket, filters);
      for (const event of stored.values()) {
        if (wants(filters, event)) send(socket, 'EVENT', first, event);
      }
      send(socket, 'EOSE', first);
    } else if (type === 'EVENT') {
      const event = first as NostrEvent;
      const address = `${event.pubkey}:${boxOf(event)}`;
      const newer = (stored.get(address)?.created_at ?? 0) <= event.created_at;
      if (newer) stored.set(address, event);
      send(socket, 'OK', event.id, newer, '');
      if (!newer) return;
      for (const [reader, wanted] of readers) {
        if (wants(wanted, event)) send(reader, 'EVENT', 'amigos', event);
      }
    }
  });
  socket.on('close', () => readers.delete(socket));
}

server.on('connection', (socket, request) => {
  const url = new URL(request.url ?? '/', 'http://relay');
  if (url.pathname === '/amigos') {
    serveFriends(socket);
    return;
  }
  const room = url.searchParams.get('room') ?? '';
  const members = rooms.get(room) ?? new Map<string, WebSocket>();
  rooms.set(room, members);
  const id = randomUUID();

  const sendTo = (target: WebSocket, message: object) => target.send(JSON.stringify(message));
  sendTo(socket, { type: 'peers', ids: [...members.keys()] });
  for (const other of members.values()) sendTo(other, { type: 'join', id });
  members.set(id, socket);

  socket.on('message', (raw) => {
    let message: { type?: unknown; to?: unknown; data?: unknown };
    try {
      message = JSON.parse(String(raw)) as typeof message;
    } catch {
      return;
    }
    if (message.type !== 'msg' || typeof message.to !== 'string') return;
    if (typeof message.data !== 'string') return;
    const target = members.get(message.to);
    if (target) sendTo(target, { type: 'msg', from: id, data: message.data });
  });

  socket.on('close', () => {
    members.delete(id);
    for (const other of members.values()) sendTo(other, { type: 'leave', id });
    if (members.size === 0) rooms.delete(room);
  });
});

console.log(`Relay de teste em ws://localhost:${port}`);
