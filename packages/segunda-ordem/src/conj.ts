/* Conjuntos de perícias da pessoa: quais existem, com que nome e em que atributo. */
import { loja } from './loja';
import { PER, type Ak, type Dd } from './base';
import { lerS, uid, usaP, type F } from './tipos';
/** oc: escondidas. mo: das que o modelo esconderia, as que este conjunto mostra. px: perícias novas. */
export interface Cj {
  id: string;
  n: string;
  per: string[];
  ren: Record<string, string>;
  atp: Record<string, Ak>;
  px: { n: string; a: Ak; x: string }[];
}
const K = 'op2:conj';
const le = (o: unknown): Cj | null => {
  const q = o as Partial<Cj> | null;
  if (!q || typeof q !== 'object' || !Array.isArray(q.per)) return null;
  const s = lerS({
    nome: '',
    ren: q.ren,
    atp: q.atp,
    px: (Array.isArray(q.px) ? q.px : []).map((z) => ({ ...z, d: 4 })),
  });
  return {
    id: String(q.id ?? uid()).slice(0, 20),
    n: String(q.n ?? 'Conjunto').slice(0, 40),
    per: q.per.filter((k) => PER.some((p) => p[0] === k)),
    ren: s.ren,
    atp: s.atp,
    px: s.px.map((z) => ({ n: z.n, a: z.a, x: z.x ?? '' })),
  };
};
export const conjs = (): Cj[] => {
  try {
    const l = JSON.parse(loja.getItem(K) ?? '[]');
    return Array.isArray(l) ? l.map(le).filter((q): q is Cj => !!q) : [];
  } catch {
    return [];
  }
};
export const gravaCj = (l: Cj[]) => {
  try {
    loja.setItem(K, JSON.stringify(l.slice(0, 30)));
    return true;
  } catch {
    return false;
  }
};
export const lerCj = (o: unknown): Cj | null => {
  const q = o as { app?: string; conjunto?: unknown } | null;
  const c = q?.app === 'segunda-ordem' ? le(q.conjunto) : null;
  return c && { ...c, id: uid() };
};
/** Tira um conjunto do que a ficha mostra agora. */
export const deF = (f: F, n = ''): Cj => ({
  id: uid(),
  n,
  per: PER.filter((p) => usaP(f, p[0])).map((p) => p[0]),
  ren: { ...f.ren },
  atp: { ...f.atp },
  px: f.px.map((z) => ({ n: z.n, a: z.a, x: z.x ?? '' })),
});
/** Põe o conjunto na ficha. O dado de quem continua não muda. */
export const vesteCj = (f: F, c: Cj): F => ({
  ...f,
  era: 4,
  oc: PER.map((p) => p[0]).filter((k) => !c.per.includes(k)),
  per: Object.fromEntries(
    PER.map((p) => [p[0], c.per.includes(p[0]) ? (f.per[p[0]] ?? 4) : 4]),
  ) as Record<string, Dd>,
  ren: { ...c.ren },
  atp: { ...c.atp },
  px: c.px.map((z) => {
    const v = f.px.find((q) => q.n === z.n);
    return { id: v?.id ?? uid(), n: z.n, a: z.a, x: z.x, d: v?.d ?? (4 as Dd) };
  }),
  cj: c.n,
});

/** Pacotes que já vêm prontos. A cena é a imagem do cartão, e também o fundo que combina. */
const P = (
  n: string,
  x: string,
  cen: string,
  fora: string,
  ren: Record<string, string> = {},
  px: Cj['px'] = [],
): Cj & { x: string; cen: string } => ({
  id: `p_${n}`,
  n,
  x,
  cen,
  per: PER.map((p) => p[0]).filter((k) => !fora.split(' ').includes(k)),
  ren,
  atp: {},
  px,
});
export const PRONTOS = [
  P(
    'Higan',
    'Japão rural, colégio e santuário. As 20 perícias da campanha',
    'vilarejo',
    'maq ofic brux',
    { pesq: 'Inspecionar', tec: 'Tecnologia e Ofício' },
  ),
  P(
    'Anos 20',
    'Jazz, lei seca e carro a manivela. Sem computador',
    'arquivo',
    'anim ofic brux tec',
    {},
    [{ n: 'Dirigir', a: 'f', x: 'Carro, moto e fuga na estrada.' }],
  ),
  P('Velho Oeste', 'Poeira, cavalo e duelo ao meio-dia', 'neve', 'maq tec brux', {
    anim: 'Cavalgar e domar',
  }),
];
export const pacotes = (): Cj[] => {
  const m = conjs();
  return [...PRONTOS.filter((q) => !m.some((z) => z.n === q.n)), ...m];
};
