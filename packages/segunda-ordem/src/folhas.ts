/* As folhas. Cada função devolve camadas de SVG: a mesma coisa na tela e no PNG. */
import { simb as dSimb } from './simbolos';
import { folha6, retr, verso6 } from './higan';
import { enfeita } from './enfeite';
import { AT, type Ak } from './base';
import {
  POS0,
  SO_MON,
  atT,
  carga,
  comoS,
  corE,
  corF,
  ehImp,
  etiq,
  nomeEl,
  nomeEn,
  nAt,
  nBar,
  perDe,
  perK,
  type C,
  type F,
  type Hx,
  type Img,
  type S,
  type Vis,
} from './tipos';
import { acha as achaE } from './dados-elem';
import { ESC } from './dados-umbral';
import { seloF, selImg } from './selos';
import { acha as achaEl } from './dados-elem';
import {
  MF,
  astro,
  cabe,
  caracol,
  dado,
  fixo,
  folha,
  fx,
  mede,
  papel,
  pip,
  ramo,
  rasgo,
  rico,
  risco,
  rnd,
  simb,
  txt,
  type T,
  type Tr,
} from './traco';
import { itensG } from './motor';
import { medeRel, relG } from './relac';
import { CENAS, cenaDe } from './cenas';
import { NF, lum } from './vestes';
export { NF, lum };
import { ritH } from './dados-rit';
import { vultoDe } from './vulto';
import { folha3, verso3, folhaL } from './vigilia';
import { folha13, folha14, verso13, verso14 } from './novos';
import { folha7, verso7 } from './egito';
import { folha19, verso19 } from './abismo';
import { FM as FM1, versoM } from './monstros';
import { FM2, verso2M } from './monstros2';
import { chefe1, chefe2, chefe3 } from './chefe';
export interface Folha {
  w: number;
  h: number;
  c: string[];
  toque: string;
}
export type Lado = 'frente' | 'costas' | 'mais' | 'p2' | 'p3' | 'p4';
/** As páginas que cada ficha tem. */
export const ladosDe = (f: F): [Lado, string][] =>
  f.vis.l === 15
    ? [
        ['frente', 'Frente'],
        ['costas', 'Ações'],
        ['mais', 'Táticas'],
      ]
    : [
        ['frente', 'Frente'],
        ...Array.from({ length: npag(f) - 1 }, (_, i): [Lado, string] => [
          `p${i + 2}` as Lado,
          npag(f) > 2 ? `Habilidades ${i + 2}` : 'Habilidades',
        ]),
        ['costas', 'Costas'],
      ];
/** Quantas linhas de habilidade cabem com letra boa em cada folha. */
const CABE: Record<number, number> = {
    1: 27,
    2: 27,
    3: 28,
    5: 28,
    6: 32,
    7: 26,
    12: 44,
    13: 27,
    14: 27,
    19: 30,
  },
  peso = (h: { x: string }) =>
    1.3 + h.x.split('\n').reduce((t, q) => t + Math.max(1, Math.ceil(q.length / 52)), 0);
/** Divide as habilidades em páginas, para a letra nunca ficar miúda. */
export function paginas(s: S): S['hab'][] {
  const l = [...s.hab, ...ritH(s)],
    hp = s.vis.hp,
    C9 = CABE[s.vis.l] ?? 27;
  if (hp === 99 || !l.length) return [l];
  const o: S['hab'][] = [[]];
  if (hp) {
    l.forEach((h, i) => {
      if (i && i % hp === 0 && o.length < 4) o.push([]);
      o[o.length - 1].push(h);
    });
    return o;
  }
  if (l.reduce((t, h) => t + peso(h), 0) <= C9 * 1.12) return [l];
  let q = 0;
  for (const h of l) {
    const p = peso(h);
    if (q && q + p > C9 && o.length < 4) {
      o.push([]);
      q = 0;
    }
    o[o.length - 1].push(h);
    q += p;
  }
  return o;
}
const JOG = [1, 2, 3, 6, 7, 13, 14, 19],
  npag = (f: F) => (JOG.includes(f.vis.l) ? paginas(f.t === 'c' ? comoS(f) : f).length : 1);
export const Z = (a: string, x: number, y: number, w: number, h: number) =>
  `<rect data-a="${a}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4"/>`;
export const mix = (a: string, b: string, k: number) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const nfDe = (f: F, d: string) => NF[f.vis.fn] ?? NF[d];
/** A barra de espaços de uma habilidade, se ela tiver. */
export const barDe = (s: S, h: Hx) =>
  ehImp(h) && s.impM
    ? { v: s.imp, m: s.impM, k: 'imp' }
    : h.bar
      ? { v: h.bar.v, m: h.bar.m, k: `bar:${h.id}` }
      : null;
/** As partes que dá para arrastar, com a caixa de cada uma no lugar original. */
type Bx = [string, number, number, number, number];
export const BLOCOS: Record<number, Record<string, Bx>> = {
  1: {
    cab: ['Nome e perfil', 290, 92, 1110, 100],
    atr: ['Atributos', 180, 235, 500, 195],
    per: ['Perícias', 110, 436, 390, 660],
    bar: ['PV e PD', 940, 240, 575, 95],
    hab: ['Habilidades', 1035, 355, 480, 780],
  },
  2: {
    cab: ['Nome e perfil', 190, 46, 570, 90],
    gf: ['Físico', 58, 150, 194, 190],
    gm: ['Mente', 58, 342, 194, 210],
    ge: ['Emoção', 58, 555, 194, 135],
    bar: ['PV e PD', 258, 150, 385, 98],
    hab: ['Habilidades', 258, 258, 386, 420],
  },
  6: {
    cab: ['Nome e perfil', 90, 60, 960, 180],
    gf: ['Físico', 88, 262, 236, 400],
    gm: ['Mente', 334, 262, 236, 400],
    ge: ['Emoção', 580, 262, 236, 400],
    bar: ['PV e PD', 840, 262, 270, 330],
    hab: ['Habilidades', 76, 640, 1010, 450],
  },
  7: {
    cab: ['Nome e perfil', 98, 74, 1410, 80],
    atr: ['Atributos', 98, 180, 480, 150],
    bar: ['PV e PD', 648, 172, 440, 172],
    per: ['Perícias', 98, 362, 392, 760],
    hab: ['Habilidades', 510, 362, 576, 770],
  },
  14: {
    cab: ['Nome e perfil', 594, 88, 926, 164],
    bar: ['PV e PD', 598, 262, 920, 100],
    gf: ['Físico', 594, 380, 300, 390],
    gm: ['Mente', 906, 380, 300, 390],
    ge: ['Emoção', 1218, 380, 300, 390],
    hab: ['Habilidades', 594, 780, 926, 320],
  },
  19: {
    cab: ['Nome e perfil', 112, 70, 462, 234],
    bar: ['PV e PD', 112, 308, 462, 108],
    hab: ['Habilidades', 112, 422, 462, 514],
    atr: ['Atributos', 1056, 80, 440, 186],
    per: ['Perícias', 1036, 288, 456, 660],
  },
  13: {
    cab: ['Nome e perfil', 36, 30, 960, 130],
    bar: ['PV e PD', 1006, 30, 558, 114],
    gf: ['Físico', 480, 180, 350, 420],
    gm: ['Mente', 842, 180, 350, 420],
    ge: ['Emoção', 1202, 180, 360, 420],
    hab: ['Habilidades', 480, 600, 1082, 350],
  },
  3: {
    cab: ['Nome e perfil', 320, 115, 1360, 150],
    atr: ['Atributos', 195, 300, 650, 240],
    bar: ['PV e PD', 915, 310, 420, 235],
    per: ['Perícias', 90, 558, 470, 820],
    hab: ['Habilidades', 588, 578, 745, 820],
  },
};
export type Mk = [string, number, number][];
/** Cada parte vira um grupo, no lugar que a pessoa escolheu. */
export function arruma(v: Vis, l: number, m: Mk, a: string, t: string) {
  const r = { a: '', t: '' };
  m.forEach(([k, i, j], n) => {
    const f = m[n + 1],
      q = v.pos[k] ?? POS0,
      [, x, y, w, h] = BLOCOS[l][k],
      z = q.z / 100,
      tr =
        q.x || q.y || q.z !== 100
          ? ` transform="translate(${(q.x + x * (1 - z)).toFixed(1)} ${(q.y + y * (1 - z)).toFixed(1)}) scale(${z})"`
          : '';
    r.a += `<g${tr}><rect class="bq" data-b="${k}" x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" fill-opacity="0"/>${a.slice(i, f?.[1])}</g>`;
    r.t += tr ? `<g${tr}>${t.slice(j, f?.[2])}</g>` : t.slice(j, f?.[2]);
  });
  return r;
}
export const esp = (s: S, k = 'per') => (s.vis.pos[k]?.e ?? 100) / 100;
/* ================= folha 1: preta, etiqueta rasgada ================= */
const O = 'Belleza',
  NM = 'Gupter',
  DT = 'Special Elite';
/** Letra alta e apertada dos nomes. */
type Nf = readonly [string, number, number, string];
const N1 = NF.gup;
const alto = (t: string, x: number, y: number, fs: number, c: string, o: T = {}, n: Nf = N1) =>
    txt(t, x, y, n[0], fs, c, { w: n[1], sx: n[2], ...o }),
  cabeA = (t: string, fs: number, max: number, n: Nf = N1) =>
    cabe(t, n[0], fs * (n === N1 ? 1 : 0.8), max / n[2], n[1], 0.01),
  medeA = (t: string, fs: number, n: Nf = N1) => mede(t, n[0], fs, n[1], 0.01) * n[2];
interface Pl {
  c: string;
  k: string;
  t: string;
  e: string;
  n: string;
  d: string;
  m: string;
}
const cor1 = (f: F): Pl => {
  const c = corF(f),
    l = f.vis.claro;
  const d = f.vis.dad || c;
  return {
    c,
    k: f.vis.fun || (l ? '#f6f4ee' : '#000000'),
    t: f.vis.let || (l ? '#161414' : '#ffffff'),
    e: lum(c) > 0.62 ? '#120d0a' : '#ffffff',
    n: lum(d) < (l ? 0.5 : 0.2) ? '#ffffff' : '#120806',
    d,
    m: f.vis.mol || c,
  };
};
const fundo1 = (p: Pl, claro: boolean) => {
  const r = rnd(77);
  let g = '';
  for (let i = 0; i < 260; i++) {
    const x = r() * 1600,
      y = 200 + r() * 990,
      s = r() * r() * 5 + 0.6;
    g += `M${x.toFixed(0)} ${y.toFixed(0)}l${s.toFixed(1)} ${(r() * 3 - 1).toFixed(1)}l${(-s * 0.4).toFixed(1)} ${(s * 0.8).toFixed(1)}z`;
  }
  return `<defs><radialGradient id="fg1" cx=".5" cy=".78" r=".75"><stop stop-color="${claro ? mix(p.k, '#ffffff', 0.7) : p.k === '#000000' ? '#1d1c1b' : mix(p.k, '#ffffff', 0.13)}"/><stop offset=".55" stop-color="${claro ? mix(p.k, '#ffffff', 0.2) : p.k === '#000000' ? '#0f0f0f' : mix(p.k, '#ffffff', 0.05)}"/><stop offset="1" stop-color="${p.k}"/></radialGradient><linearGradient id="fl1"><stop stop-color="${p.c}" stop-opacity="0"/><stop offset=".2" stop-color="${p.c}"/><stop offset=".72" stop-color="${p.c}"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></linearGradient><linearGradient id="fl2"><stop stop-color="${p.c}"/><stop offset=".35" stop-color="${p.c}" stop-opacity=".75"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></linearGradient></defs><rect width="1600" height="1193" fill="${p.k}"/><rect width="1600" height="1193" fill="url(#fg1)"/><path d="${g}" fill="${claro ? '#00000014' : '#00000088'}"/>${MF}`;
};
/** Moldura dupla de canto em degrau, gasta. */
function moldura1(p: Pl) {
  const L = 4,
    X = [47, 59.5, 77],
    Y = [47, 59.5, 77],
    W = 1600,
    H = 1193;
  const sq = (x: number, y: number) => [x, y];
  const cam: number[][][] = [];
  for (const [mx, my] of [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]) {
    const q = (x: number, y: number) => sq(mx ? W - x : x, my ? H - y : y);
    cam.push(
      [q(150, Y[0]), q(X[2], Y[0]), q(X[2], Y[2]), q(X[0], Y[2]), q(X[0], 150)],
      [q(150, Y[1]), q(X[1], Y[1]), q(X[1], 150)],
    );
  }
  let s = cam.map((c) => `<path d="M${c.map((a) => a.join(' ')).join('L')}"/>`).join('');
  const r = rnd(4242);
  let ch = '';
  const fio = (vert: boolean, pos: number, a: number, b: number, peso: number) => {
    let q = a;
    while (q < b) {
      const n = r() < peso ? 14 + r() * 46 : 90 + r() * 300,
        e = Math.min(b, q + n);
      s += vert
        ? `<path d="M${pos} ${q.toFixed(0)}V${e.toFixed(0)}"/>`
        : `<path d="M${q.toFixed(0)} ${pos}H${e.toFixed(0)}"/>`;
      q = e + (r() < peso ? 5 + r() * 16 : 3 + r() * 5);
      if (r() < 0.7)
        for (let i = 0; i < 3; i++) {
          const z = e - r() * 40,
            w = 3 + r() * 9,
            d = pos + (r() - 0.5) * 7;
          ch += vert
            ? `M${d.toFixed(0)} ${z.toFixed(0)}l${(2 + r() * 3).toFixed(1)} ${(-w).toFixed(1)}l2 ${(w * 1.4).toFixed(1)}z`
            : `M${z.toFixed(0)} ${d.toFixed(0)}l${w.toFixed(1)} ${(-2 - r() * 3).toFixed(1)}l${(w * 0.5).toFixed(1)} 3z`;
        }
    }
  };
  for (const y of [Y[0], Y[1], H - Y[0], H - Y[1]]) fio(false, y, 150, W - 150, 0.3);
  for (const x of [X[0], X[1], W - X[0], W - X[1]]) {
    fio(true, x, 150, 420, 0.6);
    fio(true, x, 424, 700, 0.35);
    fio(true, x, 704, H - 150, 0.72);
  }
  return `<g fill="none" stroke="${p.m}" stroke-width="${L}">${s}</g><path d="${ch}" fill="${p.k}"/>`;
}
/** Retrato com o contorno aceso, ou o vulto. */
export function retrato(
  im: Img,
  cx: number,
  topo: number,
  alt: number,
  cor: string,
  l: 1 | 2 | 3 | 6,
  claro: boolean,
  W: number,
  H: number,
  sem: boolean,
  cv: string,
) {
  if (!im.u && im.r === 'nada') return '';
  const sil = !im.u,
    vu = vultoDe(im.r),
    u = im.u || vu[0],
    iw = sil ? vu[1] : im.w,
    ih = sil ? vu[2] : im.h,
    z = im.z / 100,
    id = `ct${l}`,
    lz = l === 1 || l === 6 || sil,
    r = lz ? (l === 6 ? 3 : 4) : 9,
    b = fixo.bri / 100,
    c0 = sil && l > 1 ? cv : cor,
    lm = lz ? mix(c0, '#ff2010', c0 === '#b83417' ? 0.55 : 0) : c0;
  const M: Record<string, string> = {
      pb: '.3 .6 .1 0 0 .3 .6 .1 0 0 .3 .6 .1 0 0 0 0 0 1 0',
      frio: '.62 .2 .1 0 0 .15 .75 .12 0 0 .1 .28 .92 0 .03 0 0 0 1 0',
      quente: '1.05 .12 0 0 .02 .1 .82 .05 0 0 0 .12 .58 0 0 0 0 0 1 0',
      escuro: '.6 0 0 0 0 0 .6 0 0 0 0 0 .6 0 0 0 0 0 1 0',
    },
    [cr, cg, cb] = [1, 3, 5].map((k) => parseInt(cv.slice(k, k + 2), 16) / 255),
    duo =
      [cr, cg, cb]
        .map(
          (q) => [0.3, 0.6, 0.1].map((w) => (w * (q * 0.9 + 0.35)).toFixed(3)).join(' ') + ' 0 0',
        )
        .join(' ') + ' 0 0 0 1 0',
    tom = sil
      ? claro
        ? '.04 .04 .04 0 .93 .04 .04 .04 0 .92 .04 .04 .04 0 .9 0 0 0 1 0'
        : '.035 .02 .02 0 .012 .02 .035 .02 0 .012 .02 .02 .035 0 .014 0 0 0 1 0'
      : fixo.tom === 'cor'
        ? duo
        : M[fixo.tom],
    fig0 = tom ? `<feColorMatrix in="SourceGraphic" values="${tom}" result="sg"/>` : '',
    sg = tom ? 'sg' : 'SourceGraphic',
    luz = !sem && b > 0;
  const filt = `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">${fig0}${!luz ? `<feMerge><feMergeNode in="${sg}"/></feMerge>` : `<feMorphology in="SourceAlpha" operator="dilate" radius="${(r * (0.5 + b / 2)).toFixed(1)}" result="g"/>${lz ? `<feGaussianBlur in="g" stdDeviation="2.200" result="h"/><feFlood flood-color="${lm}"/><feComposite in2="h" operator="in" result="b1"/><feGaussianBlur in="g" stdDeviation="${(13 * b).toFixed(1)}" result="h2"/><feFlood flood-color="${lm}" flood-opacity="${Math.min(1, 0.55 * b).toFixed(2)}"/><feComposite in2="h2" operator="in" result="b2"/><feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="${sg}"/></feMerge>` : `<feOffset in="g" dx="${l === 3 ? 6 : -3}" dy="${l === 3 ? -5 : 2}" result="h"/><feFlood flood-color="${lm}"/><feComposite in2="h" operator="in" result="b1"/><feMerge><feMergeNode in="b1"/><feMergeNode in="${sg}"/></feMerge>`}`}</filter>`;
  const h = alt * z,
    w = iw && ih ? (h * iw) / ih : h * 0.6,
    x = cx - w / 2 + im.x,
    y = topo + im.y,
    fig = `<image href="${u}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none"${im.es ? ` transform="translate(${(2 * x + w).toFixed(1)} 0) scale(-1 1)"` : ''}/>`,
    usa = luz || tom ? ` filter="url(#${id})"` : '';
  if (im.op && !sil)
    return `<defs>${tom ? filt : ''}<linearGradient id="${id}x"><stop stop-color="#000"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="${id}y" x2="0" y2="1"><stop stop-color="#000" stop-opacity="1"/><stop offset=".1" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}x)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}y)"/></mask></defs><g mask="url(#${id}m)"><g${tom ? ` filter="url(#${id})"` : ''}>${fig}</g></g>`;
  return `<defs>${usa ? filt : ''}</defs><g${usa}>${fig}</g>`;
}
const etq1 = (
  t: string,
  x: number,
  y: number,
  h: number,
  v: number,
  p: Pl,
  fs: number,
  o: { px?: number; w?: number; by?: number; ls?: number } = {},
) => {
  const w = o.w ?? mede(t, O, fs, 400, 0) * 1.03 + (o.px ?? 14) * 2;
  return {
    w,
    svg:
      rasgo(x, y, w, h, v, p.c) +
      txt(t, x + (o.w ? w / 2 : (o.px ?? 14)), y + (o.by ?? h * 0.76), O, fs, p.e, {
        st: fs * 0.05,
        a: o.w ? 'middle' : 'start',
        ls: 0.005,
      }),
  };
};
/** PV ou PD com os quadradinhos. */
/** Quantas fileiras de quadradinhos cabem bem. */
const lin1 = (m: number, nv: number) => (m <= 16 || (nv < 5 && m <= 24) ? 2 : m <= 18 ? 3 : 4);
function pontos1(s0: S, a: 'pv' | 'pd', x: number, p: Pl, st: number, var1: number) {
  const v = s0[a],
    m = a === 'pv' ? s0.pvM : s0.pdM,
    lb = nBar(s0, a),
    ln = lin1(m, s0.nv),
    nl = Math.max(1, Math.ceil(m / ln)),
    sz = Math.min(15.5, st * 0.68),
    k = s0.vis.pip;
  let s = fx(
      rasgo(x, 252, 67, 45, var1, p.c) +
        txt(lb, x + 34, 284, O, cabe(lb, O, 29, 54), p.e, { a: 'middle', st: 2 }),
    ),
    t = Z(a, x, 246, 128, 58);
  const nx = x + 70,
    tn = String(v),
    wn = mede(tn, O, 29);
  s += txt(tn, nx + 3, 284, O, 29, p.t, { st: 0.3 });
  let bx = nx + 3 + wn + 9;
  if (v !== m) {
    s += txt(`/${m}`, bx - 7, 284, O, 18, p.t, { o: 0.6 });
    bx += mede(`/${m}`, O, 18);
  }
  s += `<path d="M${bx + 5} 255L${bx} 296" stroke="${p.c}" stroke-width="2"/>`;
  const px = bx + 13;
  if (m > 80) {
    const w = nl > 60 ? 190 : 170;
    s += `<path d="M${px + 4} 258h${w}l-4 34h${-w}z" fill="none" stroke="${p.t}" stroke-opacity=".4" stroke-width="1.500"/><path d="M${px + 4} 258h${((w * v) / m).toFixed(1)}l-4 34h${((-w * v) / m).toFixed(1)}z" fill="${p.t}"/>`;
    t += Z(a, px, 250, w, 50);
    return { s, t, x: px + w };
  }
  for (let i = 0; i < m; i++) {
    const l = Math.floor(i / nl),
      c = i % nl,
      qx = px + c * st + (ln - 1 - l) * 3.2 + sz / 2 + 1,
      qy = 263.5 + l * 25 + c * st * 0.02 * l + (a === 'pd' && !l ? -1 : 0);
    s += pip(k, qx, qy, sz, i < v, p.t);
    t += Z(`${a}:${i + 1}`, qx - sz / 2 - 3, qy - 12, st, 25);
  }
  return { s, t, x: px + nl * st };
}
export function folha1(s: S): Folha {
  const p = cor1(s),
    l2 = s.vis.claro;
  let a = '',
    t = '';
  const mk: Mk = [['cab', 0, 0]],
    K = (k: string) => mk.push([k, a.length, t.length]);
  const nome = (s.nome || 'SEM NOME').toUpperCase(),
    nf = nfDe(s, 'gup'),
    fs = cabeA(nome, 107, 480, nf);
  a += alto(nome, 652, 186, fs, p.c, { a: 'end', ls: 0.01, st: 1.5 }, nf);
  t += Z('nome', 300, 100, 360, 92);
  const e = etq1(s.perf.toUpperCase(), 924, 134, 47, 2, p, 26, { px: 16 });
  a += e.svg;
  t += Z('id', 920, 126, 470, 62);
  let x = 924 + e.w + 14;
  const ponto = () => {
    a += `<circle cx="${x}" cy="162" r="4.200" fill="${p.c}"/>`;
    x += 16;
  };
  for (const q of [s.ocup, s.nv ? 'Nível' : '']) {
    if (!q) continue;
    ponto();
    const z = q.toUpperCase(),
      f = cabe(z, O, 22, 200);
    a += txt(z, x, 169, O, f, p.t, { st: 0.5 });
    x += mede(z, O, f) + 14;
  }
  if (s.nv)
    a +=
      rasgo(x, 130, 58, 53, 5, p.c) +
      txt(String(s.nv), x + 29, 171, 'Philosopher', s.nv > 9 ? 36 : 44, p.e, {
        a: 'middle',
        w: 700,
      });
  /* atributos */ K('atr');
  a += fx(
    `<path d="M186 260L278 276L292 275L368 289L357 303L352 326L183 312Z" fill="${p.c}"/><path d="M366 289Q400 260 428 226Q396 254 358 292ZM351 318Q346 366 337 407Q351 366 355 318Z" fill="${p.c}"/>` +
      txt('ATRIBUTOS', 197, 304, O, 29.5, p.e, { r: 4, st: 1.4 }),
  );
  const AP: [Ak, string, number, number, number, number, number, number][] = [
    ['f', 'FÍSICO', 591, 291, 4, atT(s, 'f') > 6 ? 625 : 618, 274, 44],
    ['m', 'MENTE', 532, 349, 0.5, 564, 331, 44],
    ['e', 'EMOÇÃO', 490, 407, -5.5, 524, 392, 44],
  ];
  for (const [k, , ax, ay, r, dx, dy, sz] of AP) {
    const n = nAt(s, k).toUpperCase();
    a +=
      fx(alto(n, ax, ay, cabeA(n, 58, 205), p.t, { a: 'end', r })) +
      dado(atT(s, k), dx, dy, sz, p.d, p.n) +
      (s.tmp[k]
        ? txt(s.tmp[k] > 0 ? `+${s.tmp[k]}` : `−${-s.tmp[k]}`, dx + 28, dy + 7, O, 20, p.t)
        : '');
    t += Z(`at:${k}`, ax - 140, ay - 48, dx + 28 - ax + 140, 56);
  }
  /* perícias */ K('per');
  a += fx(
    rasgo(149, 440, 155, 51, 0, p.c) +
      txt('PERÍCIAS', 167, 482, O, 28.5, p.e, { st: 1.4 }) +
      '<rect x="156" y="489.500" width="336" height="2.200" fill="url(#fl2)"/>',
  );
  const LP = perDe(s),
    p0 = Math.min(28.7, 575 / Math.max(1, LP.length)),
    pe = Math.min(1, p0 / 26),
    ph = p0 * esp(s);
  LP.forEach((q, i) => {
    const y = 515 + i * ph,
      n = q.n.toUpperCase(),
      at = q.a;
    const on = q.d > 4;
    if (on)
      a += `<path d="M118 ${(y - ph * 0.44).toFixed(1)}H494l-5 ${(ph * 0.88).toFixed(1)}H114z" fill="${p.c}" opacity=".2"/>`;
    a +=
      fx(
        txt(n, 325, y + 7.4 * pe, DT, cabe(n, DT, 22.5 * pe, 206, 400, 0.03), p.t, {
          a: 'end',
          ls: 0.03,
          st: on ? 1.2 : 0.5,
        }),
      ) +
      dado(q.d, 350, y, 27 * pe, p.d, p.n) +
      fx(
        `<path d="M366 ${y}h14M373 ${y - 7 * pe}v${14 * pe}" stroke="${p.c}" stroke-width="1.700"/>`,
      ) +
      dado(atT(s, at), 397, y, 17.5 * pe, p.d, p.n) +
      fx(
        txt(nAt(s, at).toUpperCase(), 414, y + 5 * pe, O, 18 * pe, mix(p.c, p.t, 0.55), {
          st: 0.5,
        }),
      );
    t += Z(`per:${q.k}`, 110, y - ph / 2, 372, ph);
  });
  if (!LP.length) t += Z('pericias', 149, 440, 340, 90);
  /* PV e PD */ K('bar');
  const n1 = s.pvM > 80 ? 8 : Math.ceil(s.pvM / lin1(s.pvM, s.nv)),
    n2 = s.pdM > 80 ? 8 : Math.ceil(s.pdM / lin1(s.pdM, s.nv)),
    ex = 36,
    st = Math.min(
      23,
      (529 - (s.pdM ? 2 : 1) * 122 - (s.pv !== s.pvM ? ex : 0) - (s.pd !== s.pdM ? ex : 0)) /
        Math.max(1, n1 + n2),
    ),
    v1 = pontos1(s, 'pv', 948, p, st, 4);
  a += v1.s;
  t += v1.t;
  if (s.pdM) {
    const v2 = pontos1(
      s,
      'pd',
      Math.max(v1.x + 28, 1505 - (n2 * st + 146 + (s.pd !== s.pdM ? ex : 0))),
      p,
      st,
      5,
    );
    a += v2.s;
    t += v2.t;
  }
  if (s.pa)
    a += txt(
      `${fixo.rd ? 'Redução de dano' : 'Armadura'} ${s.pa}`,
      955,
      Math.max(s.pvM, s.pdM) > 16 ? 352 : 328,
      O,
      19,
      p.c,
      { st: 0.6 },
    );
  /* habilidades */ K('hab');
  let hs = '';
  let th = '';
  for (let q = 1; q > 0.45; q -= 0.05) {
    hs = '';
    th = '';
    let y =
      Math.max(s.pvM, s.pdM) <= 80 && Math.max(lin1(s.pvM, s.nv), lin1(s.pdM, s.nv)) > 2
        ? 382
        : 361;
    s.hab.forEach((h, i) => {
      const bx = 1041 + Math.min(i, 3) * 15 * (q < 0.8 ? 0.4 : 1),
        H = 44 * q,
        n = h.n.toUpperCase() || 'HABILIDADE',
        ib = barDe(s, h),
        E = etq1(n, bx, y, H, ib ? 3 : 1, p, cabe(n, O, 27 * q, 380), { px: 11 * q, by: H * 0.86 });
      hs += `<rect x="${bx}" y="${y + H - 1}" width="450" height="2" fill="url(#fl2)"/>` + E.svg;
      const y0 = y,
        tg = etiq(h);
      if (tg && !ib)
        hs += txt(
          tg,
          Math.min(bx + E.w + 12, 1506 - mede(tg, O, 17 * q)),
          y + H * 0.8,
          O,
          17 * q,
          p.c,
          { st: 0.6 },
        );
      if (ib) {
        const X = bx + E.w + 3,
          mM = ib.m,
          W0 = Math.min(268, 1500 - X),
          w = Math.min(38 * q, (W0 - 12) / mM),
          hh = 22 * q;
        hs += `<rect x="${X}" y="${y + 12 * q}" width="${W0}" height="${hh}" rx="3" fill="${p.c}"/>`;
        for (let j = 0; j < mM; j++) {
          const on = j < ib.v,
            cl = mix(p.c, '#ffffff', 0.8);
          hs += `<rect x="${X + 3 + j * w}" y="${y + 14.5 * q}" width="${w - 3}" height="${hh - 5 * q}" rx="3.500" fill="${on ? cl : mix(p.c, p.k, 0.45)}"/>`;
          th += Z(`${ib.k}:${j + 1}`, X + 2 + j * w, y + 4 * q, w, 38 * q);
        }
      }
      const R: Tr = {
          fam: O,
          famB: O,
          wB: 400,
          stB: 0.9,
          fs: 21.5 * q,
          lh: 25.5 * q,
          c: p.t,
          cB: p.c,
          cD: p.d,
          nB: p.n,
          max: 1512 - bx - 14,
          ind: (n0) => [0, 5, 7, 6, 3, 4, 0, -2, 0][n0 % 9],
        },
        r = rico(h.x, bx + 14, y + H + 29 * q, R);
      hs += r.svg;
      y += H + 29 * q + r.h + (q < 0.97 ? 8 : 30) * q;
      th += Z(`hab:${h.id}`, bx, y0, 460, y - y0 - 14 * q) + '';
    });
    if (y < (s.pav ? 1085 : 1140)) break;
  }
  a += hs;
  t =
    t.replace(/$/, '') +
    th.replace(/(<rect data-a="(imp|bar)[^>]*>)/g, '') +
    (th.match(/<rect data-a="(imp|bar)[^>]*>/g) ?? []).join('');
  if (s.pav)
    a +=
      rasgo(1225, 1080, 270, 40, 2, p.t) +
      txt('DADO DE PAVOR', 1350, 1109, O, 25, p.k, { a: 'middle', st: 0.8 });
  const lin = fx(`<rect x="256" y="195" width="1096" height="2.400" fill="url(#fl1)"/>`),
    ar = arruma(s.vis, 1, mk, a, t);
  return {
    w: 1600,
    h: 1193,
    c: [
      fundo1(p, l2),
      (s.vis.semM ? '' : moldura1(p)) + lin,
      retrato(s.img, 805, 30, 1165, s.vis.rec || p.c, 1, l2, 1600, 1193, s.vis.sem, p.c),
      ar.a,
    ],
    toque: Z('img', 690, 40, 230, 1130) + ar.t,
  };
}
/** Tira de papel para escrever: borda rasgada fina, cor de papel, sombra embaixo e um fio de luz em cima. */
function tira(x: number, y: number, w: number, h: number, s: number, claro: boolean, t: string) {
  const r = rnd(s * 131 + 17),
    n = Math.max(4, Math.round(w / 7)),
    v = Math.max(3, Math.round(h / 6)),
    a = Math.min(1.5, h * 0.07);
  const f = (q: number) => q.toFixed(1);
  let o = 0;
  const g = () => (o = o * 0.55 + (r() - 0.5) * a * 1.5);
  const ci: number[][] = [],
    ba: number[][] = [],
    di: number[][] = [],
    es: number[][] = [];
  for (let i = 0; i <= n; i++) ci.push([x + (w * i) / n, y + g()]);
  for (let i = 1; i < v; i++) di.push([x + w + (r() - 0.62) * 2.2, y + (h * i) / v]);
  for (let i = n; i >= 0; i--) ba.push([x + (w * i) / n, y + h + g()]);
  for (let i = v - 1; i > 0; i--) es.push([x + (r() - 0.38) * 2.2, y + (h * i) / v]);
  const d = (l: number[][]) => l.map((q) => `${f(q[0])} ${f(q[1])}`).join('L'),
    all = `M${d([...ci, ...di, ...ba, ...es])}Z`;
  if (claro) return `<path d="${all}" fill="none" stroke="${t}" stroke-width=".8"/>`;
  let m = '';
  for (let i = 0; i < Math.round(w / 34); i++) {
    const X = x + 6 + r() * (w - 16),
      Y = y + 3 + r() * (h - 6);
    m += `M${f(X)} ${f(Y)}l${f(2 + r() * 5)} ${f((r() - 0.5) * 1.4)}`;
  }
  const k = [...ba].map((q) => [q[0], q[1] - 1.7 - r() * 0.9]).reverse();
  return `<path d="${all}" fill="${['#f7f0e0', '#f4ecda', '#f9f3e6'][s % 3]}"/><path d="M${d([...k, ...ba])}Z" fill="#a8895a" fill-opacity=".34"/><path d="M${d(ci)}" transform="translate(0 .7)" fill="none" stroke="#ffffff" stroke-width="1"/><path d="${m}" stroke="#8d7444" stroke-opacity=".2" stroke-width=".6" fill="none"/>`;
}
const pfx = (...q: Parameters<typeof papel>) => fx(papel(...q));
/** Verso no estilo da folha 1. */
/** Costas sem equipamento: o histórico, com a pessoa inteira do lado. */
function historico(s: S): Folha {
  const p = cor1(s);
  let a = '',
    t = '';
  const nome = (s.nome || 'SEM NOME').toUpperCase(),
    nf = nfDe(s, 'gup'),
    CX = 780,
    fs = cabeA(nome, 236, 640, nf),
    nw = medeA(nome, fs, nf),
    yn = 184 + fs * 0.36;
  a +=
    alto(nome, CX - nw / 2, yn, fs, p.c, { ls: 0.01, st: 2.4 }, nf) +
    '<rect x="430" y="296" width="700" height="2.600" fill="url(#fl1)"/>';
  {
    const T1 = 'HISTÓRICO',
      T2 = 'DE',
      T3 = 'PERSONAGEM',
      N = NF.gup,
      w1 = mede(T1, N[0], 56, 700) * 0.68,
      w2 = mede(T2, N[0], 42, 700) * 0.68,
      w3 = mede(T3, N[0], 56, 700) * 0.68,
      x0 = CX - (w1 + w2 + w3 + 24) / 2;
    a += fx(
      [
        [T1, x0, 56],
        [T2, x0 + w1 + 12, 42],
        [T3, x0 + w1 + w2 + 24, 56],
      ]
        .map(([q, x, f]) =>
          txt(q as string, x as number, 360, N[0], f as number, p.c, { w: 700, sx: 0.68 }),
        )
        .join(''),
    );
  }
  t += Z('nome', CX - nw / 2, 90, nw, 200);
  const R = (f: number, max: number): Tr => ({
      fam: O,
      famB: O,
      wB: 400,
      stB: 0.7,
      fs: f,
      lh: f * 1.42,
      c: p.t,
      cB: p.c,
      cD: p.d,
      nB: p.n,
      max,
    }),
    nr = s.rel.length,
    hR = medeRel(nr, 980, 420).h,
    fim = nr ? 1096 - hR - 80 : 1070;
  let y = 470;
  if (s.resumo) {
    const r = rico(`*${s.resumo.replace(/\*/g, '')}*`, 116, y, {
      ...R(27, 960),
      famB: 'Alegreya Sans',
      wB: 800,
      stB: 0,
      cB: p.t,
    });
    a += r.svg;
    y += r.h + 10;
    t += Z('costas', 110, 440, 980, r.h + 10);
  }
  const tem = !!(s.secT || s.secX),
    tx0 = s.hist + (s.idade ? `\nIdade: ${s.idade}.` : '');
  let q = 26;
  const hs = (f: number) =>
    tem ? 62 + rico(s.secX, 0, 0, R(f, 960)).h + s.secL.slice(0, 4).length * 32 : 0;
  while (q > 11 && y + rico(tx0 || ' ', 0, 0, R(q, 980)).h + hs(q) > fim) q -= 0.8;
  const r = rico(tx0 || ' ', 116, y, R(q, 980));
  a += r.svg;
  t += Z('costas', 110, y - 28, 990, Math.max(120, r.h + 20));
  y += r.h;
  if (tem) {
    const E = etq1((s.secT || 'Segredo').toUpperCase(), 110, y, 42, 0, p, 25, { px: 16 });
    a += E.svg;
    const z = rico(s.secX, 118, y + 70, R(q, 960));
    a += z.svg;
    let ly = y + 58 + z.h;
    for (const l of s.secL.slice(0, 4)) {
      a +=
        `<path d="M118 ${ly + 26}H1080" stroke="${p.t}" stroke-opacity=".35" stroke-width="1.500"/>` +
        txt(l, 122, ly + 20, DT, cabe(l, DT, 19, 940), p.t);
      ly += 32;
    }
    t += Z('costas', 110, y, 980, ly - y);
  }
  if (nr) {
    const ry = 1096 - hR - 56;
    a += fx(
      etq1('RELAÇÕES', 110, ry, 42, 3, p, 25, { px: 13 }).svg +
        `<rect x="110" y="${ry + 41}" width="760" height="2" fill="url(#fl2)"/>`,
    );
    const g = relG(
      s.rel,
      {
        ti: DT,
        tw: 400,
        up: true,
        c: p.c,
        t: p.t,
        k: p.k,
        pip: 'l',
        R: (z, m) => ({ ...R(z, m), lh: z * 1.2 }),
      },
      112,
      ry + 56,
      976,
      420,
    );
    a += g.a;
    t += g.t;
  } else t += Z('rel', 110, 1040, 980, 50);
  /* figura larga encolhe para não cobrir o texto */ const lr =
      s.img.w && s.img.h ? s.img.w / s.img.h : 0,
    hR9 = lr * 1070 > 440 ? Math.max(380, 470 / lr) : 1070,
    cxR = hR9 < 1070 ? 1345 : 1315;
  return {
    w: 1600,
    h: 1193,
    c: [
      fundo1(p, s.vis.claro),
      s.vis.semM ? '' : moldura1(p),
      retrato(
        { ...s.img, x: 0, y: 0, z: 100 },
        cxR,
        1120 - hR9,
        hR9,
        s.vis.rec || p.c,
        1,
        s.vis.claro,
        1600,
        1193,
        s.vis.sem,
        p.c,
      ),
      a,
    ],
    toque: Z('img', 1120, 60, 400, 1040) + t,
  };
}
export function verso1(s: S): Folha {
  if (!s.it.length) return historico(s);
  const p = cor1(s);
  let a = '',
    t = '';
  const nome = (s.nome || 'SEM NOME').toUpperCase(),
    nf = nfDe(s, 'gup'),
    fs = cabeA(nome, 107, 430, nf),
    nw = medeA(nome, fs, nf);
  a += alto(nome, 150, 176, fs, p.c, { ls: 0.01, st: 1.5 }, nf);
  const R = (f: number, max: number): Tr => ({
    fam: O,
    famB: O,
    wB: 400,
    stB: 0.7,
    fs: f,
    lh: f * 1.24,
    c: p.t,
    cB: p.c,
    cD: p.d,
    nB: p.n,
    max,
  });
  if (s.resumo) a += rico(s.resumo, 180 + nw, 128, R(20, Math.max(300, 870 - nw))).svg;
  if (s.idade)
    a +=
      txt('IDADE', 180 + nw, 176, O, 18, p.c, { st: 0.5 }) +
      txt(s.idade, 240 + nw, 176, O, 21, p.t);
  t += Z('costas', 140, 90, 900, 98);
  a += '<rect x="140" y="194" width="900" height="2.400" fill="url(#fl2)"/>';
  let y = 262;
  const H = etq1('HISTÓRIA', 150, 216, 44, 1, p, 27, { px: 13 });
  a += fx(H.svg);
  const hR = medeRel(s.rel.length, 890, 420).h,
    baixo = 1096 - hR - 92,
    alvo = s.secT || s.secX ? baixo - 210 : baixo;
  let q = 21;
  let r = rico(s.hist || ' ', 164, y + 30, R(q, 850));
  while (y + 30 + r.h > alvo && q > 11) {
    q -= 1;
    r = rico(s.hist, 164, y + 30, R(q, 850));
  }
  a += r.svg;
  t += Z('costas', 140, 210, 900, alvo - 210);
  y = Math.min(alvo, Math.max(y + 30 + r.h, 420));
  if (s.secT || s.secX) {
    y += 10;
    const E = etq1((s.secT || 'Segredo').toUpperCase(), 150, y, 42, 0, p, 25, { px: 16 });
    a += E.svg;
    const z = rico(s.secX, 164, y + 68, R(18, 850));
    a += z.svg;
    let ly = y + 56 + z.h + 12;
    for (const l of s.secL.slice(0, 4)) {
      a +=
        `<path d="M164 ${ly + 26}H1020" stroke="${p.t}" stroke-opacity=".35" stroke-width="1.500"/>` +
        txt(l, 170, ly + 20, DT, cabe(l, DT, 19, 840), p.t);
      ly += 32;
    }
    t += Z('costas', 140, y, 900, 200);
  }
  const ry = 1096 - hR - 60;
  a += fx(
    etq1('RELAÇÕES', 150, ry, 44, 3, p, 27, { px: 13 }).svg +
      `<rect x="150" y="${ry + 43}" width="700" height="2" fill="url(#fl2)"/>`,
  );
  {
    const g = relG(
      s.rel,
      { ti: DT, tw: 400, up: true, c: p.c, t: p.t, k: p.k, pip: 'l', R },
      152,
      ry + 60,
      890,
      420,
    );
    a += g.a;
    t += g.t;
  }
  if (!s.rel.length) t += Z('costas', 140, ry, 900, 80);
  /* equipamento */ const E = etq1('EQUIPAMENTO', 1080, 96, 46, 2, p, 27, { px: 16 });
  a +=
    fx(E.svg) +
    txt(`${carga(s)} / ${s.cap}`, 1080 + E.w + 18, 131, O, 28, carga(s) > s.cap ? p.c : p.t, {
      st: 0.5,
    }) +
    saco(1402, 113, 24, p.c) +
    txt('ESPAÇOS', 1500, 131, O, 15, p.c, { a: 'end' }) +
    txt(`Até ${s.cap} sem penalidade. Até ${s.cap * 2}, lento.`, 1086, 168, O, 17, p.t, {
      o: 0.75,
    });
  a += itensG(
    s,
    { c: p.c, k: p.k, t: p.t, d: p.d, n: p.n, b: p.c, ti: DT, tw: 400, tx: O, bw: 400, ent: 1.2 },
    1086,
    192,
    408,
    1086,
  );
  t += Z('itens', 1075, 90, 430, 1000);
  return {
    w: 1600,
    h: 1193,
    c: [fundo1(p, s.vis.claro), s.vis.semM ? '' : moldura1(p), a],
    toque: t,
  };
}
/* ================= folha 2: moldura de nanquim e ramos ================= */
const DN = 'Philosopher',
  FE = 'Federo',
  AS = 'Alegreya Sans';
interface P2 {
  k: string;
  o: string;
  t: string;
  d: string;
  dn: string;
  et: string;
  etc: string;
  nt: string;
  claro: boolean;
}
const cor2 = (f: F): P2 => {
  const l = f.vis.claro,
    c = l ? f.vis.cor || '#000000' : corF(f),
    o = f.vis.mol || c,
    d = f.vis.dad || c,
    dn = lum(d) < (l ? 0.6 : 0.24) ? '#ffffff' : '#000000';
  return l
    ? {
        k: f.vis.fun || '#ffffff',
        o,
        t: f.vis.let || '#000000',
        d,
        dn,
        et: f.vis.fun || '#ffffff',
        etc: f.vis.let || '#000000',
        nt: f.vis.let || '#000000',
        claro: true,
      }
    : {
        k: f.vis.fun || '#000000',
        o,
        t: f.vis.let || '#ffffff',
        d,
        dn,
        et: c,
        etc: lum(c) < 0.24 ? '#ffffff' : '#000000',
        nt: lum(c) < 0.24 ? '#ffffff' : c,
        claro: false,
      };
};
const W2 = 1011,
  H2 = 755;
function moldura2(p: P2, verso: boolean, sem = false) {
  const o = p.o;
  let s = `<rect width="${W2}" height="${H2}" fill="${p.k}"/>${MF}`;
  if (sem) return s;
  /* cantos: quadradinho com estrela */ const X0 = 27,
    Y0 = 24,
    B = 17.5,
    R = W2 - X0,
    Bt = H2 - Y0 - 7;
  for (const [x, y] of [
    [X0, Y0],
    [R - B, Y0],
    [X0, Bt - B],
    [R - B, Bt - B],
  ])
    s += `<path d="M${x} ${y}h${B}v${B}h${-B}z" fill="none" stroke="${o}" stroke-width="1.300"/><path d="${astro(x + B / 2, y + B / 2, 7, 4, 0.36)}" fill="${o}"/>`;
  const L = (a: number, b: number, c: number, d: number, w: number, z: number) =>
    (s += risco(a, b, c, d, w, w * 1.15, z, o, 0.1));
  L(X0 + B, Y0 - 9, R - B, Y0 - 9, 2.2, 1);
  L(X0, Y0, R, Y0, 1.8, 2);
  L(X0 + B, Bt, R - B, Bt, 2.6, 3);
  L(X0 + B, Bt + 9, R - B, Bt + 9, 2.4, 4);
  L(X0, Y0, X0, Bt, 2.2, 5);
  L(X0 - 10, Y0 + B + 1, X0 - 10, Bt - B, 2, 6);
  L(R, Y0, R, Bt, 2.2, 7);
  L(R + 10, Y0 + B + 1, R + 10, Bt - B, 2, 8);
  L(X0 + B, Y0 - 9, X0 + B, Y0 + B, 1.3, 9);
  L(R - B, Y0 - 9, R - B, Y0 + B, 1.3, 10);
  L(X0 + B, Bt - B, X0 + B, Bt + 9, 1.3, 11);
  L(R - B, Bt - B, R - B, Bt + 9, 1.3, 12);
  L(X0 - 10, Y0 + B, X0 + B, Y0 + B, 1.3, 13);
  L(R - B, Y0 + B, R + 10, Y0 + B, 1.3, 14);
  L(X0 - 10, Bt - B, X0 + B, Bt - B, 1.3, 15);
  L(R - B, Bt - B, R + 10, Bt - B, 1.3, 16);
  /* renda do canto */ const canto =
    ramo([0, 0, 40, -1, 78, 1, 117, 0], 4, 1.4, 2.6) +
    ramo([0, 0, -1, 40, 1, 78, 0, 118], 4, 1.4, 2.6) +
    ramo([0, 0, 20, 2, 58, 16, 104, 0], 3.4, 1, 0, 0.8) +
    ramo([0, 0, 2, 20, 16, 58, 1, 104], 3.4, 1, 0, 0.8) +
    ramo([22, 2, 34, 30, 26, 54, 5, 84], 3, 1.2, 0, 0.9) +
    ramo([2, 22, 26, 34, 40, 6, 60, 10], 2.6, 1, 0, 0.8) +
    ramo([46, 10, 52, 34, 40, 52, 14, 62], 2.6, 0.9, 0, 1) +
    ramo([24, 18, 18, 14, 14, 14, 13, 19], 1.6, 1, 1.9) +
    ramo([52, 14, 74, 8, 82, 24, 96, 20], 2.4, 1, 2.1) +
    ramo([60, 10, 78, 14, 92, 14, 106, 9], 1.8, 1, 1.8) +
    ramo([14, 40, 6, 52, 2, 62, 10, 56], 2, 1, 1.8) +
    ramo([10, 66, 20, 70, 8, 84, 14, 86], 2, 1, 2.1) +
    ramo([44, 26, 34, 40, 30, 46, 26, 48], 1.8, 0.8, 1.6) +
    ramo([38, 8, 32, 2, 44, 0, 46, 9], 1.5, 0.8, 1.6);
  const cc = (tr: string) => `<path transform="${tr}" d="${canto}" fill="${o}"/>`;
  s += cc('translate(46 42)');
  if (verso) s += cc(`translate(${W2 - 46} 42) scale(-1 1)`);
  /* ramo de baixo */ const y = Bt - 1;
  if (verso)
    s += `<path fill="${o}" d="${ramo([372, y, 420, y - 10, 430, y - 50, 500, y - 40], 3, 2, 0, 2.4) + ramo([500, y - 40, 546, y - 34, 560, y - 2, 632, y], 2, 3, 0, 2) + ramo([440, y, 470, y - 58, 540, y - 50, 570, y - 6], 2.4, 1.4, 0, 2) + ramo([505, y - 34, 520, y - 52, 540, y - 50, 556, y - 44], 2, 1, 0, 1.4) + caracol(572, y - 60, 16, 1.2, 0.95, 3.2, -1) + ramo([540, y - 30, 562, y - 34, 586, y - 34, 578, y - 62], 2, 2.2, 0, 1) + `M376 ${y}a4 4 0 1 0 .1 0Z`}"/>`;
  else {
    s += `<path fill="${o}" d="${ramo([298, y, 330, y - 4, 340, y - 38, 392, y - 34], 2, 2, 0, 2.6) + ramo([392, y - 34, 436, y - 28, 436, y - 6, 480, y - 2], 2, 2.6, 0, 2.4) + ramo([330, y, 344, y - 12, 338, y - 18, 356, y - 28], 1.6, 1.2, 0, 1) + ramo([352, y - 30, 396, y - 8, 410, y - 8, 446, y - 14], 1.6, 1.4, 1.8, 1.2) + ramo([410, y, 424, y - 40, 452, y - 40, 492, y], 2.6, 2.6, 0, 1.6) + ramo([346, y - 32, 332, y - 48, 340, y - 60, 352, y - 58], 1.8, 1, 0, 1.2) + ramo([346, y - 34, 352, y - 46, 356, y - 46, 362, y - 44], 1.4, 1, 2, 0.6) + ramo([500, y - 2, 540, y - 30, 560, y - 12, 590, y - 18], 3, 2.6, 0, 2) + ramo([506, y - 8, 520, y - 32, 548, y - 20, 610, y - 24], 2, 2, 0, 1.4) + ramo([580, y - 20, 556, y - 30, 540, y - 60, 524, y - 62], 2.8, 3, 0, 1.6) + caracol(532, y - 86, 10, -1.6, 0.8, 3, 1) + ramo([524, y - 62, 520, y - 78, 526, y - 88, 532, y - 86], 3, 2.4) + caracol(560, y - 50, 14, 3.14, 0.95, 3.6, 1) + ramo([560, y - 50, 558, y - 30, 576, y - 20, 592, y - 18], 3.4, 2.6, 0, 1) + ramo([590, y - 18, 640, y - 40, 650, y - 30, 660, y - 40], 2.6, 1, 0, 2.4) + ramo([594, y - 16, 630, y - 4, 652, y - 14, 660, y - 40], 2.2, 1.2, 0, 3) + ramo([480, y - 10, 472, y - 20, 470, y - 36, 480, y - 52], 3, 4, 0, 1.4) + ramo([480, y - 52, 488, y - 62, 470, y - 66, 468, y - 60], 9, 1, 0, 2) + ramo([600, y - 40, 612, y - 52, 634, y - 48, 646, y - 40], 2, 1, 2, 1.6)}"/><g fill="${o}">${folha(440, y - 32, 0.72, 24)}${folha(452, y - 4, 0.55, 128)}</g><path fill="${o}" d="${astro(314, y - 36, 13, 8, 0.12) + astro(505, y - 42, 13, 8, 0.12) + astro(359, y - 18, 5) + astro(618, y - 64, 6)}M298 ${y - 3}a3.500 3.500 0 1 0 .1 0Z"/><path d="${astro(378, y - 53, 10)}" fill="none" stroke="${o}" stroke-width=".9"/>`;
    /* canto de cima, atrás do retrato */ s += `<path fill="${o}" d="${caracol(908, 66, 26, 3.14, 0.9, 5, 1) + ramo([908, 66, 902, 96, 918, 116, 958, 122], 5, 3, 0, 4) + ramo([900, 118, 930, 112, 968, 140, 976, 208], 3, 2, 0, 5) + caracol(900, 146, 17, 3.4, 0.9, 5, -1) + ramo([920, 176, 946, 178, 960, 190, 974, 214], 2, 2, 0, 3) + astro(957, 98, 14, 8, 0.12) + astro(934, 124, 5) + astro(962, 124, 6)}"/>`;
  }
  return s;
}
/** Letra dançante: umas grandes, outras pequenas e fora da linha. */
function danca(t: string, xd: number, y: number, fs: number, c: string, st: number) {
  const PD: Record<string, [number, number][]> = {
    FÍSICO: [
      [1, 0],
      [0.86, -0.2],
      [0.9, 0.02],
      [0.62, 0],
      [0.96, 0],
      [0.96, 0],
    ],
    MENTE: [
      [1.05, 0],
      [0.9, 0],
      [0.95, 0],
      [0.92, 0],
      [0.92, 0],
    ],
    EMOÇÃO: [
      [1, 0],
      [0.9, 0],
      [0.62, -0.22],
      [0.92, 0],
      [0.92, 0],
      [0.92, 0.04],
    ],
  };
  const m = PD[t] ?? [...t].map(() => [1, 0] as [number, number]);
  let w = 0;
  const l = [...t].map((q, i) => {
    const f = fs * m[i][0],
      x = w;
    w += mede(q, FE, f) + fs * 0.035;
    return { q, f, x, dy: m[i][1] * fs };
  });
  return l.map((z) => txt(z.q, xd - w + z.x, y + z.dy, FE, z.f, c, { st })).join('') + '';
}
const IA: Record<Ak, string> = {
  f: 'M21 3L46 2Q58 3 58 13L57 25Q55 35 43 36Q37 46 39 57Q43 40 60 38Q78 37 85 51Q97 55 99 70Q100 83 94 91Q72 100 48 95Q29 99 14 91Q1 81 4 62Q7 44 15 33Q9 25 11 13Q12 5 21 3ZM30 19L57 17L57 20.500L31 23ZM43 74Q50 54 74 56Q84 58 88 66Q76 60 64 62Q52 64 43 74Z',
  m: 'M36 98V78Q20 78 20 64L10 58Q14 44 16 36Q20 2 56 2Q96 4 94 42Q92 62 78 72V98ZM40 22Q34 40 48 44Q46 58 62 56Q78 52 74 34Q70 16 54 16Q44 16 40 22Z',
  e: 'M52 0Q50 22 72 38Q96 56 86 78Q78 98 50 100Q18 98 12 72Q8 52 26 36Q28 50 38 52Q36 22 52 0ZM50 90Q66 84 60 66Q54 60 52 54Q44 62 38 70Q34 86 50 90Z',
};
const icA = (k: Ak, x: number, y: number, s: number, c: string) =>
  `<path transform="translate(${x} ${y}) scale(${s / 100})" fill-rule="evenodd" d="${IA[k]}" fill="${c}"/>`;
const CORA =
  'M50 94Q6 62 4 32Q4 8 26 6Q42 6 50 24Q58 6 74 6Q96 8 96 32Q94 62 50 94ZM22 40l14 6l8-12l10 16l12-8l10 4l-12 10l-12-4l-8 8l-10-10z';
/** Nome grande, com o A baixinho quando vem depois de R ou L. */
function nome2(n: string, cx: number, y: number, max: number, c: string, nf: Nf = NF.phi) {
  if (nf !== NF.phi) {
    const t = nf[0].endsWith('SC') ? n : n.toUpperCase(),
      fs = cabeA(t, 88, max, nf),
      W = medeA(t, fs, nf);
    return {
      s: alto(t, cx - W / 2, y, fs, c, { ls: 0.01, st: fs * 0.012 }, nf),
      x: cx + W / 2 + 4,
      x0: cx - W / 2,
    };
  }
  const t = n.toUpperCase(),
    fs = cabe(t, DN, 82, max, 700, 0.01),
    al = [...t].map((q, i) => (q === 'A' && 'RL'.includes(t[i - 1] ?? ' ') ? 0.8 : 1)),
    ws = [...t].map((q, i) => mede(q, DN, fs * al[i], 700) + fs * 0.012),
    W = ws.reduce((a, b) => a + b, 0);
  let x = cx - W / 2,
    s = '';
  [...t].forEach((q, i) => {
    s += txt(
      q,
      x - (al[i] < 1 ? fs * 0.05 : 0),
      y - (al[i] < 1 ? fs * 0.132 : 0),
      DN,
      fs * al[i],
      c,
      { w: 700, st: fs * 0.012 },
    );
    x += ws[i] - (al[i] < 1 ? fs * 0.05 : 0);
  });
  return { s, x: x + 4, x0: cx - W / 2 };
}
export function folha2(s: S): Folha {
  const p = cor2(s);
  let a = '',
    t = '';
  const mk: Mk = [['cab', 0, 0]],
    K = (k: string) => mk.push([k, a.length, t.length]);
  const nm = nome2(s.nome || 'Sem nome', 364, 110, 330, p.t, nfDe(s, 'phi'));
  a += nm.s;
  t += Z('nome', nm.x0, 54, nm.x - nm.x0, 60);
  const px = Math.max(511, nm.x + 14),
    pf = s.perf.toUpperCase(),
    pw = mede(pf, AS, 21, 800) + 20;
  a +=
    papel(px, 71, pw, 24, 9, p.et, p.claro ? p.t : p.o, 1) +
    txt(pf, px + 10, 90, AS, 21, p.etc, { w: 800 }) +
    (() => {
      const vc = (s.voc || s.ocup).toUpperCase(),
        w = mede(vc, AS, 14, 800);
      return w > pw - 10
        ? txt(vc, px + 4, 110, AS, Math.min(14, (14 * 215) / w), p.t, { w: 800 })
        : txt(vc, px + pw - 8, 110, AS, 14, p.t, { a: 'end', w: 800 });
    })();
  const nx = px + pw + 33;
  if (s.nv)
    a +=
      `<path d="M${nx} 61l22 21l-22 21l-22 -21z" fill="${p.et}" stroke="${p.claro ? p.t : p.o}" stroke-width="1"/>` +
      txt(String(s.nv), nx, 92, DN, s.nv > 9 ? 23 : 30, p.etc, { a: 'middle', w: 700 });
  t += Z('id', px - 4, 62, pw + 66, 54);
  a += fx(
    risco(92, 131, 487, 131, 0.8, 4.4, 21, p.o, 0.1) +
      `<path d="${astro(504, 131, 12, 4, 0.3)}" fill="${p.o}"/>` +
      risco(523, 131, 760, 131, 4.2, 1, 22, p.o, 0.1),
  );
  const G: [Ak, number][] = [
    ['f', 171],
    ['m', 364],
    ['e', 577],
  ];
  const TD = perDe(s);
  G.forEach(([k, y], gi) => {
    const L = TD.filter((q) => q.a === k),
      nm3 = nAt(s, k).toUpperCase(),
      s0 = Math.min(19.3, [168, 188, 118][gi] / Math.max(1, L.length)),
      e = Math.min(1, s0 / 17),
      sp = s0 * esp(s, 'g' + k);
    K('g' + k);
    a +=
      fx(
        danca(nm3, 203, y + 10, cabe(nm3, FE, 29, 122), p.t, 0.8) +
          icA(k, k === 'm' ? 77 : k === 'e' ? 61 : 85, y - 12, 23, p.o),
      ) + dado(atT(s, k), 225, y, 30, p.d, p.dn);
    if (s.tmp[k])
      a += txt(s.tmp[k] > 0 ? `+${s.tmp[k]}` : `−${-s.tmp[k]}`, 244, y + 5, AS, 13, p.t, {
        w: 800,
      });
    t += Z(`at:${k}`, 60, y - 18, 188, 34);
    L.forEach((q, i) => {
      const z = y + 10.2 + sp + i * sp,
        tr = q.d > 4,
        N = q.n.toUpperCase();
      a +=
        fx(
          txt(
            N,
            211,
            z + 4.2 * e,
            AS,
            cabe(N, AS, 13.4 * e, 160, tr ? 800 : 500),
            tr ? p.t : p.nt,
            { a: 'end', w: tr ? 800 : 500, st: tr ? 0.35 : 0 },
          ),
        ) + dado(q.d, 226, z, 15.4 * e, p.d, p.dn);
      t += Z(`per:${q.k}`, 62, z - sp / 2, 180, sp);
    });
  });
  K('bar');
  const bar = (n: string, k: 'pv' | 'pd', y: number, v: number, m: number) => {
    a +=
      fx(
        (k === 'pv'
          ? `<path transform="translate(265 ${y - 8}) scale(.17)" fill-rule="evenodd" d="${CORA}" fill="${p.o}"/>`
          : `<path d="${astro(274, y, 10, 4, 0.34)}" fill="${p.o}"/>`) +
          txt(n, 287, y + 9.5, FE, cabe(n, FE, 26, 36), p.t, { st: 0.7 }),
      ) +
      papel(326, y - 16, 48, 33, k === 'pv' ? 31 : 32, p.et, p.claro ? p.t : p.o, 1) +
      txt(String(v), 350, y + 11, DN, 31, p.etc, { a: 'middle', w: 700, st: 0.4 });
    t += Z(k, 262, y - 18, 114, 36);
    const n1 = Math.ceil(m / 2),
      st = Math.min(16.6, 240 / Math.max(1, n1)),
      r = Math.min(7.2, st * 0.43),
      fp = s.vis.pip && s.vis.pip !== 'l' ? s.vis.pip : '';
    if (m > 90) {
      a += `<path d="M386 ${y - 9}h240v18h-240z" fill="none" stroke="${p.t}" stroke-opacity=".5"/><path d="M386 ${y - 9}h${((240 * v) / m).toFixed(1)}v18H386z" fill="${p.t}"/>`;
      t += Z(k, 384, y - 14, 246, 28);
    } else
      for (let i = 0; i < m; i++) {
        const l = i < n1 ? 0 : 1,
          x = 390 + (l ? i - n1 : i) * st + (l ? st * 0.56 : 0),
          z = y - 8 + l * 14.6,
          on = i < v;
        a += fp
          ? pip(fp, x, z, r * 1.5, on, p.t, 0.8)
          : `<path d="M${x.toFixed(1)} ${(z - r).toFixed(1)}l${r} ${r}l${-r} ${r}l${-r} ${-r}z" ${p.claro ? `fill="${on ? 'none' : p.t}" stroke="${p.t}" stroke-width=".8"` : on ? `fill="${p.t}"` : `fill="none" stroke="${p.t}" stroke-opacity=".45" stroke-width=".9"`}/>`;
        t += Z(`${k}:${i + 1}`, x - st / 2, z - 7.3, st, 14.6);
      }
    if (v !== m) a += txt(`/${m}`, 378, y + 28, AS, 10, p.t, { o: 0.8, a: 'end' });
  };
  bar(nBar(s, 'pv'), 'pv', 171, s.pv, s.pvM);
  if (s.pdM) bar(nBar(s, 'pd'), 'pd', 221, s.pd, s.pdM);
  if (s.pa)
    a += txt(`${fixo.rd ? 'Redução de dano' : 'Armadura'} ${s.pa}`, 640, 247, AS, 13, p.t, {
      a: 'end',
      w: 800,
    });
  K('hab');
  let hs = '',
    th = '';
  for (let q = 1; q > 0.45; q -= 0.05) {
    hs = '';
    th = '';
    let y = 264;
    const w = 376;
    s.hab.forEach((h, i) => {
      const n = h.n.toUpperCase() || 'HABILIDADE',
        imp = barDe(s, h),
        fs = 18 * q,
        lw = mede(n, FE, fs) * 1.04 + 13 * q,
        mM = imp?.m ?? 3,
        cw = Math.min(26 * q, 110 / mM),
        bx = 264,
        y0 = y;
      hs +=
        risco(bx, y + 1, 640, y + 1, 2.6, 0.6, 50 + i, p.o, 0.12) +
        papel(bx, y + 1, lw, 20 * q, 70 + i, p.et, p.claro ? p.t : p.o, 1) +
        txt(n, bx + 6.5 * q, y + 17.4 * q, FE, fs, p.etc, { st: 0.55 });
      let pri = lw + 10;
      if (imp) {
        const X = bx + lw;
        hs +=
          papel(X, y + 1, 14 * q + mM * cw + 3, 20 * q, 90, p.et, p.claro ? p.t : p.o, 1) +
          simb(imp.k === 'imp' ? 'i' : 'p', X + 2, y + 4 * q, 12 * q, p.etc);
        for (let j = 0; j < mM; j++) {
          const on = j < imp.v;
          hs += papel(
            X + 15 * q + j * cw,
            y + 3.6 * q,
            cw - 2.4,
            15 * q,
            100 + j,
            p.claro ? (on ? p.t : 'none') : on ? '#ffffff' : '#00000066',
            p.claro ? p.t : p.et,
            0.8,
          );
          th += Z(`${imp.k}:${j + 1}`, X + 14 * q + j * cw, y - 2, cw, 24 * q);
        }
        pri += 14 * q + mM * cw + 6;
      }
      if (pri > w - 90) pri = 0;
      const R: Tr = {
          fam: AS,
          famB: AS,
          wB: 800,
          stB: 0,
          up: true,
          fs: 13.6 * q,
          lh: 17.2 * q,
          c: p.t,
          cB: p.claro ? p.t : p.o,
          nB: p.claro ? '#ffffff' : '#000000',
          max: w,
          pri,
        },
        tg = etiq(h),
        r = rico(
          tg && !imp && !h.id.startsWith('rit_') ? `*${tg}.* ${h.x}` : h.x,
          bx + 1,
          y + (pri ? 21 : 36) * q,
          R,
        );
      hs += r.svg;
      y += (pri ? 21 : 36) * q + r.h + (q < 0.97 ? 6 : 14) * q;
      th = Z(`hab:${h.id}`, bx, y0, w, y - y0 - 6) + th;
    });
    if (y < 668) break;
  }
  a += hs;
  t += th;
  if (s.pav)
    a +=
      papel(532, 240, 108, 18, 44, p.t, p.t, 1) +
      txt('DADO DE PAVOR', 586, 253.6, AS, 12.5, p.k, { a: 'middle', w: 800 });
  const ar = arruma(s.vis, 2, mk, a, t);
  return {
    w: W2,
    h: H2,
    c: [
      moldura2(p, false, s.vis.semM),
      retrato(
        s.img,
        830,
        4,
        750,
        s.vis.rec || (p.claro ? '#ffffff' : '#d8260c'),
        2,
        p.claro,
        W2,
        H2,
        s.vis.sem,
        p.o,
      ),
      ar.a,
    ],
    toque: Z('img', 690, 10, 300, 735) + ar.t,
  };
}
export function verso2(s: S): Folha {
  const p = cor2(s),
    nm = nome2(s.nome || 'Sem nome', 364, 97, 260, p.t, nfDe(s, 'phi'));
  let a = nm.s,
    t = '';
  const R = (fs: number, max: number, pri = 0): Tr => ({
      fam: AS,
      famB: AS,
      wB: 800,
      stB: 0,
      up: true,
      fs,
      lh: fs * 1.24,
      c: p.t,
      cB: p.claro ? p.t : p.o,
      nB: p.dn,
      max,
      pri,
    }),
    rx = Math.max(518, nm.x + 20),
    r0 = rico(s.resumo, rx, 60, R(11.4, 830 - rx));
  a += r0.svg;
  if (s.idade) a += rico(`*Idade* ${s.idade}`, rx, 62 + r0.h + 2, R(11.4, 300)).svg;
  t += Z('costas', 200, 40, 640, 66);
  a +=
    risco(92, 114, 487, 114, 0.8, 4.4, 21, p.o, 0.1) +
    `<path d="${astro(504, 114, 12, 4, 0.3)}" fill="${p.o}"/>` +
    risco(523, 114, 640, 114, 4.2, 2, 22, p.o, 0.1);
  const nR = s.rel.length,
    hR = medeRel(nR, 519, 200, 0.56).h,
    yR = 648 - Math.max(74, hR) - 56,
    pec = !s.secT && !s.secX && !('ac' in s),
    tem = pec || !!(s.secT || s.secX),
    sT = pec ? 'Os pecados dos agentes' : s.secT,
    sX = pec ? PECADO : s.secX,
    nL = tem ? Math.min(6, Math.max(pec ? 4 : 0, s.secL.length)) : 0,
    hL = nL * 25.4 + (pec ? 15 : 0),
    sec = (y: number, f: number) => {
      const T0 = sT || 'Seu segredo',
        w = mede(T0, DN, f * 1.18, 700) + 5;
      return (
        txt(T0, 91, y, DN, f * 1.18, p.claro ? p.t : p.o, { w: 700 }) +
        rico(sX, 91, y, R(f, 520, w)).svg
      );
    },
    hSec = (f: number) =>
      rico(sX, 91, 0, R(f, 520, mede(sT || 'Seu segredo', DN, f * 1.18, 700) + 5)).h;
  let f = 14.6;
  const alt = (z: number) =>
    rico(s.hist, 91, 0, R(z, 516, s.nome ? mede(s.nome.toUpperCase(), DN, z, 700) + 5 : 0)).h *
      1.02 +
    (tem ? hSec(Math.min(12, z)) + 30 + hL : 0);
  while (f > 7.5 && 148 + alt(f) > yR - 8) f -= 0.4;
  const pr = s.nome && s.hist ? mede(s.nome.toUpperCase(), DN, f, 700) + 5 : 0;
  if (s.hist) a += txt(s.nome.toUpperCase(), 91, 148, DN, f, p.claro ? p.t : p.o, { w: 700 });
  const h = rico(s.hist, 91, 148, { ...R(f, 516, pr), lh: f * 1.32 });
  a += h.svg;
  let y = 148 + h.h + 8;
  t += Z('costas', 85, 130, 530, Math.max(60, h.h + 10));
  if (tem) {
    const g = Math.min(12, f);
    a += sec(y + 2, g);
    y += hSec(g) + 6;
    if (pec) {
      a += fx(txt('SEU PECADO', 91, y + 9, AS, 12.5, p.claro ? p.t : p.o, { w: 800 }));
      y += 15;
    }
    for (let i = 0; i < nL; i++)
      a +=
        fx(tira(91, y + i * 25.4, 516, 22, 200 + i, p.claro, p.t)) +
        txt(
          s.secL[i] ?? '',
          98,
          y + i * 25.4 + 15.5,
          AS,
          cabe(s.secL[i] ?? '', AS, 14, 500, 500),
          fixo.some ? p.t : '#000000',
          { w: 500 },
        );
    t += Z('costas', 85, y - 60, 530, hL + 60);
  }
  const E = mede('RELAÇÕES', FE, 17) * 1.04 + 13;
  a +=
    pfx(91, yR + 12, E, 22, 240, p.et, p.claro ? p.t : p.o, 1) +
    fx(txt('RELAÇÕES', 97, yR + 29.4, FE, 17, p.etc, { st: 0.55 })) +
    risco(91 + E, yR + 33, 610, yR + 33, 2.4, 0.8, 241, p.o, 0.12);
  {
    const g = relG(
      s.rel,
      {
        ti: AS,
        tw: 800,
        up: true,
        c: p.claro ? p.t : p.o,
        t: p.t,
        k: p.k,
        pip: 'l',
        R: (z, m) => ({ ...R(z, m), lh: z * 1.16 }),
      },
      92,
      yR + 44,
      516,
      200,
      0.56,
    );
    a += g.a;
    t += g.t;
  }
  if (!nR) t += Z('costas', 85, yR + 8, 530, 60);
  const EQ = mede('EQUIPAMENTO', FE, 18) * 1.04 + 12;
  a +=
    pfx(647, 92, EQ, 22, 250, p.et, p.claro ? p.t : p.o, 1) +
    fx(txt('EQUIPAMENTO', 653, 109.5, FE, 18, p.etc, { st: 0.55 })) +
    saco(647 + EQ + 7, 95, 17, p.o) +
    txt('ESPAÇOS', 647 + EQ + 29, 107, AS, 12, p.t, { w: 800 }) +
    txt(`${carga(s)}/${s.cap}`, 916, 107, AS, 13, carga(s) > s.cap ? p.o : p.t, {
      w: 800,
      a: 'end',
    }) +
    txt('Você pode carregar até', 647, 133, AS, 12, p.t, { w: 500 }) +
    `<path d="M769 126v24" stroke="${p.o}" stroke-width="1.300"/>` +
    txt(String(s.cap), 776, 133, AS, 12.5, p.t, { w: 800 }) +
    saco(791, 123, 12, p.o) +
    txt('sem penalidades', 805, 133, AS, 12, p.t, { w: 500 }) +
    txt(String(s.cap * 2), 776, 149, AS, 12.5, p.t, { w: 800 }) +
    saco(791, 139, 12, p.o) +
    txt('LENTO', 805, 149, AS, 12, p.t, { w: 800 }) +
    txt('ITEM', 647, 168, AS, 8.5, p.t, { w: 500 }) +
    txt('ESPAÇOS', 915, 168, AS, 8, p.t, { a: 'end', w: 500 });
  const n = Math.max(s.it.some((q) => q.x) ? 10 : 20, s.it.length),
    lh = 502 / n,
    gr = lh > 34,
    ci = fixo.some ? p.t : '#1a120a';
  for (let i = 0; i < n; i++) {
    const z = 172 + i * lh,
      it = s.it[i];
    a += fx(
      tira(647, z, 232, lh - 3.2, 300 + i, p.claro, p.t) +
        tira(883, z, 33, lh - 3.2, 340 + i, p.claro, p.t),
    );
    if (it?.u) a += retr(it.u, 875 - lh + 5, z + 1, lh - 5.4, p.o, p.k, it.n);
    if (it && gr) {
      const wt = it.u ? 222 - lh : 216,
        ds = (z9: number): Tr => ({ ...R(z9, wt), c: ci, cB: ci, lh: z9 * 1.1 });
      let f9 = 12.4;
      while (f9 > 8.5 && rico(it.x || ' ', 0, 0, ds(f9)).n > 2) f9 -= 0.3;
      a +=
        txt(it.n, 653, z + (it.x ? 14.5 : lh * 0.6), AS, cabe(it.n, AS, 15.5, wt, 800), ci, {
          w: 800,
        }) + (it.x ? rico(it.x, 653, z + 15 + f9, ds(f9)).svg : '');
    } else if (it)
      a += txt(
        it.n,
        653,
        z + lh * 0.62,
        AS,
        cabe(it.n, AS, Math.min(13.5, lh * 0.56), 216, 500),
        ci,
        { w: 500 },
      );
    if (it)
      a +=
        '' +
        txt(
          String(it.e),
          900.5,
          z + lh * 0.64,
          AS,
          Math.min(14, lh * 0.58),
          fixo.some ? p.t : '#000000',
          { a: 'middle', w: 800 },
        );
  }
  if (!s.vis.semM && !('ac' in s))
    a += fx(
      mascara(88, 648, 42, p.claro ? p.t : p.o, p.k) +
        txt('A NOITE DO', 137, 663, FE, 13.5, p.claro ? p.t : p.o, { st: 0.4, ls: 0.06 }) +
        txt('KRAMPUS', 136, 685, FE, 26, p.claro ? p.t : p.o, { st: 1, ls: 0.02 }),
    );
  t += Z('itens', 642, 88, 280, 590);
  return { w: W2, h: H2, c: [moldura2(p, true, s.vis.semM), a], toque: t };
}
const PECADO =
  'Escreva algo ruim que essa pessoa já fez. Não precisa ser crime nem coisa grande: basta pesar na consciência quando ela lembra. Só quem tem *3 pontos* de relação com ela sabe.';
/** Máscara de chifres e sinos, desenhada aqui. */
const mascara = (x: number, y: number, s: number, c: string, k: string) =>
  `<g transform="translate(${x} ${y}) scale(${s / 100})"><path d="M34 40C20 36 8 22 12 2C18 14 28 18 40 24L50 20L60 24C72 18 82 14 88 2C92 22 80 36 66 40L68 56L58 82L50 96L42 82L32 56z" fill="${c}"/><path d="M37 46L47 52L45 57L38 53zM63 46L53 52L55 57L62 53zM44 70h12l-3 5h-6z" fill="${k}"/><path d="M14 30l3 8M86 30l-3 8M17 40a6 7 0 1 0 .1 0M83 40a6 7 0 1 0 .1 0" stroke="${c}" stroke-width="3" fill="${c}"/></g>`;
export const saco = (x: number, y: number, s: number, c: string) =>
  `<path transform="translate(${x} ${y}) scale(${s / 100})" fill-rule="evenodd" d="M28 6L70 2Q80 4 78 16L66 26Q98 46 94 74Q90 98 52 98Q8 98 6 70Q6 44 36 28L24 16ZM32 34L72 24L74 32L34 42ZM30 60L64 52L66 62L32 70Z" fill="${c}"/>`;
/* ================= criatura ================= */
export function folhaC(c: C): Folha {
  const p = cor1(c);
  let a = '',
    t = '';
  const nome = (c.nome || 'SEM NOME').toUpperCase(),
    nf = nfDe(c, 'gup'),
    fs = cabeA(nome, 107, 700, nf),
    nw = medeA(nome, fs, nf);
  a += alto(nome, 130, 172, fs, p.c, { ls: 0.01, st: 1.5 }, nf);
  t += Z('nome', 120, 84, nw + 20, 92);
  const e = etq1((c.cat || 'Criatura').toUpperCase(), 130, 206, 46, 2, p, 26, { px: 16 });
  a += e.svg;
  let x = 130 + e.w + 14;
  a +=
    `<circle cx="${x}" cy="233" r="4.200" fill="${p.c}"/>` +
    txt(nomeEl(c).toUpperCase(), x + 16, 240, O, 23, p.t, { st: 0.5 });
  t += Z('id', 120, 200, 460, 56);
  a += `<rect x="130" y="186" width="${Math.max(620, nw + 200)}" height="2.400" fill="url(#fl2)"/>`;
  const R = (f: number, max: number, lh = 1.2): Tr => ({
    fam: O,
    famB: O,
    wB: 400,
    stB: 0.7,
    fs: f,
    lh: f * lh,
    c: p.t,
    cB: p.c,
    cD: p.d,
    nB: p.n,
    max,
  });
  /* PV */ const pvY = 292;
  a +=
    rasgo(130, pvY - 32, 67, 45, 4, p.c) +
    txt('PV', 164, pvY, O, 29, p.e, { a: 'middle', st: 2 }) +
    txt(String(c.pv), 208, pvY, O, 32, p.t, { st: 0.4 });
  let bx = 214 + mede(String(c.pv), O, 32);
  if (c.pv !== c.pvM) {
    a += txt(`/${c.pvM}`, bx, pvY, O, 19, p.t, { o: 0.6 });
    bx += mede(`/${c.pvM}`, O, 19) + 4;
  }
  const bw = Math.min(250, 470 - bx + 130),
    pk = Math.max(0, c.pv / c.pvM);
  a += `<path d="M${bx + 9} ${pvY - 30}L${bx + 4} ${pvY + 9}" stroke="${p.c}" stroke-width="2"/><path d="M${bx + 18} ${pvY - 23}h${bw}l-3 24h${-bw}z" fill="none" stroke="${p.t}" stroke-opacity=".4" stroke-width="1.500"/><path d="M${bx + 18} ${pvY - 23}h${(bw * pk).toFixed(1)}l-3 24h${(-bw * pk).toFixed(1)}z" fill="${p.t}"/>`;
  t += Z('pv', 124, pvY - 36, 480, 54);
  {
    const ex = [c.pdM ? `PD ${c.pd}` : '', c.rd ? `RD ${c.rd}` : ''].filter(Boolean).join('   ');
    if (ex) a += txt(ex, bx + bw + 24, pvY - 3, O, 23, p.c, { st: 0.6 });
  }
  /* atributos */ const ay = 372;
  AT.forEach(([k, n], i) => {
    const z = ay + i * 56,
      r = [2.5, 0, -2.5][i],
      X = 300 + [18, 0, -14][i];
    const nn = nAt(c, k).toUpperCase();
    void n;
    a +=
      alto(nn, X, z, cabeA(nn, 55, 170), p.t, { a: 'end', r }) +
      dado(atT(c, k), X + 32, z - 16, 42, p.d, p.n);
    t += Z(`at:${k}`, X - 170, z - 44, 230, 54);
  });
  /* perícias */ const PL = perDe(c).filter((q) => q.d > 4);
  a +=
    rasgo(149, 534, 155, 47, 0, p.c) +
    txt('PERÍCIAS', 167, 573, O, 28, p.e, { st: 1.4 }) +
    '<rect x="156" y="579.500" width="336" height="2.200" fill="url(#fl2)"/>';
  const ph = Math.min(28.7, 500 / Math.max(1, PL.length));
  PL.forEach((q, i) => {
    const y = 606 + i * ph;
    a +=
      txt(
        q.n.toUpperCase(),
        325,
        y + 6.5,
        DT,
        cabe(q.n.toUpperCase(), DT, 20 * Math.min(1, ph / 26), 204),
        p.t,
        { a: 'end' },
      ) +
      dado(q.d, 350, y, 25 * Math.min(1, ph / 26), p.d, p.n) +
      `<path d="M366 ${y}h14M373 ${y - 7}v14" stroke="${p.c}" stroke-width="1.700"/>` +
      dado(atT(c, q.a), 397, y, 17.5, p.d, p.n) +
      txt(nAt(c, q.a).toUpperCase(), 414, y + 5, O, 14.5, p.c);
    t += Z(`per:${q.k}`, 110, y - ph / 2, 372, ph);
  });
  if (!PL.length) t += Z('pericias', 149, 530, 340, 90);
  /* lado direito */ let q = 1,
    hs = '',
    th = '';
  for (; q > 0.42; q -= 0.04) {
    hs = '';
    th = '';
    let y = 96,
      X = 930;
    const bl = (n: string, tx: string, act: string, v: number, sel?: string) => {
      const H = 42 * q,
        E = etq1(n.toUpperCase(), X, y, H, v, p, 25.5 * q, { px: 11 * q, by: H * 0.84 });
      hs += `<rect x="${X}" y="${y + H - 1}" width="580" height="2" fill="url(#fl2)"/>` + E.svg;
      let ex = X + E.w + 12;
      if (sel) {
        const k = perK(c, sel);
        hs +=
          dado(k.d, ex + 12, y + H * 0.6, 24 * q, p.d, p.n) +
          dado(atT(c, k.a), ex + 38 * q, y + H * 0.6, 17 * q, p.d, p.n) +
          txt(k.n.toUpperCase(), ex + 54 * q, y + H * 0.76, O, 15 * q, p.c);
      }
      const r = rico(tx, X + 13, y + H + 25 * q, R(19.5 * q, 1500 - X - 13));
      hs += r.svg;
      const y0 = y;
      y += H + 25 * q + r.h + 12 * q;
      th += Z(act, X - 4, y0, 580, y - y0 - 6);
    };
    if (c.desc) {
      const r = rico(c.desc, 930, y + 20, R(19 * q, 575));
      hs += `<g opacity=".82">${r.svg}</g>`;
      th += Z('id', 926, y, 580, r.h + 10);
      y += r.h + 20 * q;
    }
    const es = c.est.filter(Boolean);
    if (es.length)
      bl(
        'Estratégia',
        c.est
          .map((z, i) => (z ? `*Rodada ${i + 1}.* ${z}` : ''))
          .filter(Boolean)
          .join('\n'),
        'est',
        1,
      );
    for (const z of c.ac) bl(z.n || 'Ação', z.x, `ac:${z.id}`, 3, z.t || undefined);
    for (const z of c.hab) bl(z.n || 'Habilidade', z.x, `hab:${z.id}`, 1);
    if (c.en) bl(nomeEn(c), c.en, 'en', 0);
    if (y < 1118) break;
  }
  a += hs;
  t += th;
  return {
    w: 1600,
    h: 1193,
    c: [
      fundo1(p, c.vis.claro),
      c.vis.semM ? '' : moldura1(p),
      retrato(c.img, 700, 210, 985, c.vis.rec || p.c, 1, c.vis.claro, 1600, 1193, c.vis.sem, p.c),
      a,
    ],
    toque: Z('img', 560, 270, 330, 900) + t,
  };
}
/** Letras para os textos corridos. */
export const FTX: Record<string, [string, string]> = {
  ale: ['Alegreya Sans', 'Alegreya'],
  bar: ['Barlow', 'Barlow'],
  bel: ['Belleza', 'Belleza'],
  spe: ['Special Elite', 'Máquina'],
  fell: ['IM Fell English', 'Livro velho'],
  mes: ['El Messiri', 'Messiri'],
  vt: ['VT323', 'Tela'],
};
/** Põe a imagem de fundo que a pessoa escolheu, embaixo da moldura e dos textos. */
function poeFundo(f: F, q: Folha): Folha {
  const v = f.vis;
  if (!q.c[0].includes(MF)) return q;
  const ce = cenaDe(f);
  if (ce) {
    const pg = f.t === 'c' && v.l === 5 && q.h > 1900,
      z = v.claro ? '#f4efe4' : v.fun || '#050404',
      im = `<defs><linearGradient id="cng"><stop offset=".42" stop-color="${z}" stop-opacity="0"/><stop offset=".56" stop-color="${z}" stop-opacity=".7"/><stop offset="1" stop-color="${z}" stop-opacity=".5"/></linearGradient><radialGradient id="cnr"><stop stop-color="${z}" stop-opacity=".62"/><stop offset=".55" stop-color="${z}" stop-opacity=".4"/><stop offset="1" stop-color="${z}" stop-opacity="0"/></radialGradient></defs><image href="${CENAS[ce][2]}" width="${q.w}" height="${q.h}" preserveAspectRatio="${pg ? 'xMinYMid' : 'xMidYMid'} slice"/><rect width="${q.w}" height="${q.h}" fill="${pg ? 'url(#cng)' : z}" opacity="${pg ? 1 : v.claro ? 0.8 : 0.5}"/>${pg ? `<ellipse cx="${q.w * 0.25}" cy="${q.h * 0.52}" rx="${q.w * 0.38}" ry="${q.h * 0.42}" fill="url(#cnr)"/>` : ''}`;
    return { ...q, c: [q.c[0].replace(MF, im), ...q.c.slice(1)] };
  }
  const k = v.fun || (v.claro ? '#f4efe4' : '#060505'),
    im = v.fi
      ? `<defs><filter id="ufb" filterUnits="userSpaceOnUse" x="-60" y="-60" width="${q.w + 120}" height="${q.h + 120}"><feGaussianBlur stdDeviation="${v.fb}"/></filter></defs><image href="${v.fi}" x="-30" y="-30" width="${q.w + 60}" height="${q.h + 60}" preserveAspectRatio="xMidYMid slice"${v.fb ? ' filter="url(#ufb)"' : ''}/><rect width="${q.w}" height="${q.h}" fill="${k}" opacity="${v.fe / 100}"/>`
      : '';
  return { ...q, c: [q.c[0].replace(MF, im), ...q.c.slice(1)] };
}
/** Desenha a ficha certa. A criatura usa as mesmas folhas dos jogadores, ou uma página só dela. */
/** O símbolo do elemento na folha da criatura. Atrás dela, ou num canto livre quando a figura fica dentro de uma moldura. */
const CANTO: Record<number, [number, number, number]> = {
  8: [0.383, 0.92, 0.085],
  9: [0.44, 0.9, 0.075],
  16: [0.935, 0.165, 0.055],
  10: [0.185, 0.345, 0.12],
  4: [0.13, 0.86, 0.1],
  18: [0.865, 0.4, 0.13],
};
const selaE = (f: F, l: Lado, q0: Folha): Folha => {
  const q = sela1(f, l, q0);
  if (f.t !== 'c' || l !== 'frente' || !f.el2 || f.el2 === f.ele || !achaE(f.el2)) return q;
  const k = CANTO[f.vis.l],
    s = k ? q.w * k[2] * 0.62 : 0,
    c = [...q.c];
  if (k)
    c.splice(
      c.length - 1,
      0,
      seloF(
        f.el2,
        q.w * k[0] - q.w * k[2] * 0.78 * (k[0] > 0.5 ? 1 : -1),
        q.h * k[1],
        s,
        corE(f.el2),
        3,
        0.9,
      ),
    );
  return { ...q, c };
};
const sela1 = (f: F, l: Lado, q: Folha): Folha => {
  if (f.t !== 'c' || l !== 'frente' || f.vis.l === 11 || !achaE(f.ele)) return q;
  if (f.vis.l === 5) {
    const g = f.gr ? ESC[f.gr - 1] : null;
    return {
      ...q,
      c: [
        q.c[0],
        g || f.nv || f.el2
          ? txt(
              [g ? `${g.n} ${g.r}` : '', f.nv ? `Nível ${f.nv}` : '', f.el2 ? nomeEl(f) : '']
                .filter(Boolean)
                .join(', '),
              q.w / 2,
              q.h * 0.929,
              cenaDe(f) ? NF[CENAS[cenaDe(f)][3]][0] : 'IM Fell English SC',
              34,
              cenaDe(f) ? mix(corF(f), '#ffffff', 0.3) : corF(f),
              { a: 'middle' },
            )
          : '',
        ...q.c.slice(1),
      ],
    };
  }
  const k = CANTO[f.vis.l];
  if (k)
    return {
      ...q,
      c: [
        ...q.c.slice(0, -1),
        seloF(f.ele, q.w * k[0], q.h * k[1], q.w * k[2], corF(f), 3, 0.9),
        q.c[q.c.length - 1],
      ],
    };
  return q;
};
/** Perícia inventada da criatura, com explicação, vira um bloco na folha. */
/** O objeto anômalo leva para a folha o símbolo do elemento e o que ele cobra. */
const comAn = (f: F): F =>
  f.it.some((q) => q.el || q.cu)
    ? ({
        ...f,
        it: f.it.map((q) => {
          const u = q.u || (q.el ? selImg(q.el) : '');
          return {
            ...q,
            x: q.cu ? `${q.x.replace(/[.\s]+$/, '')}.${' *Cobra:* '}${q.cu}` : q.x,
            ...(u ? { u } : {}),
          };
        }),
      } as F)
    : f;
const comPx = (f: F): F => {
  const l = f.t === 'c' ? f.px.filter((q) => q.x && q.n) : [];
  return l.length
    ? ({
        ...f,
        hab: [
          ...f.hab,
          ...l.map((q) => ({
            id: 'px_' + q.id,
            n: q.n,
            x: `[${q.d}]+[${atT(f, q.a)}] ${q.x}`,
            t: 'Perícia',
          })),
        ],
      } as F)
    : f;
};
/** Os símbolos que a pessoa colou, por cima de tudo. */
const lumi = (c: string) => {
  const m = c.match(/^#([0-9a-f]{6})$/i);
  if (!m) return 200;
  const n = parseInt(m[1], 16);
  return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
};
const marcaR = (f: F, q: Folha): Folha => {
  if (!f.rit?.length || !q.toque.includes('hab:rit_')) return q;
  let o = '';
  let c = q.c;
  const e = Math.max(0.55, Math.min(1, q.w / 1600)) * 0.9;
  for (const r of f.rit) {
    const m = q.toque.match(new RegExp(`<rect[^>]*data-a="hab:rit_${r.id}"[^>]*>`));
    if (!m) continue;
    const at = (k: string) => Number(m[0].match(new RegExp(`\\s${k}="(-?[\\d.]+)"`))?.[1] ?? 0),
      i = m.index!,
      g = q.toque.lastIndexOf('<g transform="', i),
      tr =
        g >= 0 && q.toque.lastIndexOf('</g>', i) < g
          ? q.toque.slice(g + 14, q.toque.indexOf('"', g + 14))
          : '',
      k = achaEl(r.e)?.c ?? '#cf9a26',
      x = at('x') - 9 * e,
      y = at('y') + 17 * e,
      h = at('height'),
      n = r.n || 'Ritual',
      ne = [n, n.toUpperCase()].map((z) => z.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
    o += `<g${tr ? ` transform="${tr}"` : ''}><path d="M${x} ${y + 15 * e}V${Math.max(y + 20 * e, y + h - 26 * e)}" stroke="${k}" stroke-width="${3 * e}" stroke-linecap="round" opacity=".8"/><circle cx="${x}" cy="${y}" r="${15 * e}" fill="#080606" stroke="${k}" stroke-width="${2 * e}"/>${seloF(r.e, x, y, 22 * e, k, 5)}</g>`;
    if (f.vis.l !== 1 && f.vis.l !== 6)
      c = c.map((s) =>
        s.replace(/<text\b[^>]*>[^<]*<\/text>/g, (w) => {
          const b = w.slice(w.indexOf('>') + 1, -7);
          if (!ne.includes(b.replace(/^&gt; /, ''))) return w;
          return w
            .replace(/ stroke="#[0-9a-f]{3,8}"/i, (z) =>
              lumi(z.slice(9, -1)) > 110 ? ` stroke="${mix(k, '#ffffff', 0.35)}"` : z,
            )
            .replace(
              /fill="(#[0-9a-f]{3,8})"/i,
              (_, z) =>
                `fill="${lumi(z) > 110 ? mix(k, '#ffffff', 0.5) : mix(k, '#000000', 0.62)}"`,
            );
        }),
      );
  }
  return o ? { ...q, c: [...c, o] } : q;
};
const cola = (f: F, l: Lado, q0: Folha): Folha => {
  const q = marcaR(f, q0),
    s = (f.sim ?? []).filter((z) => (l === 'frente' && !z.v) || (l === 'costas' && z.v));
  return s.length
    ? {
        ...q,
        c: [
          ...q.c,
          s
            .map((z) => {
              const d = dSimb(z.k)?.d;
              if (!d) return '';
              const cl =
                parseInt(z.c.slice(1, 3), 16) * 0.3 +
                  parseInt(z.c.slice(3, 5), 16) * 0.59 +
                  parseInt(z.c.slice(5, 7), 16) * 0.11 >
                130
                  ? '#0b0705'
                  : '#ffffff';
              return `<g transform="translate(${z.x} ${z.y}) rotate(${z.r}) scale(${z.z / 24})">${z.f ? `<circle r="17" fill="${z.f === 2 ? z.c : '#000'}" fill-opacity="${z.f === 2 ? 1 : 0.55}" stroke="${z.c}" stroke-width="1.4"/>` : ''}<path transform="translate(-12 -12)" d="${d}" fill="none" stroke="${z.f === 2 ? cl : z.c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle class="bq" data-b="sim_${z.id}" r="17" fill="#000" fill-opacity="0"/></g>`;
            })
            .join(''),
        ],
      }
    : q;
};
export function folhaDe(f0: F, l0: Lado): Folha {
  const f: F = comAn(
    comPx(
      f0.t === 'c' && (f0.gr || f0.nv)
        ? {
            ...f0,
            cat: [
              f0.cat,
              f0.gr ? `${ESC[f0.gr - 1].n} ${ESC[f0.gr - 1].r}` : '',
              f0.nv && SO_MON.includes(f0.vis.l) && f0.vis.l !== 15 ? `nível ${f0.nv}` : '',
            ]
              .filter(Boolean)
              .join(', '),
          }
        : f0,
    ),
  );
  const l: Lado =
    l0 === 'mais' && f.vis.l !== 15 ? 'costas' : l0[0] === 'p' && f.vis.l === 15 ? 'frente' : l0;
  const bg = l === 'costas' ? f.vis.bgv : f.vis.bg;
  fixo.some = !!bg && f.vis.semE;
  fixo.rd = f.t === 'c';
  fixo.bri = f.vis.bri;
  fixo.tom = f.vis.tom;
  fixo.tam = f.vis.tam / 100;
  fixo.ft = FTX[f.vis.ft]?.[0] ?? '';
  const q = selaE(
    f,
    l,
    poeFundo(
      f,
      enfeita(f, desenha(f.vis.brd ? ({ ...f, vis: { ...f.vis, semM: true } } as F) : f, l)),
    ),
  );
  fixo.some = false;
  fixo.tam = 1;
  fixo.ft = '';
  if (!bg) return cola(f, l, q);
  const c = [...q.c],
    d = c[0].startsWith('<defs>') ? c[0].slice(0, c[0].indexOf('</defs>') + 7) : '';
  c[0] = `${d}<image href="${bg}" width="${q.w}" height="${q.h}" preserveAspectRatio="none"/>`;
  if (d) c[1] = '';
  return cola(f, l, { ...q, c });
}
function desenha(f: F, l: Lado): Folha {
  if (f.t === 'c' && l === 'costas' && f.vis.l !== 15 && f.img.ver)
    f = { ...f, img: { ...f.img, ...f.img.ver } };
  if (f.t === 'c') {
    if (f.vis.l === 15) return (l === 'mais' ? chefe3 : l === 'costas' ? chefe2 : chefe1)(f);
    if (l === 'frente' && f.vis.l === 4) return folhaC(f);
    if (l === 'frente' && f.vis.l === 5) return folhaL(f);
    const mo = (FM1[f.vis.l] ?? FM2[f.vis.l]) as ((c: C) => Folha) | undefined;
    if (mo && l === 'frente') return mo(f);
    const q = mo ? (f.vis.l > 15 ? verso2M : versoM)(comoS(f), f.vis.l) : folhaS(comoS(f), l);
    return {
      ...q,
      toque: q.toque
        .replace(/data-a="hab:(est|en)"/g, 'data-a="$1"')
        .replace(/data-a="hab:ac_/g, 'data-a="ac:'),
    };
  }
  return folhaS(f, l);
}
const NV: Record<number, [(s: S) => Folha, (s: S) => Folha]> = {
  7: [folha7, verso7],
  14: [folha14, verso14],
  13: [folha13, verso13],
  19: [folha19, verso19],
};
const folhaS = (s: S, l: Lado): Folha => {
  const pg = paginas(s),
    i =
      l === 'costas'
        ? 0
        : Math.min(pg.length - 1, l === 'frente' || l === 'mais' ? 0 : Number(l[1]) - 1);
  return folhaS1({ ...s, hab: pg[i] ?? [] }, l === 'costas' ? 'costas' : 'frente');
};
const folhaS1 = (s: S, l: Lado): Folha =>
  s.vis.l in NV
    ? NV[s.vis.l][l === 'costas' ? 1 : 0](s)
    : s.vis.l === 6
      ? l === 'costas'
        ? verso6(s)
        : folha6(s)
      : s.vis.l === 3 || s.vis.l === 5
        ? l === 'costas'
          ? verso3(s)
          : folha3(s)
        : s.vis.l === 2
          ? l === 'costas'
            ? verso2(s)
            : folha2(s)
          : l === 'costas'
            ? verso1(s)
            : folha1(s);
export const FONTES: [string, number][] = [
  [O, 400],
  [NM, 700],
  [DT, 400],
  ['Krona One', 400],
  [DN, 700],
  [FE, 400],
  [AS, 400],
  [AS, 500],
  [AS, 800],
  ['IM Fell English SC', 400],
  ['Alegreya Sans SC', 900],
  ['Alegreya Sans SC', 700],
  ['Barlow', 400],
  ['Barlow', 700],
  ['Cinzel', 400],
  ['Shippori Mincho', 700],
  ['Shippori Mincho', 800],
  ['El Messiri', 600],
  ['El Messiri', 700],
  ['Ultra', 400],
  ['VT323', 400],
  ['IM Fell English', 400],
  ['UnifrakturCook', 700],
  ['Metamorphous', 400],
];
