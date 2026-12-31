/* Vocações e ocupações que a pessoa cria. */
import { loja } from './loja';
import { useSyncExternalStore } from 'react';
import { DOS, KRA, type Vp } from './dados-dossie';
import { CASA, PAR } from './dados-casa';
import { HIG } from './dados-higan';
import { VIG } from './dados-vigilia';
import { JEITO, OJ, VJ, simb } from './simbolos';
import { OCK, PER, VOC, type Ak, type Dd, type Hb, type Nat } from './base';
/** Habilidade de vocação. No texto, {pd}, {dado} e {n} viram o número do patamar. */
export interface Hv {
  n: string;
  t: string;
  x: string;
  pd: number[];
  d: number[];
  q: number[];
  ps: string[];
  /** barra de espaços */ bar?: number;
  /** o que ela ganha quando é aprimorada */ ap?: string;
}
export interface Mv {
  n: string;
  r: string;
  h: Hv[];
  it: string;
  /** perícias recomendadas, e a área de Aptidão */ per?: string[];
  apt?: string;
  /** PV e PD a mais em cada patamar */ pv?: number[];
  pd?: number[];
  /** símbolo, cor e jeito de jogar */ ic?: string;
  cor?: string;
  je?: string;
}
export type Mo = (typeof OCK)[number] & { it?: string; ic?: string; cor?: string };
export interface Meu {
  v: Mv[];
  o: Mo[];
}
export const HV0: Hv = {
  n: '',
  t: '',
  x: '',
  pd: [2, 3, 4, 5],
  d: [4, 6, 8, 10],
  q: [1, 2, 3, 4],
  ps: [],
};
const K = 'op2:vocs',
  tx = (v: unknown, m: number) => (typeof v === 'string' ? v.slice(0, m) : ''),
  ob = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>,
  ar = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []) as unknown[],
  n4 = (v: unknown, d: number[], ok: (n: number) => boolean) => {
    const l = ar(v, 4).map(Number);
    return l.length === 4 && l.every(ok) ? l : d;
  },
  dd = (v: unknown): Dd => ([4, 6, 8, 10, 12].includes(Number(v)) ? (Number(v) as Dd) : 6);
const vis = (o: Record<string, unknown>) => ({
  ...(simb(o.ic as string) ? { ic: o.ic as string } : {}),
  ...(/^#[0-9a-f]{6}$/i.test(String(o.cor)) ? { cor: o.cor as string } : {}),
});
const lerV = (q: unknown): Mv | null => {
  const o = ob(q),
    n = tx(o.n, 40).trim();
  const n0 = (v: unknown) => {
      const l = n4(v, [0, 0, 0, 0], (x) => x >= 0 && x <= 99);
      return l.some(Boolean) ? l : undefined;
    },
    per = ar(o.per, 24)
      .map((p) => tx(p, 12))
      .filter((p) => PER.some((k) => k[0] === p)),
    pv = n0(o.pv),
    pd = n0(o.pd);
  return n
    ? {
        n,
        r: tx(o.r, 160),
        it: tx(o.it, 400),
        ...(per.length ? { per } : {}),
        ...(o.apt ? { apt: tx(o.apt, 30) } : {}),
        ...(pv ? { pv } : {}),
        ...(pd ? { pd } : {}),
        ...vis(o),
        ...(JEITO[o.je as string] ? { je: o.je as string } : {}),
        h: ar(o.h, 4).map((w) => {
          const z = ob(w);
          return {
            n: tx(z.n, 60),
            t: tx(z.t, 24),
            x: tx(z.x, 1200),
            pd: n4(z.pd, HV0.pd, (x) => x >= 0 && x <= 40),
            d: n4(z.d, HV0.d, (x) => [0, 4, 6, 8, 10, 12].includes(x)),
            q: n4(z.q, HV0.q, (x) => x >= 0 && x <= 99),
            ...(z.ap ? { ap: tx(z.ap, 800) } : {}),
            ps: ar(z.ps, 24)
              .map((p) => tx(p, 12))
              .filter((p) => PER.some((k) => k[0] === p)),
          };
        }),
      }
    : null;
};
const lerO = (q: unknown): Mo | null => {
  const o = ob(q),
    n = tx(o.n, 40).trim(),
    at = ar(o.at, 3).map(dd) as [Dd, Dd, Dd];
  if (!n || at.length < 3) return null;
  const nat = (['f', 'e', 'q'].includes(o.nat as string) ? o.nat : 'q') as Nat,
    [pv, pd] = vidaO(at, nat);
  return {
    n,
    r: tx(o.r, 160),
    at,
    per: ar(o.per, 24)
      .map((p) => tx(p, 12))
      .filter((p) => PER.some((k) => k[0] === p)),
    apt: ar(o.apt, 10)
      .map((p) => tx(p, 30))
      .filter(Boolean),
    nat,
    pv,
    pd,
    it: tx(o.it, 400),
    ...vis(o),
  };
};
/** A conta do livro: o ganho da natureza mais o dado. */
export const vidaO = (at: Dd[], nat: Nat): [number, number] => {
  const [a, b] = nat === 'f' ? [4, 2] : nat === 'e' ? [2, 4] : [3, 3];
  return [at[0] + a, at[2] + b];
};
const ler = (o: unknown): Meu => {
  const q = ob(o);
  return {
    v: ar(q.v, 60)
      .map(lerV)
      .filter((z): z is Mv => !!z),
    o: ar(q.o, 60)
      .map(lerO)
      .filter((z): z is Mo => !!z),
  };
};
let m: Meu = (() => {
  try {
    return ler(JSON.parse(loja.getItem(K) ?? '{}'));
  } catch {
    return { v: [], o: [] };
  }
})();
const ouve = new Set<() => void>();
export const meuvo = () => m;
export const gravaVo = (n: Meu) => {
  m = ler(n);
  let ok = true;
  try {
    loja.setItem(K, JSON.stringify(m));
  } catch {
    ok = false;
  }
  ouve.forEach((f) => f());
  return ok;
};
/** Junta as de um arquivo. Nome igual fica com a que veio. */
export const juntaVo = (x: unknown) => {
  const n = ler(x);
  gravaVo({
    v: [...m.v.filter((q) => !n.v.some((z) => z.n === q.n)), ...n.v],
    o: [...m.o.filter((q) => !n.o.some((z) => z.n === q.n)), ...n.o],
  });
  return n.v.length + n.o.length;
};
export const useVo = () =>
  useSyncExternalStore((f) => {
    ouve.add(f);
    return () => {
      ouve.delete(f);
    };
  }, meuvo);
/** A habilidade pronta para a ficha, no patamar p. */
export const fazH = (v: string, h: Hv, p: number): Hb => {
  const pd = /\{pd\}/i.test(h.x) ? h.pd[p] : 0,
    d = /\{dado\}/i.test(h.x) ? h.d[p] : 0;
  return {
    k: `m_${v}_${h.n}`,
    n: h.n || v,
    x: h.x
      .replace(/\{pd\}/gi, String(h.pd[p]))
      .replace(/\{dado\}/gi, `[${h.d[p]}]`)
      .replace(/\{n\}/gi, String(h.q[p])),
    de: `Vocação: ${v}`,
    g: 'Vocações',
    ...(h.ap ? { ap: h.ap } : {}),
    ...(h.bar ? { bar: h.bar } : {}),
    vz: true,
    ...(h.t ? { t: h.t } : {}),
    ...(pd || d
      ? {
          uso: {
            ...(pd ? { pd } : {}),
            ...(d ? { d: d as Dd } : {}),
            ...(h.ps.length ? { ps: h.ps } : {}),
          },
        }
      : {}),
  };
};
export const ocks = (): Mo[] => [...OCK, ...m.o];
/** Habilidades que uma vocação dá, do livro ou criada. */
export const habsV = (n: string, p: number, liv = false): Hb[] => {
  const a =
      m.v.find((q) => q.n === n) ??
      VIG.find((q) => q.n === n) ??
      DOS.find((q) => q.n === n) ??
      CASA.find((q) => q.n === n) ??
      HIG.find((q) => q.n === n),
    par =
      !liv && PAR[n] && !(a && a.h.length > 1) && !m.v.some((q) => q.n === n)
        ? [{ ...fazH(n, PAR[n], p), de: `Vocação: ${n}, criada para esta ficha` }]
        : [];
  if (a) return [...a.h.filter((h) => h.n || h.x).map((h) => fazH(a.n, h, p)), ...par];
  const v = VOC.find((q) => q[0] === n);
  return v ? [{ ...v[2](p), vz: true }, ...par] : [];
};
/** Todas as vocações, com a fonte de cada uma. */
export const vocsT = (): Vp[] => [
  ...m.v.map((q): Vp => ({ ...q, fo: 'm' })),
  ...KRA,
  ...VIG,
  ...DOS.filter((q) => !VIG.some((z) => z.n === q.n)),
  ...CASA,
  ...HIG,
];
export const vocD = (n: string) => vocsT().find((q) => q.n === n);
/** PV e PD que a vocação soma. */
export const bonV = (n: string, p: number): [number, number] => {
  const v = vocD(n);
  return [v?.pv?.[p] ?? 0, v?.pd?.[p] ?? 0];
};
/** Símbolo, cor, jeito e efeito curto. Os da pessoa mandam. */
export interface Cara {
  ic: string;
  cor: string;
  je: string;
  ef: string;
}
export const caraV = (n: string): Cara => {
  const q = m.v.find((z) => z.n === n),
    b = VJ[n] ?? VJ[n.replace(/ do meu jeito( \d+)?$/, '')],
    je = q?.je ?? b?.[0] ?? 'ver';
  return {
    je,
    ic: q?.ic ?? b?.[1] ?? 'estrela',
    cor: q?.cor ?? JEITO[je][1],
    ef: q ? q.r : (b?.[2] ?? ''),
  };
};
export const caraO = (n: string): Cara => {
  const q = m.o.find((z) => z.n === n),
    b = OJ[n] ?? OJ[n.replace(/ do meu jeito( \d+)?$/, '')],
    je = b?.[0] ?? 'ver';
  return { je, ic: q?.ic ?? b?.[1] ?? 'maleta', cor: q?.cor ?? JEITO[je][1], ef: '' };
};
export const nomesV = () =>
  new Set([
    ...VOC.map((q) => q[0]),
    ...Object.values(PAR).map((h) => h.n),
    ...m.v.flatMap((q) => q.h.map((h) => h.n || q.n)),
  ]);
/** Quantas perícias uma ocupação costuma ter, contando cada campo de Aptidão. */
export const quantasP = (mente: number) => (mente >= 12 ? 9 : mente >= 10 ? 8 : mente >= 8 ? 7 : 6);
export type { Ak };
