/* Os dados e a Zona de Acerto. */
import type { Saida, Zona } from './tipos';

const sorteio = new Uint32Array(1);

/** Um dado justo, com o sorteio do navegador. */
export const dado = (lados: number): number => {
  const teto = Math.floor(0x100000000 / lados) * lados;
  do crypto.getRandomValues(sorteio);
  while (sorteio[0] >= teto);
  return (sorteio[0] % lados) + 1;
};

/** Do pior ao melhor. */
export const NIVEIS = [
  'Falha Extrema',
  'Falha Regular',
  'Sucesso Regular',
  'Sucesso Extremo',
] as const;
/** A partir de quanto é sucesso. */
const SUCESSO: Record<Zona, number> = { reduzida: 10, normal: 13, aumentada: 16 };
export const ZONAS: readonly (readonly [Zona, string])[] = [
  ['reduzida', 'Reduzida'],
  ['normal', 'Normal'],
  ['aumentada', 'Aumentada'],
];
/** As faixas de cada nível, na ordem de `NIVEIS`. */
export const faixas = (zona: Zona) => {
  const sucesso = SUCESSO[zona];
  return ['1', `2 a ${sucesso - 1}`, `${sucesso} a 19`, '20'];
};

/** O nível de um d20: 1 no dado é sempre Falha Extrema, e 20 ou mais é sempre Sucesso Extremo. */
export const nivelDoTeste = (saiu: number, soma: number, zona: Zona): 0 | 1 | 2 | 3 => {
  if (saiu === 1) return 0;
  const total = saiu + soma;
  return total >= 20 ? 3 : total >= SUCESSO[zona] ? 2 : 1;
};

export interface Rolada {
  t: number;
  x: string;
  ds: Saida[];
}

/** Rola `2d4+8`, `1d6` ou um número. */
export function rolaFormula(formula: string): Rolada {
  let t = 0;
  const partes: string[] = [];
  const ds: Saida[] = [];
  for (const [, sinal, quantos, faces, fixo] of formula
    .replace(/\s/g, '')
    .matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/gi)) {
    const vez = sinal === '-' ? -1 : 1;
    let parte = Number(fixo ?? 0);
    let conta = String(parte);
    if (faces) {
      const lados = Math.max(2, Math.min(1000, Number(faces)));
      const saidas = Array.from({ length: Math.min(40, Number(quantos || 1)) }, () => dado(lados));
      ds.push(...saidas.map((valor) => ({ faces: lados, valor })));
      parte = saidas.reduce((soma, valor) => soma + valor, 0);
      conta = `${saidas.length}d${lados} (${saidas.join(', ')})`;
    }
    t += vez * parte;
    partes.push(`${vez < 0 ? '− ' : partes.length ? '+ ' : ''}${conta}`);
  }
  return { t: Math.max(0, t), x: partes.join(' '), ds };
}
export const temDado = (formula: string) => /\d*d\d/i.test(formula);
