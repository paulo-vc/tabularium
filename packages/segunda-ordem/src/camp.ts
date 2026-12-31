/* Campanhas que a pessoa cria. Cada ficha guarda o nome da campanha dela. */
import { loja } from './loja';
import { useSyncExternalStore } from 'react';
import { uid } from './tipos';
export interface Ses {
  id: string;
  n: string;
  d: string;
  x: string;
}
export interface Camp {
  id: string;
  n: string;
  x: string;
  /** tema da página */ t: string;
  not: string;
  s: Ses[];
}
const K = 'op2:camps',
  tx = (v: unknown, m: number) => (typeof v === 'string' ? v.slice(0, m) : ''),
  ob = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
export const lerCamp = (v: unknown): Camp | null => {
  const o = ob(v),
    n = tx(o.n, 60).trim();
  return n
    ? {
        id: tx(o.id, 20) || uid(),
        n,
        x: tx(o.x, 600),
        t: tx(o.t, 20) || 'ordem',
        not: tx(o.not, 20000),
        s: (Array.isArray(o.s) ? o.s : []).slice(0, 200).map((q) => {
          const l = ob(q);
          return { id: tx(l.id, 20) || uid(), n: tx(l.n, 80), d: tx(l.d, 30), x: tx(l.x, 8000) };
        }),
      }
    : null;
};
const unica = (l: Camp[]) => l.filter((q, i) => l.findIndex((z) => z.n === q.n) === i);
const le = (): Camp[] => {
  try {
    const l = JSON.parse(loja.getItem(K) ?? '[]');
    return Array.isArray(l) ? unica(l.map(lerCamp).filter((q): q is Camp => !!q)) : [];
  } catch {
    return [];
  }
};
let v = le();
const ouve = new Set<() => void>(),
  poe = (l: Camp[]) => {
    v = unica(l);
    let ok = true;
    try {
      loja.setItem(K, JSON.stringify(v));
    } catch {
      ok = false;
    }
    ouve.forEach((g) => g());
    return ok;
  };
export const useCamps = () =>
  useSyncExternalStore(
    (g) => {
      ouve.add(g);
      return () => {
        ouve.delete(g);
      };
    },
    () => v,
  );
export const gravaCamp = (c: Camp) =>
  poe(v.some((q) => q.id === c.id) ? v.map((q) => (q.id === c.id ? c : q)) : [c, ...v]);
export const tiraCamp = (id: string) => poe(v.filter((q) => q.id !== id));
export const nomeLivre = (n: string, id = '') =>
  !v.some((q) => q.id !== id && q.n.toLowerCase() === n.trim().toLowerCase());
export const novaCamp = (n: string, t = 'ordem'): Camp => ({
  id: uid(),
  n: n.trim(),
  x: '',
  t,
  not: '',
  s: [],
});
/** Campanha que veio num arquivo. Se já existe uma com esse nome, a daqui fica. */
export const juntaCamp = (o: unknown) => {
  const c = lerCamp(o);
  if (c && nomeLivre(c.n)) poe([c, ...v]);
  return c;
};
