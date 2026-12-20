/**
 * Criptografia ponta a ponta (AES-256-GCM) e fragmentação transparente para o relay cifrado.
 *
 * O relay público só enxerga um tópico opaco (hash de `roomId + secret`) e bytes cifrados;
 * sem o segredo do convite, ninguém lê nem forja mensagens.
 */

/** Tamanho máximo de cada fragmento antes de cifrar (cabe com folga em relays Nostr na porta 443). */
export const RELAY_CHUNK_BYTES = 24 * 1024;
/** Quantas mensagens incompletas manter em memória ao mesmo tempo. */
const MAX_PENDING_MESSAGES = 32;
/** Tempo máximo esperando partes faltantes antes de descartar. */
const PENDING_TTL_MS = 30_000;

const enc = new TextEncoder();

export interface RelayCrypto {
  /** Tópico opaco (hex de 32 chars): quem não tem o segredo não descobre a sala. */
  topic: string;
  /** Cifra um payload binário para base64 (`iv(12) || ciphertext+tag`). */
  encrypt: (plain: Uint8Array) => Promise<string>;
  /** Decifra base64 para bytes; retorna `null` se a chave ou a integridade falharem. */
  decrypt: (encoded: string) => Promise<Uint8Array | null>;
}

async function sha256(input: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest('SHA-256', enc.encode(input));
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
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

/** Deriva tópico opaco e chave AES-256-GCM a partir da sala e do segredo da campanha. */
export async function createRelayCrypto(roomId: string, secret: string): Promise<RelayCrypto> {
  const [topicHash, keyMaterial] = await Promise.all([
    sha256(`tabula-relay-topic-v1:${roomId}:${secret}`),
    sha256(`tabula-relay-key-v1:${roomId}:${secret}`),
  ]);
  const key = await crypto.subtle.importKey('raw', keyMaterial, 'AES-GCM', false, [
    'encrypt',
    'decrypt',
  ]);
  const topic = `tr1-${toHex(topicHash).slice(0, 32)}`;

  return {
    topic,
    async encrypt(plain) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        plain as BufferSource,
      );
      const combined = new Uint8Array(12 + cipher.byteLength);
      combined.set(iv, 0);
      combined.set(new Uint8Array(cipher), 12);
      return toBase64(combined);
    },
    async decrypt(encoded) {
      const combined = fromBase64(encoded);
      if (!combined || combined.byteLength < 28) return null;
      const iv = combined.subarray(0, 12);
      const cipher = combined.subarray(12);
      try {
        const plain = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: iv as BufferSource },
          key,
          cipher as BufferSource,
        );
        return new Uint8Array(plain);
      } catch {
        return null;
      }
    },
  };
}

export interface RelayFrame {
  /** Identificador único da mensagem lógica (para deduplicação e remontagem). */
  id: string;
  /** Índice desta parte (0-based). */
  i: number;
  /** Total de partes (>= 1). */
  n: number;
  /** Bytes desta parte em base64. */
  d: string;
}

/** Divide um payload em 1 ou mais frames prontos para envio pelo relay. */
export function splitRelayFrames(
  id: string,
  data: Uint8Array,
  chunkSize = RELAY_CHUNK_BYTES,
): RelayFrame[] {
  const total = Math.max(1, Math.ceil(data.byteLength / chunkSize));
  const frames: RelayFrame[] = [];
  for (let i = 0; i < total; i++) {
    const slice = data.subarray(i * chunkSize, (i + 1) * chunkSize);
    frames.push({ id, i, n: total, d: toBase64(slice) });
  }
  return frames;
}

interface PendingAssembly {
  total: number;
  parts: (Uint8Array | undefined)[];
  received: number;
  updatedAt: number;
}

/** Remonta frames fragmentados e deduplica mensagens repetidas vindas de múltiplos relays. */
export class RelayFrameAssembler {
  private readonly pending = new Map<string, PendingAssembly>();
  private readonly seen = new Set<string>();
  private readonly seenOrder: string[] = [];

  constructor(private readonly maxSeen = 512) {}

  add(frame: RelayFrame, now = Date.now()): Uint8Array | null {
    if (!frame.id || frame.n < 1 || frame.n > 64 || frame.i < 0 || frame.i >= frame.n) return null;
    if (this.seen.has(frame.id)) return null;

    const bytes = fromBase64(frame.d);
    if (!bytes) return null;

    if (frame.n === 1) {
      this.markSeen(frame.id);
      return bytes;
    }

    this.prune(now);
    let entry = this.pending.get(frame.id);
    if (!entry) {
      if (this.pending.size >= MAX_PENDING_MESSAGES) {
        const oldest = this.pending.keys().next().value;
        if (oldest !== undefined) this.pending.delete(oldest);
      }
      entry = {
        total: frame.n,
        parts: new Array<Uint8Array | undefined>(frame.n),
        received: 0,
        updatedAt: now,
      };
      this.pending.set(frame.id, entry);
    }
    if (entry.total !== frame.n || entry.parts[frame.i] !== undefined) return null;
    entry.parts[frame.i] = bytes;
    entry.received += 1;
    entry.updatedAt = now;

    if (entry.received < entry.total) return null;
    this.pending.delete(frame.id);
    this.markSeen(frame.id);

    const totalLen = entry.parts.reduce((sum, p) => sum + (p?.byteLength ?? 0), 0);
    const out = new Uint8Array(totalLen);
    let offset = 0;
    for (const part of entry.parts) {
      if (!part) return null;
      out.set(part, offset);
      offset += part.byteLength;
    }
    return out;
  }

  private markSeen(id: string): void {
    this.seen.add(id);
    this.seenOrder.push(id);
    if (this.seenOrder.length > this.maxSeen) {
      const oldest = this.seenOrder.shift();
      if (oldest !== undefined) this.seen.delete(oldest);
    }
  }

  private prune(now: number): void {
    for (const [id, entry] of this.pending) {
      if (now - entry.updatedAt > PENDING_TTL_MS) this.pending.delete(id);
    }
  }
}
