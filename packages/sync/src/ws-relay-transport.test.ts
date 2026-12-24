import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWsRelayTransport, DIRECT_GRACE_MS, normalizeRelayUrl } from './ws-relay-transport';

describe('normalizeRelayUrl', () => {
  it('aceita wss://, https:// e domínio sem esquema', () => {
    expect(normalizeRelayUrl('wss://tabularium.deno.dev/')).toBe('wss://tabularium.deno.dev');
    expect(normalizeRelayUrl('https://tabularium.deno.dev///')).toBe('wss://tabularium.deno.dev');
    expect(normalizeRelayUrl('tabularium.deno.dev')).toBe('wss://tabularium.deno.dev');
    expect(normalizeRelayUrl('http://localhost:8000/')).toBe('ws://localhost:8000');
  });

  it('rejeita vazio ou protocolo inválido', () => {
    expect(normalizeRelayUrl('')).toBeNull();
    expect(normalizeRelayUrl('   ')).toBeNull();
    expect(normalizeRelayUrl('ftp://exemplo.com')).toBeNull();
  });
});

const realTimeout = globalThis.setTimeout;

/** O servidor de `services/relay`, em memória: uma sala, com entrada, saída e repasse. */
class FakeSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static room = new Map<string, FakeSocket>();
  readyState = 0;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  private readonly id: string;

  constructor(url: string) {
    this.id = new URL(url).searchParams.get('peer') ?? '';
    queueMicrotask(() => {
      this.readyState = 1;
      this.onopen?.();
      this.tell({ t: 'peers', ids: [...FakeSocket.room.keys()] });
      for (const other of FakeSocket.room.values()) other.tell({ t: 'join', id: this.id });
      FakeSocket.room.set(this.id, this);
    });
  }

  private tell(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }

  send(data: string) {
    const message = JSON.parse(data) as { t: string; to: string; d: string };
    if (message.t !== 'send') return;
    FakeSocket.room.get(message.to)?.tell({ t: 'msg', from: this.id, d: message.d });
  }

  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    FakeSocket.room.delete(this.id);
    for (const other of FakeSocket.room.values()) other.tell({ t: 'leave', id: this.id });
    this.onclose?.();
  }
}

describe('createWsRelayTransport', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'Date'] });
    vi.stubGlobal('WebSocket', FakeSocket);
    FakeSocket.room.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** A cifra é assíncrona de verdade: espera sem mexer no relógio simulado. */
  const settle = async () => {
    for (let i = 0; i < 20; i++) await new Promise((resolve) => realTimeout(resolve, 1));
  };
  const enter = async () => {
    const transport = createWsRelayTransport({
      roomId: 'mesa',
      secret: 'segredo',
      relayUrl: 'wss://relay.test',
    });
    const peers = new Set<string>();
    const received: number[][] = [];
    transport.setHandlers({
      onPeerJoin: (id) => peers.add(id),
      onPeerLeave: (id) => peers.delete(id),
      onMessage: (_id, data) => received.push([...data]),
    });
    await settle();
    return { transport, peers, received };
  };

  it('quem está sozinho não chama quem chega antes de dar tempo à conexão direta', async () => {
    const gm = await enter();
    vi.advanceTimersByTime(10_000);
    gm.transport.activate();
    const player = await enter();
    gm.transport.activate();
    await settle();
    expect(player.peers.size).toBe(0);

    vi.advanceTimersByTime(DIRECT_GRACE_MS);
    player.transport.activate();
    await settle();
    expect(player.peers.size).toBe(1);
    expect(gm.peers.size).toBe(1);
    for (const id of player.peers) player.transport.send(id, new Uint8Array([1, 2]));
    await settle();
    expect(gm.received).toEqual([[1, 2]]);
    await Promise.all([gm.transport.leave(), player.transport.leave()]);
  });

  it('responder a um chamado não faz chamar os outros', async () => {
    const gm = await enter();
    const player = await enter();
    player.transport.activate(true);
    await settle();
    expect(gm.peers.size).toBe(1);

    const other = await enter();
    vi.advanceTimersByTime(10_000);
    await settle();
    expect(other.peers.size).toBe(0);
    await Promise.all([gm, player, other].map((side) => side.transport.leave()));
  });

  it('se a conexão com o servidor cai, avisa a saída e volta pelo relay sozinho', async () => {
    const gm = await enter();
    const player = await enter();
    player.transport.activate(true);
    await settle();

    [...FakeSocket.room.values()][1]?.close();
    expect(player.peers.size).toBe(0);
    expect(gm.peers.size).toBe(0);
    vi.advanceTimersByTime(3_000);
    await settle();
    expect(player.peers.size).toBe(1);
    expect(gm.peers.size).toBe(1);
    await Promise.all([gm.transport.leave(), player.transport.leave()]);
  });
});
