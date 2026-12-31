/* O traço da ficha: dados, etiquetas rasgadas, molduras, ramos e texto com quebra de linha. */
import type { Dd } from './base';
export const fixo = { ft: '', some: false, rd: false, bri: 100, tom: '', tam: 1 },
  fx = (t: string) => (fixo.some ? '' : t);
/** Onde entra a imagem de fundo da pessoa, dentro da primeira camada. */
export const MF = '<!--f-->';
export const rnd = (s: number) => () => {
  s = (s * 16807 + 11) % 2147483647;
  return s / 2147483647;
};
const f1 = (n: number) => n.toFixed(1),
  P = (l: number[][], fecha = true) =>
    l.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('') + (fecha ? 'Z' : '');
export const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* ---------- medir ---------- */
/** Letras de texto corrido que a pessoa pode trocar. */
const CORPO = ['Belleza', 'Alegreya Sans', 'Barlow', 'VT323', 'IM Fell English', 'Special Elite'],
  fam = (f: string) => (fixo.ft && CORPO.includes(f) ? fixo.ft : f);
let cx: CanvasRenderingContext2D | null = null;
const mem = new Map<string, number>();
export const limpaMedidas = () => mem.clear();
export function mede(t: string, fam0: string, fs: number, w = 400, ls = 0): number {
  const fa = fam(fam0),
    k = `${fa}|${w}|${t}`;
  let v = mem.get(k);
  if (v == null) {
    if (typeof document === 'undefined') v = t.length * 50;
    else {
      cx ??= document.createElement('canvas').getContext('2d')!;
      cx.font = `${w} 100px '${fa}'`;
      v = cx.measureText(t).width;
    }
    mem.set(k, v);
  }
  return (v * fs) / 100 + ls * fs * t.length;
}
export const cabe = (t: string, fam: string, fs: number, max: number, w = 400, ls = 0) =>
  Math.min(fs, (fs * max) / Math.max(1, mede(t, fam, fs, w, ls)));
export interface T {
  a?: 'start' | 'middle' | 'end';
  w?: number;
  ls?: number;
  r?: number;
  st?: number;
  o?: number;
  sx?: number;
}
/** Uma linha de texto. st engrossa a letra, sx estica na largura. */
export const txt = (
  t: string,
  x: number,
  y: number,
  fam0: string,
  fs: number,
  c: string,
  o: T = {},
) =>
  `<text${/Aleg|Phil|Barlow/.test(fam(fam0)) ? ' style="font-variant-numeric:lining-nums"' : ''} transform="translate(${f1(x)} ${f1(y)})${o.r ? ` rotate(${o.r})` : ''}${o.sx ? ` scale(${o.sx} 1)` : ''}" font-family="${fam(fam0)}" font-size="${f1(fs)}"${o.w && o.w !== 400 ? ` font-weight="${o.w}"` : ''} fill="${c}"${o.a && o.a !== 'start' ? ` text-anchor="${o.a}"` : ''}${o.ls ? ` letter-spacing="${f1(o.ls * fs)}"` : ''}${o.st ? ` stroke="${c}" stroke-width="${o.st}" stroke-linejoin="round"` : ''}${o.o ? ` opacity="${o.o}"` : ''}>${esc(t)}</text>`;
/* ---------- dados ---------- */
export const FORMA: Record<Dd, string> = {
  4: 'M0 -47L52 44Q53 47 49 47H-49Q-53 47 -52 44Z',
  6: 'M-43 -43H43V43H-43Z',
  8: 'M0 -56L56 0L0 56L-56 0Z',
  10: 'M0 -54L58 -17V17L0 54L-58 17V-17Z',
  12: 'M-22 -53H22L53 -22V22L22 53H-22L-53 22V-22Z',
  20: 'M0 -58L50 -29V29L0 58L-50 29V-29Z',
};
export const dado = (d: Dd, x: number, y: number, s: number, c: string, n: string, r = 0) =>
  `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(s / 100).toFixed(3)})${r ? ` rotate(${r})` : ''}"><path d="${FORMA[d]}" fill="${c}"/><text y="${d === 4 ? 35 : d > 9 ? 17 : 20}" text-anchor="middle" font-family="Krona One" font-size="${d === 4 ? 47 : d > 9 ? 47 : 56}" fill="${n}">${d}</text></g>`;
/* ---------- etiquetas rasgadas ---------- */
const ET: number[][][] = [
  [
    [0, 0.2],
    [0.31, 0.27],
    [0.42, 0.12],
    [0.985, 0],
    [1, 0.55],
    [0.985, 1],
    [0.045, 1],
  ],
  [
    [0, 0.16],
    [0.36, 0.2],
    [0.76, -0.06],
    [0.75, 0.01],
    [1, 0],
    [0.955, 0.78],
    [0.948, 1],
    [0, 1],
  ],
  [
    [0.03, 0.18],
    [0.46, 0.13],
    [0.45, 0],
    [1, 0.05],
    [0.935, 1],
    [0, 0.98],
    [0.015, 0.75],
    [0.03, 0.62],
    [0, 0.5],
  ],
  [
    [0, 0.15],
    [0.38, 0.06],
    [0.4, 0.12],
    [0.62, 0.09],
    [1, -0.08],
    [0.93, 0.62],
    [0.97, 0.66],
    [0.955, 1],
    [0, 1],
  ],
  [
    [0.05, 0.06],
    [0.5, 0.1],
    [0.52, 0],
    [1, 0.02],
    [0.92, 0.98],
    [0.42, 1],
    [0.4, 0.95],
    [0, 0.97],
    [0.03, 0.6],
    [0.06, 0.55],
  ],
  [
    [0, 0.04],
    [0.22, 0.07],
    [0.24, 0],
    [0.86, 0.03],
    [1, 0.08],
    [0.96, 0.6],
    [1, 0.64],
    [0.97, 0.95],
    [0.6, 1],
    [0.2, 0.95],
    [0.02, 0.97],
    [0.05, 0.5],
  ],
];
export const rasgo = (x: number, y: number, w: number, h: number, v: number, c: string) =>
  `<path d="${P(ET[v % ET.length].map(([a, b]) => [x + a * w, y + b * h]))}" fill="${c}"/>`;
export const etqPts = (v: number) =>
  ET[v % ET.length].map(([a, b]) => `${(a * 100).toFixed(1)}% ${(b * 100).toFixed(1)}%`).join(',');
/** Caixa de papel, com pequenas falhas na borda. */
export function papel(
  x: number,
  y: number,
  w: number,
  h: number,
  s: number,
  fill: string,
  st: string,
  sw = 1,
) {
  const r = rnd(s * 97 + 5),
    l: number[][] = [],
    n = Math.max(3, Math.round(w / 55)),
    j = () => (r() - 0.5) * 1.3,
    k = w < 70 ? 0.35 : 0.7;
  for (let i = 0; i <= n; i++) {
    const a = x + (w * i) / n;
    l.push([a, y + j()]);
    if (i < n && r() > 0.72) {
      const b = a + (w / n) * 0.5;
      l.push([b - 5, y + j()], [b - 1, y + 2.6 * k], [b + 3, y + k], [b + 6, y + j()]);
    }
  }
  l.push([x + w - 1.5, y + h * 0.42], [x + w - 3.5 * k, y + h * 0.5], [x + w + 0.5, y + h * 0.6]);
  for (let i = n; i >= 0; i--) {
    const a = x + (w * i) / n;
    l.push([a, y + h + j()]);
    if (i && r() > 0.76) {
      const b = a - (w / n) * 0.5;
      l.push([b + 5, y + h + j()], [b + 1, y + h - 2.4 * k], [b - 4, y + h + j()]);
    }
  }
  l.push([x + 1, y + h * 0.66], [x + 3.4 * k, y + h * 0.55], [x - 0.5, y + h * 0.46]);
  return `<path d="${P(l)}" fill="${fill}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}
/** Risco de nanquim: grosso no meio ou num lado, com falhas. */
export function risco(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  a: number,
  b: number,
  s: number,
  c: string,
  falha = 0.12,
) {
  const r = rnd(s * 131 + 7),
    L = Math.hypot(x1 - x0, y1 - y0),
    n = Math.max(3, Math.round(L / 34)),
    nx = -(y1 - y0) / L,
    ny = (x1 - x0) / L;
  let o = '';
  let seg: { p: number[]; w: number }[] = [];
  const fim = () => {
    if (seg.length > 1)
      o += P([
        ...seg.map((q) => [q.p[0] + nx * q.w, q.p[1] + ny * q.w]),
        ...seg
          .slice()
          .reverse()
          .map((q) => [q.p[0] - nx * q.w, q.p[1] - ny * q.w]),
      ]);
    seg = [];
  };
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      d = (r() - 0.5) * 1.5;
    seg.push({
      p: [x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d],
      w: ((a + (b - a) * t) * (0.75 + r() * 0.5)) / 2,
    });
    if (i && i < n && r() < falha) {
      fim();
      seg.push({
        p: [
          x0 + (x1 - x0) * t + nx * d + ((x1 - x0) / L) * 2.4,
          y0 + (y1 - y0) * t + ny * d + ((y1 - y0) / L) * 2.4,
        ],
        w: ((a + (b - a) * t) * 0.8) / 2,
      });
    }
  }
  fim();
  return `<path d="${o}" fill="${c}"/>`;
}
/** Ramo: curva de Bézier com a ponta fina, e bolinha no fim se pedir. */
export function ramo(p: number[], a: number, b: number, bola = 0, m = 0) {
  const n = 22,
    e: number[][] = [],
    d: number[][] = [];
  let ux = 0,
    uy = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      q = 1 - t,
      x = q * q * q * p[0] + 3 * q * q * t * p[2] + 3 * q * t * t * p[4] + t * t * t * p[6],
      y = q * q * q * p[1] + 3 * q * q * t * p[3] + 3 * q * t * t * p[5] + t * t * t * p[7],
      dx = 3 * q * q * (p[2] - p[0]) + 6 * q * t * (p[4] - p[2]) + 3 * t * t * (p[6] - p[4]),
      dy = 3 * q * q * (p[3] - p[1]) + 6 * q * t * (p[5] - p[3]) + 3 * t * t * (p[7] - p[5]),
      l = Math.hypot(dx, dy) || 1,
      w = (a + (b - a) * t + m * Math.sin(Math.PI * t)) / 2;
    ux = x;
    uy = y;
    e.push([x - (dy / l) * w, y + (dx / l) * w]);
    d.unshift([x + (dy / l) * w, y - (dx / l) * w]);
  }
  return (
    P([...e, ...d]) +
    (bola
      ? `M${f1(ux - bola)} ${f1(uy)}a${bola} ${bola} 0 1 0 ${2 * bola} 0a${bola} ${bola} 0 1 0 ${-2 * bola} 0Z`
      : '')
  );
}
/** Caracol: começa em (x, y), gira e fecha numa bolinha. */
export function caracol(
  x: number,
  y: number,
  R: number,
  ini: number,
  voltas: number,
  w: number,
  sen = 1,
) {
  const n = Math.round(34 * voltas),
    a: number[][] = [],
    b: number[][] = [];
  const c0x = x - Math.cos(ini) * R,
    c0y = y - Math.sin(ini) * R;
  let ux = 0,
    uy = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      g = ini + sen * t * voltas * 6.2832,
      r = R * (1 - t * 0.72),
      h = (w * (0.45 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.15)))) / 2;
    ux = c0x + Math.cos(g) * r;
    uy = c0y + Math.sin(g) * r;
    a.push([c0x + Math.cos(g) * (r + h), c0y + Math.sin(g) * (r + h)]);
    b.unshift([c0x + Math.cos(g) * (r - h), c0y + Math.sin(g) * (r - h)]);
  }
  const q = w * 0.85;
  return (
    P([...a, ...b]) +
    `M${f1(ux - q)} ${f1(uy)}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0Z`
  );
}
export const astro = (x: number, y: number, r: number, n = 4, k = 0.16) =>
  P(
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * 6.2832 - 1.5708,
        q = i % 2 ? r * k * (n === 4 ? 1.35 : 1) : n === 8 && i % 4 ? r * 0.55 : r;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    }),
  );
export const folha = (x: number, y: number, s: number, g: number) =>
  `<path transform="translate(${x} ${y}) rotate(${g}) scale(${s})" d="M0 0Q-3 -3 -9 -5Q-6 -9 -11 -13Q-5 -14 -8 -21Q-2 -20 0 -31Q3 -20 8 -21Q5 -14 11 -13Q6 -9 9 -5Q3 -3 0 0L.8 6H-.8Z"/>`;
/* símbolos no meio do texto, em caixa de 100 */
export const SIMB: Record<string, string> = {
  i: 'M12 8L52 0L64 26L90 14L74 44L98 40L58 98L4 72L34 66L24 48L2 52L26 38Z M52 22L38 46L52 48L42 72L66 42L52 40Z',
  p: 'M50 0Q55 43 100 50Q55 57 50 100Q45 57 0 50Q45 43 50 0Z',
};
export const simb = (k: string, x: number, y: number, s: number, c: string) =>
  `<path transform="translate(${f1(x)} ${f1(y)}) scale(${(s / 100).toFixed(3)})" fill-rule="evenodd" d="${SIMB[k] ?? SIMB.p}" fill="${c}"/>`;
/* ---------- texto rico ---------- */
export interface Tr {
  fam: string;
  famB: string;
  wB: number;
  stB: number;
  fs: number;
  lh: number;
  c: string;
  cB: string;
  nB: string;
  up?: boolean;
  ind?: (l: number) => number;
  pri?: number;
  max: number;
  cD?: string;
}
type Pc = { t: string; b: boolean; w: number; d?: Dd; s?: string };
/** Devolve o desenho e a altura ocupada. (x, y) é a base da primeira linha. */
export function rico(
  src: string,
  x: number,
  y: number,
  o0: Tr,
): { svg: string; h: number; n: number } {
  const o = fixo.tam === 1 ? o0 : { ...o0, fs: o0.fs * fixo.tam, lh: o0.lh * fixo.tam };
  let svg = '',
    ln = 0,
    yy = y;
  const sp = mede('n n', o.fam, o.fs) - mede('nn', o.fam, o.fs);
  src.split('\n').forEach((par, pi) => {
    const top = /^\s*-\s+/.test(par),
      z = par.replace(/^\s*-\s+/, '');
    if (!z.trim()) {
      if (pi) yy += o.lh * 0.5;
      return;
    }
    if (pi) yy += o.lh * 0.24;
    const wd: Pc[][] = [];
    let b = false;
    for (const w of z.split(/\s+/)) {
      const pc: Pc[] = [];
      for (const q of w.split(/(\*|\[\d+\]|\{\w\})/)) {
        if (!q) continue;
        if (q === '*') {
          b = !b;
          continue;
        }
        const m = q.match(/^\[(\d+)\]$/),
          g = q.match(/^\{(\w)\}$/);
        if (m && FORMA[Number(m[1]) as Dd])
          pc.push({ t: '', b, d: Number(m[1]) as Dd, w: o.fs * 1.12 });
        else if (g) pc.push({ t: '', b, s: g[1], w: o.fs * 1.1 });
        else {
          const t = b && o.up ? q.toUpperCase() : q,
            m2 = /^\+/.test(q) && pc.length === 0 ? true : b;
          pc.push({
            t,
            b: m2,
            w: mede(t, m2 ? o.famB : o.fam, m2 && o.up ? o.fs * 0.93 : o.fs, m2 ? o.wB : 400),
          });
        }
      }
      if (pc.length) wd.push(pc);
    }
    let lin: Pc[][] = [],
      larg = 0;
    const topo = top ? o.fs * 1.25 : 0;
    const solta = () => {
      if (!lin.length) return;
      let px = x + topo + (o.ind?.(ln) ?? 0) + (ln === 0 ? (o.pri ?? 0) : 0);
      if (top && larg >= 0 && !solto) {
        svg += `<path d="${astro(px - o.fs * 0.82, yy - o.fs * 0.32, o.fs * 0.27, 4, 0.5)}" fill="${o.c}"/>`;
        solto = true;
      }
      for (const w of lin) {
        for (const q of w) {
          if (q.d)
            svg += dado(q.d, px + q.w / 2, yy - o.fs * 0.34, o.fs * 1.02, o.cD ?? o.cB, o.nB);
          else if (q.s) svg += simb(q.s, px + 1, yy - o.fs * 0.84, o.fs * 0.98, o.cB);
          else
            svg += txt(
              q.t,
              px,
              yy,
              q.b ? o.famB : o.fam,
              q.b && o.up ? o.fs * 0.93 : o.fs,
              q.b ? o.cB : o.c,
              q.b ? { w: o.wB, st: o.stB } : {},
            );
          px += q.w;
        }
        px += sp;
      }
      yy += o.lh;
      ln++;
      lin = [];
      larg = 0;
    };
    let solto = false;
    for (const w of wd) {
      const q = w.reduce((t, k) => t + k.w, 0),
        m = o.max - topo - (o.ind?.(ln) ?? 0) - (ln === 0 ? (o.pri ?? 0) : 0);
      if (lin.length && larg + q > m) solta();
      lin.push(w);
      larg += q + sp;
    }
    solta();
  });
  return { svg, h: yy - y, n: ln };
}

/** Quadradinho de PV e PD, na forma que a pessoa escolheu. */
export const pip = (
  k: string,
  x: number,
  y: number,
  s: number,
  on: boolean,
  c: string,
  sw = 1.3,
) => {
  const h = s / 2,
    d =
      k === 'g'
        ? `M${f1(x)} ${f1(y - s * 0.62)}C${f1(x + h * 0.5)} ${f1(y - h * 0.4)} ${f1(x + h)} ${f1(y)} ${f1(x + h * 0.82)} ${f1(y + h * 0.4)}C${f1(x + h * 0.6)} ${f1(y + h * 1.1)} ${f1(x - h * 0.6)} ${f1(y + h * 1.1)} ${f1(x - h * 0.82)} ${f1(y + h * 0.4)}C${f1(x - h)} ${f1(y)} ${f1(x - h * 0.5)} ${f1(y - h * 0.4)} ${f1(x)} ${f1(y - s * 0.62)}z`
        : k === 'e'
          ? astro(x, y, s * 0.66, 4, 0.24)
          : k === 't'
            ? `M${f1(x)} ${f1(y - h)}l${f1(h * 1.1)} ${f1(s)}h${f1(-h * 2.2)}z`
            : k === 'm'
              ? `M${f1(x - h * 0.5)} ${f1(y - h)}h${f1(h)}v${f1(h * 0.6)}h${f1(h * 0.5)}v${f1(h * 0.8)}h${f1(-h * 0.5)}v${f1(h * 0.6)}h${f1(-h)}v${f1(-h * 0.6)}h${f1(-h * 0.5)}v${f1(-h * 0.8)}h${f1(h * 0.5)}z`
              : k === 'l'
                ? `M${f1(x)} ${f1(y - h * 1.2)}l${f1(h * 1.2)} ${f1(h * 1.2)}l${f1(-h * 1.2)} ${f1(h * 1.2)}l${f1(-h * 1.2)} ${f1(-h * 1.2)}z`
                : k === 'b'
                  ? `M${f1(x - h)} ${f1(y)}a${f1(h)} ${f1(h)} 0 1 0 ${f1(s)} 0a${f1(h)} ${f1(h)} 0 1 0 ${f1(-s)} 0z`
                  : k === 'r'
                    ? `M${f1(x - h * 0.2)} ${f1(y - h * 1.15)}h${f1(h * 0.95)}l${f1(-h * 0.6)} ${f1(h * 2.3)}h${f1(-h * 0.95)}z`
                    : k === 'c'
                      ? `M${f1(x)} ${f1(y + h)}C${f1(x - s)} ${f1(y)} ${f1(x - h)} ${f1(y - s * 0.75)} ${f1(x)} ${f1(y - h * 0.45)}C${f1(x + h)} ${f1(y - s * 0.75)} ${f1(x + s)} ${f1(y)} ${f1(x)} ${f1(y + h)}z`
                      : `M${f1(x - h + 1)} ${f1(y - h)}h${f1(s)}l-2 ${f1(s)}h${f1(-s)}z`;
  return `<path d="${d}" fill="${on ? c : 'none'}"${on ? '' : ` stroke="${c}" stroke-opacity=".42" stroke-width="${sw}"`}/>`;
};

/** some: não desenha os títulos fixos. rd: a ficha é de criatura. */
