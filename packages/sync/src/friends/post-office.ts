import { schnorr } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { text } from '../short-code';

/**
 * O correio dos amigos: caixas nos relays Nostr públicos, onde um aparelho deixa uma mensagem
 * cifrada e o outro a busca quando abrir o app.
 *
 * Cada caixa é um evento "endereçável" do Nostr (tipo 30078, dados de aplicativo): o relay
 * guarda só o mais novo de cada par (chave que assina, caixa). Então o que se manda é sempre o
 * estado atual, e repetir ou reenviar não acumula nada.
 */

export const POST_KIND = 30078;
/** Maior conteúdo aceito (um convite cifrado tem cerca de 1 KB). */
export const MAX_POST_CHARS = 8_000;
/** Os relays podem apagar depois deste tempo (s). */
const KEEP_SECONDS = 60 * 24 * 60 * 60;

export interface PostEvent {
  id: string;
  pubkey: string;
  created_at: number;
  kind: number;
  tags: string[][];
  content: string;
  sig: string;
}

/** O que acompanhar: uma caixa (de qualquer remetente) ou as caixas de alguns remetentes. */
export type PostFilter = { box: string } | { authors: readonly string[] };

export interface PostOffice {
  /** Manda e guarda. @returns se algum relay aceitou. */
  publish(event: PostEvent): Promise<boolean>;
  /** Troca o que se acompanha. Entrega primeiro o que já está guardado. */
  watch(filters: readonly PostFilter[], onEvent: (event: PostEvent) => void): void;
  /** Manda sem esperar resposta (o app está fechando). */
  sendNow(event: PostEvent): void;
  /** Reconecta já o que caiu (o app voltou para a tela). */
  wake(): void;
  close(): void;
}

const boxOf = (event: PostEvent) => event.tags.find(([name]) => name === 'd')?.[1] ?? '';
/** O endereço da caixa: só o evento mais novo de cada um vale. */
export const postAddress = (event: PostEvent) => `${event.pubkey}:${boxOf(event)}`;

const eventId = (event: Omit<PostEvent, 'id' | 'sig'>) =>
  sha256(
    text(
      JSON.stringify([0, event.pubkey, event.created_at, event.kind, event.tags, event.content]),
    ),
  );

/** Monta e assina o evento. `at` em ms. */
export function createPost(
  secretKey: Uint8Array,
  { box, content, at }: { box: string; content: string; at: number },
): PostEvent {
  const created_at = Math.floor(at / 1000);
  const base = {
    pubkey: bytesToHex(schnorr.getPublicKey(secretKey)),
    created_at,
    kind: POST_KIND,
    tags: [
      ['d', box],
      ['expiration', String(created_at + KEEP_SECONDS)],
    ],
    content,
  };
  const id = eventId(base);
  return { ...base, id: bytesToHex(id), sig: bytesToHex(schnorr.sign(id, secretKey)) };
}

/** Confere o formato e a assinatura do que veio de um relay. */
export function readPost(data: unknown): PostEvent | null {
  const event = data as PostEvent | null;
  if (
    typeof event !== 'object' ||
    event?.kind !== POST_KIND ||
    !/^[0-9a-f]{64}$/.test(String(event.id)) ||
    !/^[0-9a-f]{64}$/.test(String(event.pubkey)) ||
    !/^[0-9a-f]{128}$/.test(String(event.sig)) ||
    !Number.isSafeInteger(event.created_at) ||
    typeof event.content !== 'string' ||
    event.content.length > MAX_POST_CHARS ||
    !Array.isArray(event.tags) ||
    event.tags.length > 10 ||
    !event.tags.every((tag) => Array.isArray(tag) && tag.every((v) => typeof v === 'string'))
  ) {
    return null;
  }
  try {
    const id = eventId(event);
    if (bytesToHex(id) !== event.id) return null;
    return schnorr.verify(hexToBytes(event.sig), id, hexToBytes(event.pubkey)) ? event : null;
  } catch {
    return null;
  }
}

export const matches = (filter: PostFilter, event: PostEvent) =>
  'box' in filter ? boxOf(event) === filter.box : filter.authors.includes(event.pubkey);

/** Um relay em memória, para os testes: guarda e entrega como os de verdade. */
export class MemoryRelay {
  private readonly stored = new Map<string, PostEvent>();
  private readonly offices = new Set<(event: PostEvent) => void>();
  /** `false`: o relay não responde (aparelho sem internet). */
  online = true;

  office(): PostOffice {
    let filters: readonly PostFilter[] = [];
    let deliver: (event: PostEvent) => void = () => {};
    const receive = (event: PostEvent) => {
      if (filters.some((filter) => matches(filter, event))) deliver(event);
    };
    this.offices.add(receive);
    return {
      publish: async (event) => this.accept(event),
      sendNow: (event) => void this.accept(event),
      watch: (next, onEvent) => {
        filters = next;
        deliver = onEvent;
        if (this.online) for (const event of this.stored.values()) receive(event);
      },
      wake: () => {},
      close: () => void this.offices.delete(receive),
    };
  }

  /** Tudo o que o relay consegue ver. */
  contents(): string {
    return JSON.stringify([...this.stored.values()]);
  }

  private accept(event: PostEvent): boolean {
    if (!this.online || !readPost(event)) return false;
    const current = this.stored.get(postAddress(event));
    if (current && current.created_at > event.created_at) return false;
    this.stored.set(postAddress(event), event);
    for (const receive of [...this.offices]) receive(event);
    return true;
  }
}

/** Sem rede nenhuma. */
export class SilentPostOffice implements PostOffice {
  publish = async () => false;
  sendNow() {}
  watch() {}
  wake() {}
  close() {}
}
