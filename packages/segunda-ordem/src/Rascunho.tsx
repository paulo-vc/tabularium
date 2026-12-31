/* O que está sendo criado. Fica guardado até virar ficha, e funciona igual a uma ficha aberta. */
import { loja, vezDaLoja } from './loja';
import { useSyncExternalStore, type ReactNode } from 'react';
import { lerF, type C, type F, type S } from './tipos';
import { Ctx, useApp } from './ui';
export interface Rs<T extends F> {
  f: T;
  k: string;
  p: number;
  /** o que ele faz melhor, para refazer a conta */ fo?: string;
}
function faz<T extends F>(K: string, t: T['t']) {
  const ouve = new Set<() => void>(),
    hist: T[] = [];
  const le = (): Rs<T> | null => {
    try {
      const o = JSON.parse(loja.getItem(K) ?? 'null'),
        f = o && lerF(o.f);
      return f?.t === t && typeof o.k === 'string'
        ? {
            f: f as T,
            k: o.k,
            p: Math.max(0, Math.min(9, Number(o.p) || 0)),
            ...(typeof o.fo === 'string' ? { fo: o.fo } : {}),
          }
        : null;
    } catch {
      return null;
    }
  };
  let r: Rs<T> | null = null,
    vez = -1;
  /** Outra ficha aberta: o rascunho é o dela. */
  const confere = () => {
    if (vez === vezDaLoja()) return;
    vez = vezDaLoja();
    r = le();
    hist.length = 0;
  };
  const avisa = () => ouve.forEach((g) => g());
  const poe = (n: Rs<T> | null) => {
    confere();
    if (n && r && n.f !== r.f) {
      hist.push(r.f);
      if (hist.length > 40) hist.shift();
    }
    if (!n) hist.length = 0;
    r = n;
    try {
      if (n) loja.setItem(K, JSON.stringify(n));
      else loja.removeItem(K);
    } catch {
      try {
        loja.setItem(K, JSON.stringify({ ...n, f: { ...n!.f, img: { ...n!.f.img, u: '' } } }));
      } catch {
        /**/
      }
    }
    avisa();
  };
  const usa = () =>
    useSyncExternalStore(
      (g) => {
        ouve.add(g);
        return () => {
          ouve.delete(g);
        };
      },
      () => {
        confere();
        return r;
      },
    );
  function Dentro({ children }: { children: ReactNode }): ReactNode {
    const app = useApp(),
      d = usa();
    if (!d) return null;
    const up = (_: string, g: (f: F) => F) => {
      if (r) poe({ ...r, f: g(r.f) as T });
    };
    return (
      <Ctx.Provider
        value={{
          ...app,
          f: d.f,
          up,
          upS: (_, g) => up('', (x) => (x.t === 'a' ? g(x as S) : x)),
          upC: (_, g) => up('', (x) => (x.t === 'c' ? g(x as C) : x)),
          undo: () => {
            const u = hist.pop();
            if (u && r) {
              r = { ...r, f: u };
              avisa();
            }
          },
          open: (n) => app.open(n === null ? null : <Dentro>{n}</Dentro>),
          edita: () => 0,
        }}
      >
        {children}
      </Ctx.Provider>
    );
  }
  return { poe, usa, Dentro };
}
const A = faz<S>('op2:rasc', 'a'),
  B = faz<C>('op2:rascC', 'c');
export const poeR = A.poe,
  useR = A.usa,
  Rasc = A.Dentro,
  poeRC = B.poe,
  useRC = B.usa,
  RascC = B.Dentro;
