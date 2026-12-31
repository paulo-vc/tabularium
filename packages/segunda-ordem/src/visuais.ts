/* Os visuais que a pessoa guardou, para vestir em outras fichas. */
import { loja } from './loja';
import { cheia, leve, temVis } from './fundos';
import { lerF, uid, vaziaC, type C, type Vis } from './tipos';
export interface Vz {
  id: string;
  n: string;
  v: Vis;
  /** miniatura */ m?: string;
}
const K = 'op2:visuais',
  le = (o: unknown): Vis => (lerF(cheia({ ...vaziaC(), vis: o })) as C).vis;
export const visuais = (): Vz[] => {
  try {
    const r = loja.getItem(K);
    if (!r) {
      const v = temVis();
      return v ? [{ id: 'antigo', n: 'Meu visual', v }] : [];
    }
    const l = JSON.parse(r);
    return Array.isArray(l)
      ? l
          .filter((q) => q?.v)
          .map((q) => ({
            id: String(q.id ?? uid()),
            n: String(q.n ?? 'Visual').slice(0, 40),
            v: le(q.v),
            ...(typeof q.m === 'string' && q.m.startsWith('data:image/') ? { m: q.m } : {}),
          }))
      : [];
  } catch {
    return [];
  }
};
export const gravaVis = (l: Vz[]) => {
  try {
    loja.setItem(
      K,
      JSON.stringify(l.slice(0, 40).map((q) => ({ ...q, v: leve({ ...vaziaC(), vis: q.v }).vis }))),
    );
    return true;
  } catch {
    return false;
  }
};
export const lerVz = (o: unknown): Vz | null => {
  const q = o as { app?: string; visual?: unknown; nome?: string } | null;
  return q?.app === 'segunda-ordem' && q.visual
    ? { id: uid(), n: String(q.nome ?? 'Visual').slice(0, 40), v: le(q.visual) }
    : null;
};
