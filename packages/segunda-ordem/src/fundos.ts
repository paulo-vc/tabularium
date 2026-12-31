/* Os fundos ficam guardados uma vez só, mesmo quando várias fichas usam o mesmo. */
import { loja } from './loja';
import type { F, Vis } from './tipos';
const K = 'op2:bg:',
  V = 'op2:visual',
  nome = (u: string) => {
    let h = 7;
    for (let i = 0; i < u.length; i += 7) h = (h * 31 + u.charCodeAt(i)) >>> 0;
    return `${h.toString(36)}${u.length.toString(36)}`;
  };
export const guarda = (u: string) => {
    if (!u.startsWith('data:')) return u;
    const n = nome(u);
    try {
      if (!loja.getItem(K + n)) loja.setItem(K + n, u);
      return 'ref:' + n;
    } catch {
      return u;
    }
  },
  acha = (u: unknown) => {
    if (typeof u !== 'string' || !u.startsWith('ref:')) return u;
    try {
      return loja.getItem(K + u.slice(4)) ?? '';
    } catch {
      return '';
    }
  };
const CP = ['bg', 'bgv', 'fi'] as const,
  passa = (v: Vis, g: (u: unknown) => unknown): Vis => ({
    ...v,
    ...Object.fromEntries(CP.filter((k) => v[k]).map((k) => [k, g(v[k])])),
  });
export const leve = (f: F): F =>
  CP.some((k) => f.vis[k]) ? { ...f, vis: passa(f.vis, (u) => guarda(u as string)) } : f;
export const cheia = (o: unknown): unknown => {
  const q = o as F | null;
  return q?.vis && CP.some((k) => q.vis[k]) ? { ...q, vis: passa(q.vis, acha) } : o;
};
export const fundos = (): { k: string; u: string }[] => {
  const l: { k: string; u: string }[] = [];
  try {
    for (let i = 0; i < loja.length; i++) {
      const k = loja.key(i)!;
      if (k.startsWith(K)) l.push({ k, u: loja.getItem(k)! });
    }
  } catch {
    /**/
  }
  return l;
};
export const guardaVis = (v: Vis) => {
  try {
    loja.setItem(V, JSON.stringify({ ...v, bg: guarda(v.bg), bgv: guarda(v.bgv) }));
    return true;
  } catch {
    return false;
  }
};
export const temVis = (): Vis | null => {
  try {
    const v = JSON.parse(loja.getItem(V) ?? 'null') as Vis | null;
    return v ? { ...v, bg: acha(v.bg) as string, bgv: acha(v.bgv) as string } : null;
  } catch {
    return null;
  }
};
