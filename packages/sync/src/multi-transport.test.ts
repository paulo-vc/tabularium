import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMultiTransport } from './multi-transport';
import type { EncryptedRelayTransport } from './nostr-relay-transport';
import type { SyncTransport, TransportHandlers } from './transport';

function fakeTransport(): SyncTransport & {
  handlers: TransportHandlers | null;
  sent: [string, Uint8Array][];
  left: boolean;
} {
  const state = {
    handlers: null as TransportHandlers | null,
    sent: [] as [string, Uint8Array][],
    left: false,
    send(peerId: string, data: Uint8Array) {
      state.sent.push([peerId, data]);
    },
    setHandlers(next: TransportHandlers) {
      state.handlers = next;
    },
    async leave() {
      state.left = true;
    },
    async connectionInfo() {
      return { path: 'direta' as const, rttMs: 20 };
    },
  };
  return state;
}

function fakeRelay(): EncryptedRelayTransport & {
  handlers: TransportHandlers | null;
  activated: number;
  sent: [string, Uint8Array][];
  left: boolean;
} {
  const base = fakeTransport();
  return Object.assign(base, {
    activated: 0,
    activate() {
      this.activated += 1;
    },
    async connectionInfo() {
      return { path: 'retransmitida' as const, rttMs: 120 };
    },
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('createMultiTransport', () => {
  it('não ativa o relay quando uma camada primária conecta antes do prazo', async () => {
    vi.useFakeTimers();
    const nostr = fakeTransport();
    const mqtt = fakeTransport();
    const relay = fakeRelay();
    const joined: string[] = [];

    const multi = createMultiTransport({
      primaries: [
        { prefix: 'n', transport: nostr },
        { prefix: 'm', transport: mqtt },
      ],
      fallback: relay,
      fallbackDelayMs: 4_000,
    });
    multi.setHandlers({
      onPeerJoin: (id) => joined.push(id),
      onPeerLeave: () => {},
      onMessage: () => {},
    });

    vi.advanceTimersByTime(1_000);
    nostr.handlers?.onPeerJoin('peer-1');
    vi.advanceTimersByTime(10_000);

    expect(joined).toEqual(['n:peer-1']);
    expect(relay.activated).toBe(0);

    multi.send('n:peer-1', new Uint8Array([7]));
    expect(nostr.sent).toHaveLength(1);
    expect(mqtt.sent).toHaveLength(0);
    expect(await multi.connectionInfo?.('n:peer-1')).toEqual({ path: 'direta', rttMs: 20 });

    await multi.leave();
    expect(nostr.left && mqtt.left && relay.left).toBe(true);
  });

  it('ativa o relay imediatamente ao receber falha de WebRTC (CGNAT/ICE)', async () => {
    vi.useFakeTimers();
    const nostr = fakeTransport();
    const relay = fakeRelay();
    const received: [string, Uint8Array][] = [];

    const multi = createMultiTransport({
      primaries: [{ prefix: 'n', transport: nostr }],
      fallback: relay,
      fallbackDelayMs: 10_000,
    });
    multi.setHandlers({
      onPeerJoin: () => {},
      onPeerLeave: () => {},
      onMessage: (id, data) => received.push([id, data]),
    });

    nostr.handlers?.onConnectionFailure?.('peer-x');
    expect(relay.activated).toBe(1);

    relay.handlers?.onPeerJoin('rpeer');
    relay.handlers?.onMessage('rpeer', new Uint8Array([1, 2]));
    expect(received).toEqual([['r:rpeer', new Uint8Array([1, 2])]]);
    expect(await multi.connectionInfo?.('r:rpeer')).toEqual({ path: 'retransmitida', rttMs: 120 });
  });

  it('ativa o relay automaticamente após o prazo sem nenhum par primário', () => {
    vi.useFakeTimers();
    const nostr = fakeTransport();
    const relay = fakeRelay();

    createMultiTransport({
      primaries: [{ prefix: 'n', transport: nostr }],
      fallback: relay,
      fallbackDelayMs: 4_500,
    });

    vi.advanceTimersByTime(4_400);
    expect(relay.activated).toBe(0);
    vi.advanceTimersByTime(200);
    expect(relay.activated).toBe(1);
  });

  const searching = () => {
    vi.useFakeTimers();
    const direct = fakeTransport();
    const relay = fakeRelay();
    const multi = createMultiTransport({
      primaries: [{ prefix: 'n', transport: direct }],
      fallback: relay,
      fallbackDelayMs: 3_000,
    });
    multi.setSeeking?.(true);
    return { direct, relay, multi };
  };

  it('segue para o relay com outro jogador em conexão direta, se falta o Mestre', () => {
    const { direct, relay, multi } = searching();
    direct.handlers?.onPeerJoin('outro-jogador');
    vi.advanceTimersByTime(5_000);
    expect(relay.activated).toBeGreaterThan(0);

    multi.setSeeking?.(false);
    const before = relay.activated;
    vi.advanceTimersByTime(20_000);
    expect(relay.activated).toBe(before);
  });

  it('usa o relay na hora se a conexão com o Mestre falha, mesmo ligado a outro jogador', () => {
    const { direct, relay } = searching();
    direct.handlers?.onPeerJoin('outro-jogador');
    direct.handlers?.onConnectionFailure?.('mestre');
    expect(relay.activated).toBe(1);
  });
});
