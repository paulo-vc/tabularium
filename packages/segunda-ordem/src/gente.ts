/* Acha a ficha de verdade de quem está na cena, e grava nela. */
import { uid, type C, type F, type Pt, type S } from './tipos';
import type { App } from './ui';
export interface Qm {
  id: string;
  n: string;
  f: F;
  g: (f: F) => void;
}
export function acha(
  app: App,
  p: Pt | undefined,
): { f: F | null; id: string; grava: (f: F) => void } {
  const { lista, troca, setMesa } = app,
    l = p && !p.cr && !p.ag ? lista().filter((q) => q.f.t === 'a') : [],
    a = l.find((q) => q.id === p!.fid) ?? l.find((q) => !p!.fid && q.f.nome === p!.n),
    so = (o: Partial<Pt>) =>
      setMesa((m) => ({ ...m, pt: m.pt.map((q) => (q.id === p!.id ? { ...q, ...o } : q)) })),
    vida = (f: F) => ({ pv: f.pv, pvM: f.pvM, pd: f.pd, pdM: f.pdM });
  if (!p) return { f: null, id: '', grava: () => 0 };
  if (a)
    return {
      f: a.f,
      id: a.id,
      grava: (f) => {
        troca(a.id, f);
        so(vida(f));
      },
    };
  const q = p.cr ?? p.ag;
  return {
    f: q ? ({ ...q, pv: p.pv, pvM: p.pvM, pd: p.pd, pdM: p.pdM } as F) : null,
    id: '',
    grava: (f) => so(f.t === 'c' ? { cr: f as C, ...vida(f) } : { ag: f as S, ...vida(f) }),
  };
}
/** Os agentes da cena que têm ficha. */
export const agentes = (app: App): Qm[] =>
  app.mesa.pt
    .filter((p) => !p.cr)
    .flatMap((p) => {
      const { f, grava } = acha(app, p);
      return f ? [{ id: p.id, n: p.n, f, g: grava }] : [];
    });
/** Quem pode tentar um desafio: a cena, e depois as fichas guardadas. */
export const todos = (app: App): Qm[] => {
  const a = agentes(app),
    n = new Set(a.map((q) => q.f.nome));
  return [
    ...a,
    ...app
      .lista()
      .filter((q) => q.f.t === 'a' && !n.has(q.f.nome))
      .map((q) => ({
        id: 'l_' + (q.id || uid()),
        n: q.f.nome || 'Sem nome',
        f: q.f,
        g: (f: F) => app.troca(q.id, f),
      })),
  ];
};
