/* A foto de quem está na cena, ou a silhueta. */
import { useMemo } from 'react';
import { OFI } from './oficiais';
import { CRI, CRM, CRO, CRV } from './prontos';
import type { F, Img, Pt } from './tipos';
import { useApp } from './ui';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import { vultoDe } from './vulto';
export const Rosto = ({ i, s = 52 }: { i: Img | null; s?: number }) => (
  <span className={`rst${i?.u ? '' : ' sil'}`} style={{ width: s, height: s }} aria-hidden="true">
    <img
      src={i?.u || vultoDe(i?.r ?? 'heitor')[0]}
      alt=""
      loading="lazy"
      style={((k) => ({ transform: `scale(${i?.es ? -k : k},${k})` }))(
        i?.u && i.w && i.h / i.w > 1.7 ? 1.55 : 1,
      )}
    />
  </span>
);
/** Acha a imagem pela ficha guardada, e depois pelas prontas: a cena guarda a criatura sem foto para não encher a memória. */
export function useFoto(p: Pt, f: F | null): Img | null {
  const { lista } = useApp(),
    n = p.cr?.nome ?? p.ag?.nome ?? '',
    t = p.cr ? 'c' : 'a';
  const pr = useMemo(() => {
    if (f?.img.u && !p.cr) return null;
    const a = lista().find((q) => q.f.t === t && q.f.nome === n && q.f.img.u)?.f,
      b =
        t === 'c'
          ? [...CRO, ...CRV, ...CRL, ...CRI, ...CRM, ...CRY].find(
              (q) => q.nome === n || q.nome === p.cr?.ori,
            )
          : OFI.flatMap((g) => g.l).find((q) => q.nome === n);
    return (a ?? b)?.img ?? (t === 'c' ? ({ ...f?.img, r: 'monstro', u: '' } as Img) : null);
  }, [n, t]);
  return f?.img.u ? f.img : (pr ?? f?.img ?? null);
}
