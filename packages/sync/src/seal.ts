import { RollEntrySchema, type RollEntry, type RollSeal } from '@tabula/domain';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { z } from 'zod';
import { toBase64Url } from './identity';

/**
 * Rolagem lacrada (compromisso e revelação). Quem rola sorteia no próprio aparelho, como
 * sempre, mas manda à mesa só o lacre: o SHA-256 da rolagem com um segredo aleatório. Ninguém,
 * nem o Mestre, descobre o resultado pelo lacre (o segredo tem 128 bits). Na revelação, quem
 * rolou manda a rolagem e o segredo; o Mestre confere que batem com o lacre antes de mostrar.
 */

/** O que abre o lacre: a rolagem exatamente como foi lacrada, e o segredo. */
export const SealOpeningSchema = z.object({
  id: RollEntrySchema.shape.id,
  /** A rolagem em JSON, exatamente o texto que entrou no lacre. */
  payload: z.string().max(16_000),
  /** 128 bits, base64url. */
  nonce: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
});
export type SealOpening = z.infer<typeof SealOpeningSchema>;

const commit = (nonce: string, payload: string) =>
  bytesToHex(sha256(new TextEncoder().encode(`tabula/lacre/1\n${nonce}\n${payload}`)));

/** Lacra uma rolagem: o lacre vai à mesa; a abertura fica guardada com quem rolou. */
export function sealRoll(
  entry: RollEntry,
  requestId?: string,
): { seal: RollSeal; opening: SealOpening } {
  const payload = JSON.stringify(entry);
  const nonce = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));
  return {
    seal: {
      id: entry.id,
      at: entry.at,
      authorId: entry.authorId,
      authorName: entry.authorName,
      label: entry.label,
      ...(requestId !== undefined && { requestId }),
      commitment: commit(nonce, payload),
    },
    opening: { id: entry.id, payload, nonce },
  };
}

/**
 * Confere a abertura de um lacre. Devolve a rolagem (já marcada como revelada) se o segredo e
 * o texto batem com o lacre e a rolagem é a anunciada (mesmo ID, autor, nome e pedido); senão,
 * `null`.
 */
export function openSeal(seal: RollSeal, opening: SealOpening): RollEntry | null {
  if (opening.id !== seal.id || commit(opening.nonce, opening.payload) !== seal.commitment) {
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(opening.payload);
  } catch {
    return null;
  }
  const parsed = RollEntrySchema.safeParse(raw);
  if (!parsed.success) return null;
  const entry = parsed.data;
  if (
    entry.id !== seal.id ||
    entry.authorId !== seal.authorId ||
    entry.label !== seal.label ||
    entry.secret ||
    entry.requestId !== seal.requestId
  ) {
    return null;
  }
  return { ...entry, sealed: 'revelada' };
}
