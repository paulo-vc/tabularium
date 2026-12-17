import {
  postAddress,
  readPost,
  type PostEvent,
  type PostFilter,
  type PostOffice,
} from './post-office';

/**
 * Relays públicos onde ficam as caixas dos amigos. Precisam ser os mesmos em todos os
 * aparelhos e guardar mensagens (os da conexão da mesa só repassam). Manda a todos e lê de
 * todos: basta um em comum funcionando.
 */
export const FRIEND_RELAYS: readonly string[] = [
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://nostr.mom',
  'wss://offchain.pub',
  'wss://relay.snort.social',
  'wss://nostr.bitcoiner.social',
];

const FIRST_RETRY_MS = 3_000;
const MAX_RETRY_MS = 5 * 60_000;
/** Quanto esperar a resposta de um relay antes de dar a mensagem como não entregue. */
const ANSWER_MS = 10_000;
const MAX_SEEN = 2_000;

interface Relay {
  url: string;
  socket: WebSocket | null;
  retryMs: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** Eventos que este relay já confirmou. */
  acked: Set<string>;
}

/** O correio de verdade: fala com os relays por WebSocket e reconecta sozinho. */
export class NostrPostOffice implements PostOffice {
  private readonly relays: Relay[];
  /** O último evento de cada caixa: vai a cada relay que conectar depois. */
  private readonly current = new Map<string, PostEvent>();
  private readonly waiting = new Map<string, (accepted: boolean) => void>();
  private readonly seen = new Set<string>();
  private filters: readonly PostFilter[] = [];
  private onEvent: (event: PostEvent) => void = () => {};
  private closed = false;

  constructor(urls: readonly string[] = FRIEND_RELAYS) {
    this.relays = urls.map((url) => ({
      url,
      socket: null,
      retryMs: FIRST_RETRY_MS,
      timer: undefined,
      acked: new Set(),
    }));
    for (const relay of this.relays) this.connect(relay);
  }

  publish(event: PostEvent): Promise<boolean> {
    this.sendNow(event);
    return new Promise((resolve) => {
      const timer = setTimeout(() => done(false), ANSWER_MS);
      const done = (accepted: boolean) => {
        clearTimeout(timer);
        this.waiting.delete(event.id);
        resolve(accepted);
      };
      this.waiting.set(event.id, done);
    });
  }

  sendNow(event: PostEvent): void {
    this.current.set(postAddress(event), event);
    for (const relay of this.relays) this.send(relay, ['EVENT', event]);
  }

  watch(filters: readonly PostFilter[], onEvent: (event: PostEvent) => void): void {
    this.filters = filters;
    this.onEvent = onEvent;
    // O que passou pelo filtro antigo e não interessava pode interessar agora.
    this.seen.clear();
    for (const relay of this.relays) this.subscribe(relay);
  }

  wake(): void {
    for (const relay of this.relays) {
      if (relay.socket) continue;
      clearTimeout(relay.timer);
      relay.retryMs = FIRST_RETRY_MS;
      this.connect(relay);
    }
  }

  close(): void {
    this.closed = true;
    for (const relay of this.relays) {
      clearTimeout(relay.timer);
      relay.socket?.close();
    }
  }

  private connect(relay: Relay): void {
    if (this.closed) return;
    let socket: WebSocket;
    try {
      socket = new WebSocket(relay.url);
    } catch {
      return; // endereço inválido
    }
    relay.socket = socket;
    socket.addEventListener('open', () => {
      relay.retryMs = FIRST_RETRY_MS;
      this.subscribe(relay);
      for (const event of this.current.values()) {
        if (!relay.acked.has(event.id)) this.send(relay, ['EVENT', event]);
      }
    });
    socket.addEventListener('message', ({ data }) => this.receive(relay, data));
    socket.addEventListener('close', () => {
      if (relay.socket !== socket || this.closed) return;
      relay.socket = null;
      relay.timer = setTimeout(() => this.connect(relay), relay.retryMs);
      relay.retryMs = Math.min(relay.retryMs * 2, MAX_RETRY_MS);
    });
  }

  private send(relay: Relay, message: unknown[]): void {
    // 1: aberto. Os que conectarem depois recebem o que está em `current`.
    if (relay.socket?.readyState === 1) relay.socket.send(JSON.stringify(message));
  }

  private subscribe(relay: Relay): void {
    if (this.filters.length === 0) return;
    const filters = this.filters.map((filter) =>
      'box' in filter
        ? { kinds: [30078], '#d': [filter.box], limit: 60 }
        : { kinds: [30078], authors: filter.authors },
    );
    this.send(relay, ['REQ', 'amigos', ...filters]);
  }

  private receive(relay: Relay, data: unknown): void {
    if (typeof data !== 'string' || data.length > 32_000) return;
    let message: unknown;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (!Array.isArray(message)) return;
    const [type, first, second] = message as unknown[];
    if (type === 'OK' && typeof first === 'string') {
      // "duplicate": o relay já tinha. Também vale.
      if (second !== true) return;
      relay.acked.add(first);
      this.waiting.get(first)?.(true);
    } else if (type === 'EVENT' && first === 'amigos') {
      const id = (second as PostEvent | null)?.id;
      if (typeof id !== 'string' || this.seen.has(id)) return;
      const event = readPost(second);
      if (!event) return;
      if (this.seen.size > MAX_SEEN) this.seen.clear();
      this.seen.add(id);
      this.onEvent(event);
    }
  }
}
