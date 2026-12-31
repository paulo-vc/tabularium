/* A folha da Vigília: pedra escura, trança celta gasta e letra comida pelo tempo. */
import { AT, type Ak } from './base';
import {
  atT,
  carga,
  corF,
  ehImp,
  etiq,
  nomeEn,
  nAt,
  nBar,
  perDe,
  perK,
  type C,
  type F,
  type S,
} from './tipos';
import { medeRel, relG } from './relac';
import { CENAS, cenaDe } from './cenas';
import {
  NF,
  Z,
  saco,
  arruma,
  barDe,
  esp,
  lum,
  mix,
  nfDe,
  retrato,
  type Folha,
  type Mk,
} from './folhas';
import {
  MF,
  astro,
  cabe,
  caracol,
  dado,
  fixo,
  fx,
  mede,
  pip,
  rico,
  rnd,
  txt,
  type T,
  type Tr,
} from './traco';
import { itensG } from './motor';
import { seloF } from './selos';
const W = 2000,
  H = 1490,
  LB = 'Alegreya Sans SC',
  TX = 'Barlow',
  FN = 'Cinzel',
  AN = 'IM Fell English SC';
interface P3 {
  b: string;
  m: string;
  d: string;
  n: string;
  t: string;
  k: string;
  a: string;
  claro: boolean;
}
const cor3 = (f: F): P3 => {
  const l = f.vis.claro,
    b = corF(f),
    d = f.vis.dad || b;
  return {
    b,
    m: f.vis.mol || (l ? '#2a2a28' : '#e6dcdd'),
    d,
    n: lum(d) < 0.32 ? '#ffffff' : '#0b0d0d',
    t: f.vis.let || (l ? '#15140f' : '#ffffff'),
    k: f.vis.fun || (l ? '#efece2' : '#04080b'),
    a: l ? '#5c594e' : '#a3a89f',
    claro: l,
  };
};
/* ---------- pedra ---------- */
function pedra(p: P3, w: number, h: number) {
  const r = rnd(913),
    v = p.claro ? mix(p.k, '#8c8a78', 0.28) : mix(p.k, '#4b7d75', 0.62),
    e = p.claro ? '#ffffff' : '#000000';
  let s = `<defs><radialGradient id="p0"><stop stop-color="${v}" stop-opacity=".62"/><stop offset="1" stop-color="${v}" stop-opacity="0"/></radialGradient><radialGradient id="p1"><stop stop-color="${e}" stop-opacity=".85"/><stop offset=".55" stop-color="${e}" stop-opacity=".5"/><stop offset="1" stop-color="${e}" stop-opacity="0"/></radialGradient><linearGradient id="p2" x2="0" y2="1"><stop offset=".45" stop-color="${v}" stop-opacity="0"/><stop offset="1" stop-color="${v}" stop-opacity=".55"/></linearGradient></defs><rect width="${w}" height="${h}" fill="${p.k}"/><rect width="${w}" height="${h}" fill="url(#p2)"/>`;
  for (let i = 0; i < 46; i++) {
    const x = r() * w,
      y = r() * h,
      a = 60 + r() * 260,
      b = 30 + r() * 130;
    s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${a.toFixed(0)}" ry="${b.toFixed(0)}" fill="url(#p0)" opacity="${(0.16 + r() * 0.42).toFixed(2)}" transform="rotate(${(r() * 70 - 35).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  for (const [x, y, a, b] of [
    [w * 0.3, h * 0.22, w * 0.42, h * 0.3],
    [w * 0.12, h * 0.62, w * 0.24, h * 0.34],
    [w * 0.55, h * 0.5, w * 0.3, h * 0.26],
  ])
    s += `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="url(#p1)"/>`;
  let c = '',
    q = '',
    g = '';
  for (let i = 0; i < 420; i++) {
    const x = r() * w,
      y = r() * h,
      l = 6 + r() * r() * 90,
      an = -0.9 + r() * 0.7;
    c += `M${x.toFixed(0)} ${y.toFixed(0)}q${(Math.cos(an) * l * 0.5 + r() * 6).toFixed(0)} ${(Math.sin(an) * l * 0.5).toFixed(0)} ${(Math.cos(an) * l).toFixed(0)} ${(Math.sin(an) * l).toFixed(0)}`;
  }
  for (let i = 0; i < 380; i++) {
    const x = r() * w,
      y = r() * h,
      z = 0.6 + r() * r() * 2.4;
    q += `M${x.toFixed(0)} ${y.toFixed(0)}h${z.toFixed(1)}v${z.toFixed(1)}h${(-z).toFixed(1)}z`;
  }
  for (let i = 0; i < 26; i++) {
    let x = r() * w,
      y = r() * h;
    g += `M${x.toFixed(0)} ${y.toFixed(0)}`;
    for (let j = 0; j < 7; j++) {
      x += (r() - 0.45) * 60;
      y += 14 + r() * 40;
      g += `L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
  }
  return (
    s +
    `<path d="${c}" fill="none" stroke="${v}" stroke-opacity=".5" stroke-width="1.300"/><path d="${g}" fill="none" stroke="${e}" stroke-opacity=".34" stroke-width="3" stroke-linejoin="round"/><path d="${q}" fill="${p.claro ? '#6b685c' : '#b9d0ca'}" opacity=".42"/>`
  );
}
/** Máscara de desgaste: tudo que passa por ela fica comido. */
function gasto(id: string, w: number, h: number, n: number, s: number, g: number) {
  const r = rnd(s);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = r() * h,
      a = (0.8 + r() * r() * 6.5) * g,
      b = (0.6 + r() * 1.8) * g,
      k = (r() - 0.5) * a;
    d +=
      r() > 0.5
        ? `M${x.toFixed(0)} ${y.toFixed(0)}l${a.toFixed(1)} ${k.toFixed(1)}l${(b * 0.6).toFixed(1)} ${b.toFixed(1)}l${(-a).toFixed(1)} ${(-k * 0.6).toFixed(1)}z`
        : `M${x.toFixed(0)} ${y.toFixed(0)}l${b.toFixed(1)} ${(-a * 0.4).toFixed(1)}l${b.toFixed(1)} ${(a * 0.7).toFixed(1)}z`;
  }
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><path d="${d}" fill="#000"/></mask>`;
}
/* ---------- trança ---------- */
/** Três fios que se cruzam. (x, y) é o meio da ponta esquerda. */
export function tranca(
  x: number,
  y: number,
  w: number,
  a: number,
  L: number,
  t: number,
  c: string,
  bg: string,
  o = 1,
) {
  const ci: string[] = [],
    ba: string[] = [],
    n = Math.ceil((w / L) * 4) + 5;
  for (let f = 0; f < 3; f++)
    for (let i = -4; i < n; i++) {
      const t0 = (i * Math.PI) / 2,
        pts: string[] = [];
      for (let j = 0; j <= 6; j++) {
        const th = t0 + (j / 6) * (Math.PI / 2),
          px = ((th - (f * 2 * Math.PI) / 3) / (2 * Math.PI)) * L;
        if (px < -0.5 || px > w + 0.5) continue;
        pts.push(`${(x + px).toFixed(1)} ${(y + a * Math.sin(th)).toFixed(1)}`);
      }
      if (pts.length > 1) (((i % 2) + 2) % 2 ? ba : ci).push('M' + pts.join('L'));
    }
  const E = (d: string[], cor: string, l: number, cap = 'butt') =>
    `<path d="${d.join('')}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  return `<g opacity="${o}">${E(ba, c, t, 'round')}${E(ci, bg, t * 2.1)}${E(ci, c, t, 'round')}</g>`;
}
/** Faixa de título: duas linhas em cima, duas embaixo, trança no meio e o texto por cima. */
function faixa(
  t: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fs: number,
  p: P3,
  o: { r?: number; ax?: number; an?: 'start' | 'middle' | 'end'; md?: string } = {},
) {
  const c = mix(p.b, p.k, 0.34),
    e = h * 0.055,
    l = (yy: number, a: number, b: number, s: number) =>
      `<path d="M${x + a} ${(y + yy).toFixed(1)}H${x + w - b}" stroke="${c}" stroke-width="${s.toFixed(1)}"/>`,
    tx = x + (o.ax ?? 14);
  return `<g${o.r ? ` transform="rotate(${o.r} ${x + w / 2} ${y + h / 2})"` : ''}><g mask="url(#gs)">${l(e, 3, 9, e * 1.3)}${l(h * 0.17, 0, 2, e * 0.8)}${tranca(x + 4, y + h / 2, w - 8, h * 0.25, h * 1.75, h * 0.085, c, p.k)}${l(h * 0.83, 5, 0, e * 0.8)}${l(h * 0.95, 0, 7, e * 1.3)}</g>${txt(t, tx, y + h * 0.69, LB, fs, p.k, { w: 900, a: o.an, st: fs * 0.13, o: 0.6 })}${txt(t, tx, y + h * 0.69, LB, fs, p.t, { w: 900, a: o.an })}</g>`;
}
/** Medalhão de três caracóis. */
export function medalha(x: number, y: number, r: number, c: string, bg: string) {
  let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="${bg}" fill-opacity=".7"/><circle cx="${x}" cy="${y}" r="${(r * 0.95).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${(r * 0.085).toFixed(1)}"/>`;
  let d = '';
  for (let i = 0; i < 3; i++) {
    const a = -1.5708 + (i * 2 * Math.PI) / 3,
      cx = x + Math.cos(a) * r * 0.47,
      cy = y + Math.sin(a) * r * 0.47,
      q = r * 0.36;
    d += caracol(
      cx + Math.cos(a + 1.9) * q,
      cy + Math.sin(a + 1.9) * q,
      q,
      a + 1.9,
      1.7,
      r * 0.1,
      1,
    );
    const b = a + Math.PI / 3;
    d += `M${(x + Math.cos(b) * r * 0.86).toFixed(1)} ${(y + Math.sin(b) * r * 0.86).toFixed(1)}L${(x + Math.cos(b - 0.3) * r * 0.55).toFixed(1)} ${(y + Math.sin(b - 0.3) * r * 0.55).toFixed(1)}L${(x + Math.cos(b + 0.3) * r * 0.55).toFixed(1)} ${(y + Math.sin(b + 0.3) * r * 0.55).toFixed(1)}Z`;
  }
  return s + `<path d="${d}" fill="${c}"/>`;
}
/** Pincelada: grossa no meio, some nas pontas. */
export function pincel(x: number, y: number, w: number, s: number, c: string, sm = 5) {
  const r = rnd(sm * 71 + 3),
    n = 46,
    a: string[] = [],
    b: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      h =
        s *
        (0.12 + 0.88 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.06)) ** 0.7) *
        (0.72 + r() * 0.5) *
        0.5,
      yy = y + (r() - 0.5) * s * 0.35,
      hh = Number.isFinite(h) ? h : s * 0.06;
    a.push(`${(x + w * t).toFixed(1)} ${(yy - hh).toFixed(1)}`);
    b.unshift(`${(x + w * t).toFixed(1)} ${(yy + hh).toFixed(1)}`);
  }
  return `<path d="M${a.join('L')}L${b.join('L')}Z" fill="${c}"/>`;
}
/** Moldura: linhas gastas nos quatro lados, trança em dois cantos. */
function moldura3(p: P3, w: number, h: number) {
  const c = p.m,
    X = 47,
    Y = 50,
    R = w - 53,
    B = h - 50;
  const L = (a: number, b: number, q: number, d: number, s: number, o = 1) =>
    `<path d="M${a} ${b}L${q} ${d}" stroke="${c}" stroke-width="${s}" opacity="${o}"/>`;
  const T0 = (x: number, y: number, l: number, inv: boolean) => {
    const id = inv ? 'ma' : 'mb';
    return `<g mask="url(#${id})">${tranca(x, y, l, 17, 172, 6, c, p.k)}</g>`;
  };
  return `<defs><linearGradient id="ga"><stop stop-color="#000"/><stop offset=".55" stop-color="#999"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="gb"><stop stop-color="#fff"/><stop offset=".45" stop-color="#aaa"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="ma" maskUnits="userSpaceOnUse" x="${R - 720}" y="0" width="760" height="120"><rect x="${R - 720}" width="720" height="120" fill="url(#ga)"/></mask><mask id="mb" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect x="${X}" y="0" width="430" height="130" fill="url(#gb)" opacity=".8"/><rect x="${X}" y="${B - 70}" width="640" height="120" fill="url(#gb)"/></mask></defs><g mask="url(#gg)" fill="none">${L(X, Y + 3, R, Y + 3, 5)}${L(X + 90, Y + 24, R - 430, Y + 24, 3, 0.75)}${L(R - 470, Y + 43, R, Y + 43, 6)}${L(X, Y + 30, X + 330, Y + 30, 4, 0.8)}${T0(R - 700, Y + 22, 700, true)}${T0(X + 3, Y + 17, 400, false)}${L(X + 6, Y, X + 6, B, 13)}${L(X + 25, Y + 38, X + 25, B - 60, 4, 0.8)}${L(X + 33, Y + 60, X + 33, B - 90, 2, 0.6)}${L(R - 6, Y, R - 6, B, 13)}${L(R - 27, Y + 48, R - 27, B - 30, 3.5, 0.8)}${L(R - 35, Y + 48, R - 35, B - 50, 2, 0.6)}${L(X, B - 2, R, B - 2, 8)}${L(X + 600, B - 22, R - 30, B - 22, 4, 0.8)}${L(X, B - 42, X + 370, B - 42, 4)}${L(X + 60, B - 50, X + 300, B - 50, 2, 0.7)}${T0(X + 3, B - 22, 620, false)}</g>`;
}
const defs = (w: number, h: number) =>
  `<defs>${gasto('gs', w, h, 8200, 41, 1.05)}${gasto('gg', w, h, 9000, 77, 1.7)}${gasto('gn', w, h, 3000, 19, 0.95)}</defs>`;
/** O fundo é pesado de montar, então fica guardado. */
const feito = new Map<string, string>(),
  chao = (p: P3, w: number, h: number) => {
    const k = `${p.k}|${p.claro}|${w}`;
    let v = feito.get(k);
    if (!v) {
      if (feito.size > 5) feito.clear();
      v = defs(w, h) + pedra(p, w, h) + MF;
      feito.set(k, v);
    }
    return v;
  };
const TXT = (p: P3, fs: number, max: number, lh = 1.262): Tr => ({
  fam: TX,
  famB: TX,
  wB: 700,
  stB: 0,
  fs,
  lh: fs * lh,
  c: p.t,
  cB: p.t,
  cD: p.d,
  nB: p.n,
  max,
});
/** Nome: a primeira palavra gasta e grande, o resto menor. */
function nome3(f: F, x: number, y: number, p: P3, fs: number, max: number) {
  const [a, ...b] = (f.nome || 'Sem Nome').split(' '),
    nf = nfDe(f, 'fell'),
    sc = nf[0].endsWith('SC'),
    A = sc ? a : a.toUpperCase(),
    z = nf === NF.fell ? 1 : 0.86,
    B = b.join(' ');
  let q = fs * z,
    wa = 0,
    wb = 0;
  const m = () => {
    wa = mede(A, nf[0], q, nf[1]) * nf[2] + q * 0.03;
    wb = B ? mede(B, LB, q * 0.47, 700) + q * 0.14 : 0;
  };
  m();
  if (wa + wb > max) {
    q *= max / (wa + wb);
    m();
  }
  const o: T = { w: nf[1], sx: nf[2], st: nf === NF.fell ? q * 0.024 : 0 };
  return {
    w: wa + wb,
    s: `<g mask="url(#gn)">${txt(A, x, y, nf[0], q, p.t, o)}</g>${B ? txt(B, x + wa + q * 0.1, y, LB, q * 0.47, p.t, { w: 700 }) : ''}`,
  };
}
const cabeca = (s: F, p: P3, perf: string, oc: string, y: number) => {
  let a = '',
    t = '';
  const P = perf.toUpperCase(),
    O = oc.toUpperCase(),
    wp = mede(P, LB, 38, 900) + 52,
    wo = O ? mede(O, LB, 27, 900) + 34 : 0,
    wn = s.nv ? mede('NÍVEL', LB, 27, 900) + 34 + 118 : 0,
    max = 1520 - wp - wo - wn,
    n = nome3(s, 0, y, p, 128, max),
    tot = n.w + 30 + wp + 12 + wo + wn;
  let x = Math.max(190, Math.min(s.t === 'a' ? 470 : 470, 1690 - tot));
  a += `<g transform="translate(${x} 0)">${n.s.replace('mask="url(#gn)"', `mask="url(#gn)"`)}</g>`;
  t += Z('nome', x, y - 95, n.w, 104);
  x += n.w + 24;
  const x0 = x;
  a += faixa(P, x, y - 53, wp, 56, 38, p, { ax: 24 });
  x += wp + 14;
  const pt = (q: string) => {
    a +=
      `<circle cx="${x + 6}" cy="${y - 23}" r="4.500" fill="none" stroke="${p.t}" stroke-width="2.600"/>` +
      txt(q, x + 22, y - 14, LB, 27, p.t, { w: 900 });
    x += 22 + mede(q, LB, 27, 900) + 12;
  };
  if (O) pt(O);
  if (s.nv) {
    pt('NÍVEL');
    a +=
      `<g mask="url(#gs)">${medalha(x + 56, y - 25, 46, mix(p.b, p.k, 0.25), p.k)}</g>` +
      txt(String(s.nv), x + 56, y - 1, LB, 70, p.k, { w: 900, a: 'middle', st: 9, o: 0.6 }) +
      txt(String(s.nv), x + 56, y - 1, LB, 70, p.t, { w: 900, a: 'middle' });
  }
  t += Z('id', x0, y - 70, Math.max(120, x + (s.nv ? 108 : 0) - x0), 92);
  a += fx(`<g mask="url(#gs)">${pincel(322, y + 38, 1352, 11, p.m, 9)}</g>`);
  return { a, t };
};
/* ================= frente ================= */
export function folha3(s: S): Folha {
  const p = cor3(s),
    hd = cabeca(s, p, s.perf, s.voc || s.ocup, 219);
  let a = hd.a,
    t = hd.t;
  const mk: Mk = [['cab', 0, 0]],
    K = (k: string) => mk.push([k, a.length, t.length]);
  /* atributos */ K('atr');
  a += fx(
    faixa('ATRIBUTOS', 203, 376, 294, 64, 41, p, { r: 4, an: 'end', ax: 270 }) +
      `<path d="M531 317L487 414L516 521" fill="none" stroke="${mix(p.b, p.k, 0.3)}" stroke-width="2.600"/>`,
  );
  const AP: [Ak, number, number, number, number, number][] = [
    ['f', 757, 371, 3.5, 803, 355],
    ['m', 723, 440, -2, 764, 423],
    ['e', 742, 513, -3.5, 787, 493],
  ];
  a += fx(
    `<g mask="url(#gn)">${AP.map(([k, x, y, r]) => {
      const n = nAt(s, k);
      return txt(n, x, y, AN, cabe(n, AN, 76, { f: 200, m: 176, e: 206 }[k]), p.t, {
        a: 'end',
        r,
        st: 1.8,
      });
    }).join('')}</g>`,
  );
  for (const [k, x, y, , dx, dy] of AP) {
    a +=
      dado(atT(s, k), dx, dy, 56, p.d, p.n) +
      (s.tmp[k]
        ? txt(s.tmp[k] > 0 ? `+${s.tmp[k]}` : `−${-s.tmp[k]}`, dx + 36, dy + 9, LB, 27, p.t, {
            w: 900,
          })
        : '');
    t += Z(`at:${k}`, x - 200, y - 58, dx + 40 - x + 200, 68);
  }
  /* pv e pd */ K('bar');
  const bar = (k: 'pv' | 'pd', y: number) => {
    const v = s[k],
      m = k === 'pv' ? s.pvM : s.pdM,
      n = nBar(s, k),
      x = 924;
    a +=
      fx(
        faixa(n, x, y - 28, 108, 56, cabe(n, LB, 40, 62, 900), p, { ax: 14 }) +
          `<g mask="url(#gs)">${medalha(1039, y, 45, mix(p.b, p.k, 0.25), p.k)}</g>`,
      ) +
      txt(String(v), 1040, y + 19, LB, v > 99 ? 44 : 58, p.k, {
        a: 'middle',
        w: 700,
        st: 9,
        o: 0.6,
      }) +
      txt(String(v), 1040, y + 19, LB, v > 99 ? 44 : 58, p.t, { a: 'middle', w: 700 });
    if (v !== m) a += txt(`de ${m}`, 1040, y + 63, LB, 21, p.a, { a: 'middle', w: 700 });
    t += Z(k, x, y - 46, 164, 92);
    const X = 1108;
    if (m > 72) {
      a += `<path d="M${X} ${y - 16}h200l-6 34h-200z" fill="none" stroke="${p.t}" stroke-opacity=".45" stroke-width="2"/><path d="M${X} ${y - 16}h${((200 * v) / m).toFixed(1)}l-6 34h${((-200 * v) / m).toFixed(1)}z" fill="${p.t}"/>`;
      t += Z(k, X, y - 24, 210, 50);
      return;
    }
    const ln = m > 36 ? 4 : 3,
      por = Math.ceil(m / ln),
      st = Math.min(29, 222 / por),
      q = Math.min(18, st * 0.62),
      pl = ln === 4 ? 24 : 30;
    for (let i = 0; i < m; i++) {
      const l = Math.floor(i / por),
        c = i % por,
        qx = X + c * st - l * 4,
        qy = y + (l - (ln - 1) / 2) * pl + c * 0.6;
      a += pip(s.vis.pip, qx, qy, q, i < v, p.t, 1.6);
      t += Z(`${k}:${i + 1}`, qx - st / 2, qy - pl / 2, st, pl);
    }
  };
  bar('pv', 363);
  if (s.pdM) bar('pd', 492);
  if (s.pa)
    a += txt(
      `${fixo.rd ? 'Redução de dano' : 'Armadura'} ${s.pa}`,
      924,
      s.pdM ? 566 : 446,
      LB,
      27,
      p.t,
      { w: 700 },
    );
  /* perícias */ K('per');
  const L = perDe(s),
    s0 = Math.min(35.9, 715 / Math.max(1, L.length)),
    e = Math.min(1, s0 / 32),
    st = s0 * esp(s);
  a += fx(faixa('PERÍCIAS', 206, 564, 230, 55, 38, p, { ax: 115, an: 'middle' }));
  L.forEach((q, i) => {
    const y = 657 + i * st,
      n = q.n.toUpperCase();
    a +=
      fx(txt(n, 350, y + 9.5 * e, LB, cabe(n, LB, 32.5 * e, 262, 900), p.t, { a: 'end', w: 900 })) +
      dado(q.d, 379, y, 32 * e, p.d, p.n) +
      fx(
        `<path d="M402 ${y}h17M410.500 ${y - 8.5 * e}v${17 * e}" stroke="${p.a}" stroke-width="2"/>`,
      ) +
      dado(atT(s, q.a), 440, y, 22 * e, p.d, p.n) +
      fx(
        txt(nAt(s, q.a).toUpperCase(), 461, y + 8 * e, FN, 23 * e, mix(p.a, p.t, 0.7), { st: 0.5 }),
      );
    t += Z(`per:${q.k}`, 90, y - st / 2, 450, st);
  });
  if (!L.length) t += Z('pericias', 200, 560, 300, 120);
  /* habilidades */ K('hab');
  const eq = s.it
      .filter((q) => q.n)
      .map((q) => `*${q.n}*${q.x ? ` (${q.x})` : ''}`)
      .join(', '),
    hl = [
      ...s.hab.map((h) => ({
        id: `hab:${h.id}`,
        n: h.n || 'Habilidade',
        x: h.x,
        tg: etiq(h),
        b: barDe(s, h),
      })),
      ...(eq ? [{ id: 'itens', n: 'Equipamento', x: eq + '.', tg: '', b: null }] : []),
    ];
  let hs = '',
    th = '',
    tb = '';
  for (let q = 1; q > 0.42; q -= 0.04) {
    hs = '';
    th = '';
    tb = '';
    let y = 586;
    hl.forEach((h) => {
      const n = h.n.toUpperCase(),
        F0 = 38 * q,
        hh = 50 * q,
        tw = Math.min(520, mede(n, LB, F0, 900)),
        fs = cabe(n, LB, F0, 520, 900),
        w = tw + 34 * q,
        y0 = y;
      hs += faixa(n, 597, y, w, hh, fs, p, { ax: 14 * q });
      let ex = 597 + w + 8;
      if (h.b) {
        const c = Math.min(46 * q, (700 - w) / h.b.m),
          W0 = h.b.m * c + 12 * q;
        hs += `<rect x="${ex}" y="${y + hh * 0.12}" width="${W0}" height="${hh * 0.76}" rx="${7 * q}" fill="${p.k}" stroke="${mix(p.b, p.k, 0.34)}" stroke-width="2"/>`;
        for (let j = 0; j < h.b.m; j++) {
          const on = j < h.b.v;
          hs += `<rect x="${ex + 6 * q + j * c + 2}" y="${y + hh * 0.24}" width="${c - 4}" height="${hh * 0.52}" rx="${5 * q}" fill="${on ? p.t : 'none'}" stroke="${on ? p.t : p.a}" stroke-opacity="${on ? 1 : 0.6}" stroke-width="1.800"/>`;
          tb += Z(`${h.b.k}:${j + 1}`, ex + 6 * q + j * c, y - 4, c, hh + 8);
        }
        ex += W0 + 8;
      }
      if (h.tg) hs += txt(h.tg.toUpperCase(), ex + 4, y + hh * 0.66, FN, 19 * q, p.a);
      const r = rico(h.x, 598, y + hh + 31 * q, TXT(p, 26.6 * q, 726));
      hs += r.svg;
      y += hh + 31 * q + r.h + 14 * q;
      th += Z(h.id, 590, y0, 740, y - y0 - 12 * q);
    });
    if (y < 1400) break;
  }
  a += hs;
  t += th + tb;
  if (s.pav) a += faixa('DADO DE PAVOR', 1060, 1368, 280, 50, 33, p, { ax: 140, an: 'middle' });
  const ar = arruma(s.vis, 3, mk, a, t);
  return {
    w: W,
    h: H,
    c: [
      chao(p, W, H),
      s.vis.semM ? '' : moldura3(p, W, H),
      retrato(s.img, 1690, 288, 1215, s.vis.rec || '#a9dce6', 3, p.claro, W, H, s.vis.sem, p.b),
      ar.a,
    ],
    toque: Z('img', 1370, 290, 580, 1130) + ar.t,
  };
}
/* ================= costas ================= */
export function verso3(s: S): Folha {
  const p = cor3(s);
  let a = '',
    t = '';
  const n = nome3(s, 0, 214, p, 118, 700);
  a += `<g transform="translate(150 0)">${n.s}</g>`;
  const rx = 150 + n.w + 40;
  if (s.resumo) {
    let f = 25;
    while (f > 14 && rico(s.resumo, 0, 0, TXT(p, f, 1120 - rx > 260 ? 1120 - rx : 300)).h > 100)
      f -= 1;
    a += rico(s.resumo, rx, 140, TXT(p, f, Math.max(300, 1120 - rx))).svg;
  }
  if (s.idade) a += txt(`Idade ${s.idade}`, 152, 288, LB, 28, p.a, { w: 700 });
  t += Z('costas', 140, 100, 980, 200) + '';
  a += fx(`<g mask="url(#gs)">${pincel(150, 246, 1000, 10, p.m, 4)}</g>`);
  const nr = s.rel.length,
    hR = medeRel(nr, 990, 460, 1.1).h,
    yR = 1384 - Math.max(60, nr ? hR : 0) - 74,
    tem = !!(s.secT || s.secX),
    nl = tem ? Math.min(4, s.secL.length) : 0;
  a += fx(faixa('HISTÓRIA', 150, 318, 236, 52, 38, p, { ax: 18 }));
  let f = 26.6;
  const hS = (z: number) => (tem ? 62 + rico(s.secX, 0, 0, TXT(p, z, 980)).h + nl * 44 : 0),
    alt = (z: number) => rico(s.hist, 0, 0, TXT(p, z, 980)).h + 30;
  while (f > 12 && 400 + alt(f) + hS(Math.min(24, f)) > yR) f -= 0.8;
  const h = rico(s.hist, 152, 408, TXT(p, f, 980));
  a += h.svg;
  let y = 408 + h.h + 8;
  t += Z('costas', 140, 310, 1010, Math.max(90, y - 310));
  if (tem) {
    const T0 = (s.secT || 'Segredo').toUpperCase(),
      y0 = y;
    a += faixa(T0, 150, y, Math.min(900, mede(T0, LB, 34, 900) + 36), 48, 34, p, { ax: 16 });
    const z = rico(s.secX, 152, y + 78, TXT(p, Math.min(24, f), 980));
    a += z.svg;
    y += 70 + z.h;
    for (let i = 0; i < nl; i++) {
      a +=
        `<path d="M152 ${y + 36}H1130" stroke="${p.a}" stroke-opacity=".5" stroke-width="1.600"/>` +
        txt(s.secL[i], 158, y + 28, TX, cabe(s.secL[i], TX, 24, 960), p.t);
      y += 44;
    }
    t += Z('costas', 140, y0, 1010, y - y0);
  }
  a += fx(faixa('RELAÇÕES', 150, yR, 238, 52, 38, p, { ax: 18 }));
  {
    const g = relG(
      s.rel,
      {
        ti: LB,
        tw: 900,
        up: true,
        c: mix(p.a, p.t, 0.4),
        t: p.t,
        k: p.k,
        pip: 'l',
        R: (z, m) => TXT(p, z, m, 1.16),
      },
      152,
      yR + 74,
      990,
      460,
      1.1,
    );
    a += g.a;
    t += g.t;
  }
  if (!nr) {
    a += txt('Ninguém ainda.', 152, yR + 92, TX, 24, p.a);
    t += Z('costas', 140, yR, 1000, 110);
  }
  /* equipamento */ const X = 1230,
    WW = 600;
  a +=
    fx(faixa('EQUIPAMENTO', X, 128, 330, 54, 38, p, { ax: 18 })) +
    saco(X + 336, 140, 28, carga(s) > s.cap ? p.d : p.a) +
    txt(`${carga(s)} de ${s.cap} espaços`, X + WW, 164, LB, 27, carga(s) > s.cap ? p.d : p.a, {
      a: 'end',
      w: 700,
    });
  a += itensG(
    s,
    { c: p.a, k: p.k, t: p.t, d: p.d, n: p.k, b: p.t, ti: LB, tw: 900, tx: TX, bw: 700, ent: 1.16 },
    X,
    206,
    WW,
    1196,
    1.24,
  );
  t += Z('itens', X - 6, 120, WW + 12, 1080);
  const ca: [string, string][] = [
    ['Armadura', String(s.pa)],
    ['Moedas', String(s.pc)],
    ['Carga', String(s.cap)],
  ];
  ca.forEach(([k, v], i) => {
    const cx = X + 100 + i * 200,
      cy = 1286;
    a +=
      `<g mask="url(#gs)">${medalha(cx, cy, 56, mix(p.b, p.k, 0.34), p.k)}</g>` +
      txt(v, cx, cy + 21, LB, v.length > 2 ? 44 : 60, p.k, {
        a: 'middle',
        w: 900,
        st: 10,
        o: 0.6,
      }) +
      txt(v, cx, cy + 21, LB, v.length > 2 ? 44 : 60, p.t, { a: 'middle', w: 900 }) +
      txt(k.toUpperCase(), cx, cy + 88, LB, 25, p.a, { a: 'middle', w: 700 });
  });
  t += Z('itens', X, 1220, WW, 170);
  return { w: W, h: H, c: [chao(p, W, H), s.vis.semM ? '' : moldura3(p, W, H), a], toque: t };
}
/* ================= página do livro ================= */
const PW = 1500,
  PH = 2012;
/** Faixa das criaturas de hoje: losangos e riscos no lugar da trança. */
const elos = (x: number, y: number, w: number, c: string, e = 1) => {
  let d = '';
  const n = Math.max(1, Math.round(w / (46 * e))),
    l = w / n;
  for (let i = 0; i < n; i++) {
    const m = x + l * (i + 0.5),
      h = 19 * e;
    d += `M${m.toFixed(1)} ${y - h}L${(m + h * 0.8).toFixed(1)} ${y}L${m.toFixed(1)} ${y + h}L${(m - h * 0.8).toFixed(1)} ${y}zM${m.toFixed(1)} ${y - h * 0.4}v${h * 0.8}M${(m - l / 2).toFixed(1)} ${y - h * 0.7}l0 ${h * 1.4}`;
  }
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${3.4 * e}"/>`;
};
export function folhaL(c: C): Folha {
  const AL = c.img.u && c.img.w && c.img.h ? Math.min(1500, (770 * c.img.h) / c.img.w) : 1300,
    med = c.modo === 'vigilia',
    p0 = cor3(c),
    p = { ...p0, d: c.vis.dad || p0.t, n: c.vis.dad ? p0.n : p0.claro ? '#ffffff' : '#0b0d0d' },
    X = 776,
    WW = 560;
  let a = '',
    t = '';
  const ce = cenaDe(c),
    nf = nfDe(c, ce ? CENAS[ce][3] : 'fell'),
    N0 = nf[0].endsWith('SC') ? c.nome || 'Sem Nome' : (c.nome || 'Sem Nome').toUpperCase(),
    NM = (c.nome || 'Sem Nome').toUpperCase(),
    nm = (x: number, y: number, fs: number, m: number) => {
      const T1 = nf === NF.fell ? NM : N0,
        f = cabe(T1, nf[0], fs, m / nf[2], nf[1], 0.02),
        w = mede(T1, nf[0], f, nf[1], 0.02) * nf[2];
      return {
        w,
        s: `<g mask="url(#gn)">${txt(T1, x, y, nf[0], f, p.t, { w: nf[1], sx: nf[2], ls: 0.02, st: f * 0.026 })}</g>`,
      };
    };
  const h1 = nm(206, 266, 124, 960);
  a += h1.s;
  t += Z('nome', 200, 160, h1.w + 12, 120);
  const tr = (x: number, w: number) =>
    w < 30
      ? ''
      : `<g mask="url(#gg)">${med ? tranca(x, 230, w, 21, 128, 7, p.b, p.k) : elos(x, 230, w, p.b)}<path d="M${x} 194h${w}M${x} 203h${w}M${x} 257h${w}M${x} 266h${w}" stroke="${p.b}" stroke-width="3.500"/></g>`;
  a += ce
    ? `<g mask="url(#gs)"><path d="M206 304H${PW - 140}" stroke="${p.b}" stroke-width="4"/><path d="M206 314H${206 + h1.w * 0.6}" stroke="${p.b}" stroke-width="2"/></g><path d="M176 304l12 -12l12 12l-12 12z" fill="${p.b}"/>`
    : tr(0, 186) + tr(226 + h1.w, PW - 226 - h1.w);
  let hs = '',
    th = '';
  for (let q = 1; q > 0.4; q -= 0.035) {
    hs = '';
    th = '';
    let y = 350;
    const R = (k = 1): Tr => TXT(p, 25.4 * q * k, WW, 1.3);
    if (c.desc) {
      const fs = 23 * q,
        wd = c.desc.toUpperCase().split(/\s+/);
      let l = '',
        y0 = y;
      const sai = () => {
        hs += `<g transform="translate(${X} ${y.toFixed(1)}) skewX(-9)">${txt(l, 0, 0, TX, fs, p.t, { o: 0.9 })}</g>`;
        y += fs * 1.46;
        l = '';
      };
      for (const w of wd) {
        if (l && mede(`${l} ${w}`, TX, fs) > WW - 8) sai();
        l = l ? `${l} ${w}` : w;
      }
      if (l) sai();
      th += Z('id', X - 8, y0 - fs, WW + 16, y - y0);
      y += 14 * q;
    }
    const es = c.est.filter(Boolean);
    if (es.length) {
      const r = rico(
        c.est
          .map((z, i) =>
            z
              ? `${es.length > 1 ? `*Rodada ${i + 1}.* ` : ''}${z}${/[.!?]$/.test(z) ? '' : '.'}`
              : '',
          )
          .filter(Boolean)
          .join(' '),
        X,
        y + 8 * q,
        R(),
      );
      hs += r.svg;
      th += Z('est', X - 8, y - 20 * q, WW + 16, r.h + 10);
      y += r.h + 14 * q;
    }
    y += 66 * q;
    const sp = c.pvM === 999,
      pvw = sp ? 0 : mede(String(c.pvM), 'IM Fell English SC', 74 * q) + 46 * q,
      h2 = nm(X + 58 * q, y, 74 * q, WW - 70 * q - pvw);
    hs += seloF(c.ele, X + 20 * q, y - 25 * q, 84 * q, p.t, 4) + h2.s;
    const px = X + 58 * q + h2.w + 12 * q;
    if (!sp)
      hs +=
        txt('PV', px, y, LB, 30 * q, p.t, { w: 700 }) +
        `<g mask="url(#gn)">${txt(c.pv === c.pvM ? String(c.pvM) : `${c.pv}/${c.pvM}`, px + 36 * q, y, 'IM Fell English SC', (c.pv === c.pvM ? 74 : 54) * q, p.t, { st: 1.6 })}</g>`;
    th +=
      Z('nome', X, y - 60 * q, h2.w + 60 * q, 74 * q) +
      Z('pv', px - 4, y - 60 * q, 150 * q, 74 * q);
    y += 58 * q;
    let x = X;
    const lar = 126 * q;
    for (const [k] of AT) {
      const n = nAt(c, k).toUpperCase();
      hs +=
        `<g mask="url(#gg)"><path d="M${x} ${y - 17 * q}l${lar} 1l-3 ${33 * q}l${-lar + 6} 2z" fill="${mix(p.b, p.k, 0.3)}"/></g>` +
        txt(n, x + lar / 2, y + 9 * q, LB, cabe(n, LB, 27 * q, lar - 14, 700), '#ffffff', {
          a: 'middle',
          w: 700,
        }) +
        dado(atT(c, k), x + lar + 28 * q, y, 36 * q, p.d, p.n);
      th += Z(`at:${k}`, x, y - 26 * q, lar + 52 * q, 52 * q);
      x += 190 * q;
    }
    y += 48 * q;
    const PL = perDe(c).filter((z) => z.d > 4);
    if (PL.length) {
      const r = rico(
        PL.map((z) => `*${z.n.toUpperCase()}* [${z.d}]`)
          .join(' , ')
          .replace(/ ,/g, ','),
        X,
        y,
        { ...R(0.94), wB: 700 },
      );
      hs += r.svg;
      th += Z('pericias', X - 6, y - 24 * q, WW + 12, r.h + 6);
      y += r.h;
    }
    if (c.pdM || c.rd) {
      hs += txt(
        [
          c.pdM ? `PD ${c.pd === c.pdM ? c.pdM : `${c.pd}/${c.pdM}`}` : '',
          c.rd ? `Redução de dano ${c.rd}` : '',
        ]
          .filter(Boolean)
          .join(', '),
        X,
        y + 2,
        LB,
        27 * q,
        p.t,
        { w: 700 },
      );
      th += Z('pd', X - 6, y - 24 * q, WW, 34 * q);
      y += 34 * q;
    }
    if (c.ac.length) {
      y += 24 * q;
      hs +=
        txt('AÇÕES', X, y, LB, 32 * q, p.t, { w: 900 }) +
        `<g mask="url(#gs)">${pincel(X, y + 16 * q, WW, 5, p.t, 2)}</g>`;
      y += 56 * q;
      for (const z of c.ac) {
        const k = z.t ? perK(c, z.t) : null,
          r = rico(
            `${k ? `*${z.t === 'luta' ? 'CORPO A CORPO' : z.t === 'pont' ? 'À DISTÂNCIA' : k.n.toUpperCase()}.* ` : ''}${k ? z.n || 'Ação' : `*${(z.n || 'Ação').toUpperCase()}.*`} ${k ? `[${k.d}]+[${atT(c, k.a)}] ` : ''}${z.x}`,
            X,
            y,
            R(),
          );
        hs += r.svg;
        th += Z(`ac:${z.id}`, X - 8, y - 26 * q, WW + 16, r.h + 4);
        y += r.h + 7 * q;
      }
      hs += `<g mask="url(#gs)">${pincel(X, y - 4 * q, WW, 5, p.t, 3)}</g>`;
      y += 36 * q;
    }
    for (const z of c.hab) {
      const b = ehImp(z)
          ? { v: c.imp, m: c.impM, k: 'imp' }
          : z.bar
            ? { ...z.bar, k: `bar:${z.id}` }
            : null,
        r = rico(`*${z.n.toUpperCase()}.*${etiq(z) ? ` (${etiq(z)})` : ''} ${z.x}`, X, y, R());
      hs += r.svg;
      th += Z(`hab:${z.id}`, X - 8, y - 26 * q, WW + 16, r.h + 4);
      y += r.h + 2;
      if (b) {
        for (let j = 0; j < b.m; j++) {
          hs += `<rect x="${X + j * 44 * q}" y="${y - 16 * q}" width="${38 * q}" height="${20 * q}" rx="5" fill="${j < b.v ? p.t : 'none'}" stroke="${p.t}" stroke-width="1.600"/>`;
          th += Z(`${b.k}:${j + 1}`, X + j * 44 * q, y - 24 * q, 44 * q, 36 * q);
        }
        y += 36 * q;
      }
      y += 12 * q;
    }
    if (c.en) {
      const r = rico(`*${nomeEn(c).toUpperCase()}.* ${c.en}`, X, y, R());
      hs += r.svg;
      th += Z('en', X - 8, y - 26 * q, WW + 16, r.h + 6);
      y += r.h;
    }
    if (y < 1850) break;
  }
  a += hs;
  t += th;
  a += ce
    ? `<path d="M420 1916H${PW - 420}" stroke="${p.b}" stroke-width="3" opacity=".7"/><path d="M738 1916l12 -12l12 12l-12 12z" fill="${p.b}"/>`
    : `<g mask="url(#gg)" opacity=".5">${med ? tranca(350, 1916, 370, 13, 92, 4.5, p.b, p.k) + tranca(780, 1916, 370, 13, 92, 4.5, p.b, p.k) : elos(350, 1916, 370, p.b, 0.6) + elos(780, 1916, 370, p.b, 0.6)}<path d="M350 1892h370M350 1940h370M780 1892h370M780 1940h370" stroke="${p.b}" stroke-width="2.600"/></g><g mask="url(#gs)">${medalha(750, 1916, 30, p.b, p.k)}</g><path d="${astro(750, 1916, 9)}" fill="${p.t}"/>`;
  return {
    w: PW,
    h: PH,
    c: [
      chao(p, PW, PH),
      ce
        ? ''
        : `<g mask="url(#gg)"><path d="M0 8H${PW}" stroke="${p.a}" stroke-width="22" opacity=".5"/><path d="M0 ${PH - 6}H${PW}" stroke="${p.a}" stroke-width="16" opacity=".4"/></g>`,
      `<defs><linearGradient id="lfd" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="lfm" maskUnits="userSpaceOnUse" x="-200" y="0" width="1900" height="${PH}"><rect x="-200" y="${340 + (1500 - AL) * 0.3 - 60}" width="1900" height="${AL * (c.img.z / 100) + 60}" fill="${c.img.u && c.img.w > c.img.h * 0.7 ? 'url(#lfd)' : '#fff'}"/></mask></defs><g mask="url(#lfm)">` +
        retrato(
          c.img,
          372,
          340 + (1500 - AL) * 0.3,
          AL,
          c.vis.rec || mix(p.b, '#a9dce6', 0.4),
          3,
          p.claro,
          PW,
          PH,
          c.vis.sem || (!c.vis.rec && !!c.img.u),
          p.b,
        ) +
        '</g>',
      a,
    ],
    toque: Z('img', 0, 300, 750, 1560) + t,
  };
}
