/* Simula a luta muitas vezes, com as regras dos playtests: DT 7, uma ação por rodada, dano no fim da fase. */
import type { Dd } from './base';
import { armas } from './Ataque';
import { par } from './teste';
import type { C, F, S } from './tipos';
export interface Lut {
  n: string;
  pv: number;
  pd: number;
  rd: number;
  pa: number;
  at: Gol[];
  /** aparelhos que protegem ele */ anc: number;
  /** rodada em que ficou exposto */ g: number;
}
export interface Gol {
  d: Dd[];
  b: number;
  rb: boolean;
  /** dano fixo em dados, sem teste */ fx: Dd[];
  pd: number;
  ar: boolean;
  /** de quantas em quantas rodadas */ cd: number;
  lg: boolean;
  /** dado que gasta PD para somar */ ex?: [Dd, number];
  ig: boolean;
}
const R = (d: number) => 1 + Math.floor(Math.random() * d),
  num = (x: string) => {
    const m = x.match(/\*(\d+) PD/);
    return m ? Number(m[1]) : 0;
  },
  area = (x: string) => /todos|quem est[áa] perto|quem estiver n/i.test(x),
  rec = (x: string) =>
    /uma vez por cena|uma vez por luta/i.test(x)
      ? 99
      : /a cada tr[êe]s rodadas|rodadas \*?3, 6/i.test(x)
        ? 3
        : /a cada (duas|\[\d\]) rodadas/i.test(x)
          ? 2
          : 1,
  dados = (x: string): Dd[] => {
    const m = x.match(/(?:perde[m]?|sofre[m]?)\s+(?:mais )?((?:\[\d+\])+)\s*(?:de |PV)/i);
    return m ? [...m[1].matchAll(/\d+/g)].map((q) => Number(q[0]) as Dd) : [];
  };
/** Um agente de mentira, para quem não tem as fichas à mão. Médias das fichas dos playtests. */
export const agN = (nv: number): Lut => ({
  n: `Agente de nível ${nv}`,
  pv: 8 + 3 * nv,
  pd: 8 + 3 * nv,
  rd: 0,
  pa: 0,
  anc: 0,
  g: 0,
  at: [
    {
      d: nv >= 9 ? [12, 10] : nv >= 6 ? [10, 8] : nv >= 3 ? [8, 8] : [8, 6],
      b: nv >= 9 ? 4 : nv >= 3 ? 3 : 2,
      rb: false,
      fx: [],
      pd: 0,
      ar: false,
      cd: 1,
      lg: false,
      ex: [nv >= 6 ? 8 : nv >= 3 ? 6 : 4, nv >= 6 ? 4 : nv >= 3 ? 3 : 2],
      ig: false,
    },
  ],
});
const med = (g: Gol) =>
  g.fx.length
    ? g.fx.reduce((s, d) => s + (d + 1) / 2, 0) * (g.ar ? 1.8 : 1)
    : ((g.d[0] + g.d[1]) / (g.rb ? 4 : 2.6) + g.b) * (g.ar ? 1.8 : 1);
export function luta(f: F): Lut {
  const l = armas(f),
    c = f.t === 'c' ? (f as C) : null;
  let at: Gol[];
  if (c)
    at = c.ac.flatMap((q): Gol[] => {
      const w = l.find((z) => z.k === q.id),
        fx = dados(q.x),
        com = {
          pd: num(q.x),
          ar: area(q.x),
          cd: rec(q.x),
          lg: q.f === 'd' || w?.p === 'pont',
          ig: /ignora[^.]*armadura|ignora[^.]*redu/i.test(q.x),
        };
      return w && /R[AB]\s*\+/.test(q.x)
        ? [{ d: par(f, w.p), b: w.b, rb: w.rb, fx: [], ...com }]
        : fx.length
          ? [{ d: q.t ? par(f, q.t) : [8, 8], b: 0, rb: false, fx, ...com }]
          : [];
    });
  else {
    const s = f as S,
      z = l.filter((q) => q.k !== 'mao');
    at = (z.length ? z : [{ p: 'luta', b: 2, rb: false }]).map((q) => {
      const h = s.hab.find(
        (y) => y.uso?.d && y.uso.pd && !y.uso.re && !y.uso.mud && y.uso.ps?.includes(q.p),
      );
      return {
        d: par(f, q.p),
        b: q.b,
        rb: q.rb,
        fx: [],
        pd: 0,
        ar: false,
        cd: 1,
        lg: q.p === 'pont',
        ig: false,
        ...(h ? { ex: [h.uso!.d!, h.uso!.pd!] as [Dd, number] } : {}),
      };
    });
  }
  if (!at.length)
    at = [
      { d: par(f, 'luta'), b: 0, rb: true, fx: [], pd: 0, ar: false, cd: 1, lg: false, ig: false },
    ];
  const anc = c?.hab.find((h) => /^([ÂâAa]ncoras?|Reflexos)$/.test(h.n))?.bar?.m ?? 0;
  return {
    n: f.nome || 'Sem nome',
    pv: c?.fas.length ? c.fas.reduce((s, q) => s + q.pv, 0) : f.pvM,
    pd: f.pdM,
    rd: c?.rd ?? 0,
    pa: f.pa,
    at: at.sort((a, b) => med(b) - med(a)),
    anc,
    g: 0,
  };
}
interface Viv extends Lut {
  h: number;
  k: Map<Gol, number>;
}
const nasce = (l: Lut[], m = 1): Viv[] =>
  l.map((q) => ({ ...q, h: Math.max(1, Math.round(q.pv * m)), k: new Map() }));
const rola = (ds: Dd[]) => {
  const v = ds.map(R).sort((a, b) => b - a),
    cr = v.some((x, i) => x >= 6 && v[i + 1] === x),
    t = v[0] + (v[1] ?? 0) + (v[2] ?? 0);
  return {
    ok: cr || (t >= 7 && !v.every((x) => x === 1)),
    a: v[0] + (cr ? (v[1] ?? 0) : 0),
    b: v[v.length - 1],
  };
};
export interface Res {
  /** de 0 a 1 */ v: number;
  /** quantos caem, em média */ q: number;
  /** luta sem ninguém cair */ z: number;
  r: number;
}
/** Joga a luta n vezes. mc mexe no PV das criaturas. */
export function joga(A: Lut[], B: Lut[], n = 400, mc = 1): Res {
  let v = 0,
    q = 0,
    z = 0,
    r = 0;
  for (let i = 0; i < n; i++) {
    const a = nasce(A),
      b = nasce(B, mc);
    let rod = 0;
    while (rod < 25 && a.some((x) => x.h > 0) && b.some((x) => x.h > 0)) {
      rod++;
      const vai = (eu: Viv[], ini: Viv[], cri: boolean) =>
          eu
            .filter((x) => x.h > 0)
            .map((x) => ({
              x,
              ini,
              cri,
              g: x.at.find((g) => x.pd >= g.pd && (x.k.get(g) ?? 0) < rod) ?? x.at[x.at.length - 1],
            })),
        acts = [...vai(a, b, false), ...vai(b, a, true)];
      for (const fase of [true, false]) {
        const dn: [Viv, number, boolean][] = [];
        for (const { x, ini, cri, g } of acts) {
          if (g.lg !== fase || x.h <= 0 || (!cri && Math.random() < 0.25)) continue;
          const vs = ini.filter((y) => y.h > 0);
          if (!vs.length) continue;
          x.pd -= Math.min(x.pd, g.pd);
          x.k.set(g, rod + g.cd - 1);
          const ex = g.ex && x.pd >= g.ex[1] ? g.ex[0] : 0;
          if (ex) x.pd -= g.ex![1];
          const al = cri
              ? vs[Math.floor(Math.random() * vs.length)]
              : vs.reduce((p, c) => (c.h < p.h ? c : p)),
            to = g.ar ? vs.filter((_, j) => j < 3) : [al],
            t = rola(ex ? [...g.d, ex] : g.d);
          if (!g.fx.length && !t.ok) continue;
          for (const y of to) {
            if (y.anc > 0 && y.g !== rod) {
              y.anc--;
              y.g = rod;
              continue;
            }
            dn.push([
              y,
              g.fx.length
                ? g.fx.reduce((s, d) => s + R(d), 0) * (Math.random() < 0.45 ? 0.5 : 1)
                : (g.rb ? t.b : t.a) + g.b,
              g.ig,
            ]);
          }
        }
        for (const [y, d, ig] of dn) {
          let k = d - (ig ? 0 : y.rd);
          if (!ig && y.pa > 0 && k > 5) {
            y.pa--;
            k -= 10;
          }
          y.h -= Math.max(0, Math.round(k));
        }
      }
    }
    const c = a.filter((x) => x.h <= 0).length;
    if (b.every((x) => x.h <= 0) && c < a.length) v++;
    q += c;
    if (!c) z++;
    r += rod;
  }
  return { v: v / n, q: q / n, z: z / n, r: r / n };
}
export const FAI: [string, string, string][] = [
  ['Fácil', '#3fa35a', 'Gasta um pouco de PV e PD, e ninguém deve cair.'],
  ['Justo', '#e0b021', 'O grupo ganha, mas sente. Alguém pode cair.'],
  ['Difícil', '#e0702f', 'Alguém cai quase sempre. Precisa de plano, terreno ou ponto fraco.'],
  ['Mortal', '#c62828', 'Batendo de frente, o grupo perde. Só com fuga, plano ou ponto fraco.'],
];
export const faixaR = (r: Res, n: number): number =>
  r.v >= 0.97 && r.q < 0.35 ? 0 : r.v >= 0.88 && r.q <= n * 0.32 ? 1 : r.v >= 0.55 ? 2 : 3;
/** Quanto PV a criatura teria para a luta ficar justa. Nulo se nem assim. */
export function ajusta(A: Lut[], B: Lut[]): number | null {
  let me: number | null = null,
    di = 9;
  for (const m of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5]) {
    const r = joga(A, B, 160, m);
    if (faixaR(r, A.length) === 1) {
      const d = Math.abs(m - 1);
      if (d < di) {
        di = d;
        me = m;
      }
    }
  }
  return me;
}
/** Quantas iguais a essa deixam a luta justa. Zero se nem seis bastam. */
export const quantas = (A: Lut[], b: Lut): number => {
  for (let n = 1; n <= 8; n++) if (faixaR(joga(A, Array(n).fill(b), 160), A.length) >= 1) return n;
  return 0;
};
