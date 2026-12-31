/* Teste rápido, com as condições, o pavor e a fase já na conta. Usado nos desafios e nas cenas especiais. */
import type { Ak, Dd } from './base';
import { passo, atT, perK, type F } from './tipos';
import { penas } from './dados-cond';
import { sequela } from './dados-queda';
import { rolaDs, type Rol } from './Rolar';
/** Sobe ou desce passos: mexe primeiro na perícia, e o que sobrar vai para o atributo. */
export function par(f: F, k: string, n = 0, at?: Ak): [Dd, Dd] {
  const P = perK(f, k),
    a = atT(f, at ?? P.a),
    t = n + penas(f, k).reduce((s, q) => s + q[1], 0),
    d = passo(P.d, t),
    E = [4, 6, 8, 10, 12],
    foi = P.d === 20 ? t : E.indexOf(d) - E.indexOf(P.d);
  return [d, passo(a, t - foi)];
}
export const testa = (
  f: F,
  k: string,
  dt: number,
  n = 0,
  ex: Dd[] = [],
  at?: Ak,
  titulo?: string,
): Rol =>
  rolaDs(
    [...par(f, k, n, at), ...(f.t === 'c' && f.fas[f.fn]?.d ? [f.fas[f.fn].d as Dd] : []), ...ex],
    f.pav,
    dt,
    sequela(f, k, at ?? perK(f, k).a).reduce((s, q) => s + q[1], 0),
    titulo ?? `${f.nome || 'Teste'}: ${perK(f, k).n}`,
  );
/** As duas maiores, para o crítico. */
export const duas = (r: Rol) =>
  [...r.v]
    .sort((a, b) => b - a)
    .slice(0, 2)
    .reduce((a, b) => a + b, 0);
/** Tira PV ou PD, contando o Alquebrado. */
export const perde = <T extends F>(f: T, k: 'pv' | 'pd', n: number): T => ({
  ...f,
  [k]: Math.max(
    0,
    f[k] - n - (k === 'pd' && n > 0 && f.con.some((q) => q.k === 'alquebrado') ? 1 : 0),
  ),
});
