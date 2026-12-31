/* Os pontos de cada nível: atributos, e PV e PD. A ficha mostra a conta, e quem distribui é a pessoa. */
import { pat } from './base';
import { bonV } from './dados-meuvo';
import { modDe } from './guia';
import { passosA, type F, type S } from './tipos';
/** Cada nível dá isto para dividir entre PV e PD. */
export const PTN = 6;
export interface Pt {
  u: number;
  t: number;
  /** quanto falta; negativo quando passou */ f: number;
}
export interface PtV extends Pt {
  /** o que já vem dos dados e da vocação */ b: [number, number];
  g: [number, number];
}
export const vidaP = (f: F): PtV | null => {
  if (f.t !== 'a' || f.modo === 'livre' || f.nv < 1) return null;
  const [c, d] = bonV((f as S).voc, pat(f.nv)),
    b: [number, number] = [f.at.f + c, f.at.e + d],
    g: [number, number] = [f.pvM - b[0], f.pdM - b[1]],
    t = PTN * f.nv,
    u = g[0] + g[1];
  return { u, t, f: t - u, b, g };
};
/** Passos de atributo: 2 na criação. Em Higan, mais um nos níveis 4 e 8. */
export const atrP = (f: F): Pt | null => {
  if (f.t !== 'a' || f.modo === 'livre') return null;
  const t =
      modDe(f.modo, f.nv).at + (f.modo === 'higan' ? Number(f.nv >= 4) + Number(f.nv >= 8) : 0),
    u = passosA(f);
  return t ? { u, t, f: t - u } : null;
};
