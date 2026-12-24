import type { SessionDates, SignedDates } from '@tabula/domain';
import { ed25519 } from '@noble/curves/ed25519.js';
import { fromBase64Url, toBase64Url } from './identity';

/**
 * Na sessão, o Mestre já provou quem é. Num bilhete de amigo, não: outro jogador da mesa também
 * é amigo e conhece a campanha. Por isso as datas vão assinadas com a chave da campanha.
 */
const message = (campaignId: string, { updatedAt, sessions }: SessionDates): Uint8Array =>
  new TextEncoder().encode(
    `tabula/agenda/1\n${JSON.stringify([
      campaignId,
      updatedAt,
      sessions.map(({ id, at, note }) => [id, at, note ?? '']),
    ])}`,
  );

/** @returns `null` se a chave guardada não serve. */
export function signDates(
  secretKey: string,
  campaignId: string,
  { updatedAt, sessions }: SessionDates,
): SignedDates | null {
  const key = fromBase64Url(secretKey);
  if (key?.length !== 32) return null;
  const dates = { updatedAt, sessions };
  return { campaignId, dates, proof: toBase64Url(ed25519.sign(message(campaignId, dates), key)) };
}

/** Só o dono da chave da campanha marca as datas dela. */
export function verifyDates(gmKey: string, { campaignId, dates, proof }: SignedDates): boolean {
  const key = fromBase64Url(gmKey);
  const signature = fromBase64Url(proof);
  if (key?.length !== 32 || signature?.length !== 64) return false;
  try {
    return ed25519.verify(signature, message(campaignId, dates), key);
  } catch {
    return false;
  }
}
