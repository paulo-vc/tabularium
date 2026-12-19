import type { z } from 'zod';
import { embeddedImageSchema } from '../image/embedded';

/** Lado maior do retrato depois de reduzido. A 1.2.0 e as anteriores recusam um maior. */
export const PORTRAIT_MAX_SIDE = 384;
/**
 * Lado maior nas fichas em que o retrato ocupa uma coluna inteira (Mysterium). Só em sistemas
 * que pedem uma versão do app que já o aceita.
 */
export const PORTRAIT_LARGE_SIDE = 768;
/**
 * Tamanho máximo do retrato (data URL). Vai junto com a ficha para o Mestre, numa mensagem
 * da sessão de até 512 KB: o retrato precisa caber com folga ao lado dos valores.
 */
export const PORTRAIT_MAX_CHARS = 120_000;

/** Retrato do personagem, embutido na ficha. */
export const PortraitSchema = embeddedImageSchema({
  maxChars: PORTRAIT_MAX_CHARS,
  maxSide: PORTRAIT_LARGE_SIDE,
});
export type Portrait = z.infer<typeof PortraitSchema>;
