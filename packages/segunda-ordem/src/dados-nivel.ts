/* O que cada nível dá. Higan usa a tabela do Fernando; os outros, a do playtest do Krampus. */
import { maisP } from './guia';
import { DDS, vidaDe, type Dd } from './base';
import type { F, S } from './tipos';
export type Km = 'hab' | 'per' | 'atr' | 'mel';
export interface Mc {
  k: Km;
  t: string;
  n?: number;
}
const M = (k: Km, t: string, n?: number): Mc => ({ k, t, ...(n ? { n } : {}) });
const LIVRO: Record<number, Mc[]> = {
  1: [M('hab', 'Habilidade do perfil e da vocação')],
  2: [M('hab', 'Um poder geral')],
  3: [
    M('per', 'Seis passos de perícia', 6),
    M('mel', 'Vira veterano: perícias até d8, e a habilidade da vocação melhora'),
  ],
  4: [M('hab', 'Especialização, e a primeira habilidade dela')],
  5: [M('hab', 'Outro poder geral')],
  6: [
    M('per', 'Seis passos de perícia', 6),
    M('mel', 'Vira elite: perícias até d10 e atributos até d12'),
  ],
  7: [M('hab', 'Segunda habilidade da especialização')],
  8: [M('hab', 'Outro poder geral')],
  9: [M('per', 'Seis passos de perícia', 6), M('mel', 'Vira lenda: perícias até d12')],
  10: [M('hab', 'Última habilidade da especialização')],
};
const HIGAN: Record<number, Mc[]> = {
  1: [M('hab', 'Habilidade do perfil, e uma ativa e uma passiva da vocação')],
  2: [M('per', 'Dois passos de perícia', 2), M('hab', 'Uma habilidade secundária do perfil')],
  3: [
    M('per', 'Dois passos de perícia', 2),
    M('mel', 'A habilidade ativa da vocação fica aprimorada: dobra o dado ou custa menos'),
  ],
  4: [
    M('per', 'Dois passos de perícia', 2),
    M('atr', 'Um passo de atributo', 1),
    M('hab', 'Uma habilidade secundária'),
  ],
  5: [
    M('per', 'Dois passos de perícia', 2),
    M('mel', 'Perícias até d10, e a habilidade do perfil fica aprimorada'),
  ],
  6: [
    M('per', 'Dois passos de perícia', 2),
    M('hab', 'Uma habilidade secundária, ou um poder da especialização da equipe'),
  ],
  7: [M('per', 'Dois passos de perícia', 2)],
  8: [
    M('per', 'Dois passos de perícia', 2),
    M('atr', 'Um passo de atributo', 1),
    M('hab', 'Uma habilidade secundária'),
    M('mel', 'Perícias até d12'),
  ],
  9: [
    M('per', 'Dois passos de perícia', 2),
    M('mel', 'Abre as versões máximas da vocação e do perfil'),
  ],
  10: [
    M('per', 'Dois passos de perícia', 2),
    M('mel', 'Mais versões máximas da vocação e do perfil'),
  ],
};
/** Higan e a folha dele usam os elementos do Umbral, e não os de Ordem. */
export const noUmb = (f: F | null) => !!f && (f.modo === 'higan' || f.vis.l === 6);
export const higanP = (f: F) => f.modo === 'higan';
export const TABS = { LIVRO, HIGAN };
export const marcos = (f: F, n: number): Mc[] =>
  (higanP(f)
    ? HIGAN[n]
    : LIVRO[n]?.map((q) => {
        const x = q.k === 'per' ? maisP(f.at.m) : 0;
        return x
          ? { ...q, n: (q.n ?? 6) + x, t: `${(q.n ?? 6) + x} passos de perícia, ${x} pela Mente` }
          : q;
      })) ?? [];
/** Até onde uma perícia e um atributo podem subir neste nível. */
export const tetoP = (f: F, nv = f.nv): Dd =>
    f.modo === 'livre' || nv > 10
      ? 12
      : higanP(f)
        ? nv >= 8
          ? 12
          : nv >= 5
            ? 10
            : 8
        : nv >= 9
          ? 12
          : nv >= 6
            ? 10
            : nv >= 3
              ? 8
              : f.modo === 'krampus'
                ? 6
                : 8,
  tetoA = (f: F, nv = f.nv): Dd => (f.modo === 'livre' || nv >= 6 || higanP(f) ? 12 : 10);
/** PV e PD que o nível traz. Em Higan são 6 para dividir. */
export const vidaN = (s: S): [number, number] => {
  const [a, b] = vidaDe(s.nat, 1, 0, 0, s.nlv);
  return [a, b];
};
export const sobe1 = (d: Dd): Dd => DDS[Math.min(4, DDS.indexOf(d) + 1)] ?? d;
