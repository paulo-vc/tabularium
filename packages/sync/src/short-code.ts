/**
 * Código curto: 20 letras e números ("K7QM-2XPA-9DFR-WB3N-4HTC"), para ditar ou digitar no
 * celular. Leva 100 bits. Usado no convite da campanha e no código de amigo.
 */

/** 100 bits, em 13 bytes (os 4 últimos bits não entram no código). */
export const SHORT_CODE_BYTES = 13;
/** Base32 de Crockford: sem I, L, O e U, que se confundem ao ditar ou digitar. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export const text = (value: string) => new TextEncoder().encode(value);

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

const groups = (code: string) => (code.match(/.{4}/g) ?? []).join('-');

/** Os primeiros 100 bits, em grupos de 4 letras. */
export function formatShortCode(bytes: Uint8Array): string {
  let out = '';
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return groups(out.slice(0, 20));
}

/**
 * Lê um código digitado: aceita minúsculas, espaços e hífens, e troca O por 0 e I/L por 1.
 * @returns o código normalizado, ou `null` se não for um código curto.
 */
export function parseShortCode(input: string): string | null {
  const clean = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (clean.length !== 20 || ![...clean].every((char) => ALPHABET.includes(char))) return null;
  return groups(clean);
}

/** Enquanto se digita: maiúsculas e um hífen a cada 4. */
export const formatCodeInput = (input: string): string =>
  (
    input
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '')
      .slice(0, 20)
      .match(/.{1,4}/g) ?? []
  ).join('-');
