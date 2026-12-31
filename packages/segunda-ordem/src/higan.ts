/* Higan: tema próprio, de terror japonês. Lírio-aranha, névoa e raiz vermelha. Tudo desenhado aqui. */
import { AT, type Ak } from './base';
import { atT, corF, etiq, nAt, nBar, perDe, type F, type S } from './tipos';
import { Z, arruma, barDe, esp, lum, mix, nfDe, retrato, type Folha, type Mk } from './folhas';
import { KJ } from './kanji';
import { costasG } from './motor';
import { MF, cabe, dado, fx, mede, pip, rico, rnd, txt, type Tr } from './traco';
const W = 1600,
  H = 1193,
  MI = 'Shippori Mincho',
  TX = 'Alegreya Sans';
interface P6 {
  c: string;
  k: string;
  t: string;
  d: string;
  n: string;
  o: string;
  s: string;
  claro: boolean;
}
const cor6 = (f: F): P6 => {
  const l = f.vis.claro,
    c = corF(f),
    d = f.vis.dad || c;
  return {
    c,
    d,
    n: lum(d) < 0.3 ? '#fff4ea' : '#160405',
    t: f.vis.let || (l ? '#1d1112' : '#f1e7da'),
    k: f.vis.fun || (l ? '#e9e0d3' : '#0b0708'),
    o: f.vis.mol || (l ? '#8f1220' : '#d9cbb8'),
    s: mix(c, l ? '#ffffff' : '#000000', l ? 0.35 : 0.45),
    claro: l,
  };
};
const n1 = (v: number) => v.toFixed(1);
export const kj = (k: string, x: number, y: number, s: number, c: string, o = 1) =>
  `<path transform="translate(${n1(x)} ${n1(y)}) scale(${(s / 100).toFixed(3)})" d="${KJ[k]}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
/** Um traço que afina: vai pela curva e volta com menos largura. */
function lamina(p: number[][], w: (t: number) => number) {
  const a: string[] = [],
    b: string[] = [];
  p.forEach((q, i) => {
    const m = p[Math.min(p.length - 1, i + 1)],
      l = p[Math.max(0, i - 1)],
      dx = m[0] - l[0],
      dy = m[1] - l[1],
      L = Math.hypot(dx, dy) || 1,
      h = w(i / (p.length - 1));
    a.push(`${n1(q[0] - (dy / L) * h)} ${n1(q[1] + (dx / L) * h)}`);
    b.unshift(`${n1(q[0] + (dy / L) * h)} ${n1(q[1] - (dx / L) * h)}`);
  });
  return `M${a.join('L')}L${b.join('L')}z`;
}
/** Uma flor de higanbana vista de lado: seis a oito flores num só talo, cada uma com seis pétalas de fita, onduladas, que enrolam para trás, e estames compridos que sobem. */
const fl0 = new Map<string, string>();
export function lirio(
  x: number,
  y: number,
  s: number,
  seed: number,
  c: string,
  p: { claro: boolean; k: string },
  haste = 0,
  vira = 0,
  longe = false,
) {
  const ch = `${s.toFixed(0)}|${seed}|${c}|${p.k}|${p.claro}|${longe}`;
  let cab = fl0.get(ch);
  if (!cab) {
    if (fl0.size > 90) fl0.clear();
    cab = cabecaF(s, seed, c, p, longe);
    fl0.set(ch, cab);
  }
  let an = '';
  if (haste > 0) {
    const q: number[][] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      q.push([vira * t * t * haste, t * haste]);
    }
    const vd = mix(p.claro ? '#4f6238' : '#33432a', p.k, longe ? 0.6 : p.claro ? 0.1 : 0.28);
    an = `<path d="${lamina(q, (t) => s * (0.026 + 0.012 * t))}" fill="${vd}"/><path d="${lamina(
      q.map(([a, b]) => [a - s * 0.011, b]),
      (t) => s * (0.006 + 0.003 * t),
    )}" fill="${mix(vd, '#ffffff', 0.18)}"/>`;
  }
  return `<g transform="translate(${n1(x)} ${n1(y)})">${an}${cab}</g>`;
}
function cabecaF(
  s: number,
  seed: number,
  c: string,
  p: { claro: boolean; k: string },
  longe: boolean,
) {
  const r = rnd(seed * 71 + 13),
    F = longe ? 6 : 7 + (seed % 2),
    es = mix(c, '#000000', p.claro ? 0.3 : 0.38),
    cl = mix(c, p.claro ? '#ffffff' : '#ff7a62', p.claro ? 0.16 : 0.26),
    li = mix(c, '#1a0004', p.claro ? 0.62 : 0.78),
    lz = mix(c, '#ffd0b8', 0.5);
  let fundo = '',
    frente = '',
    sT = '',
    pT = '',
    junto = '';
  const petala = (
    ox: number,
    oy: number,
    dir: number,
    ab: number,
    L: number,
    W0: number,
    cor: string,
  ) => {
    const q: number[][] = [],
      sg = Math.sign(ab) || (r() > 0.5 ? 1 : -1),
      en = 1.45 + r() * 0.75,
      fo = r() * 6.28;
    let a = dir + ab * 0.62,
      X = ox,
      Y = oy;
    const n = 16;
    for (let i = 0; i <= n; i++) {
      q.push([X, Y]);
      const t = i / n;
      a += sg * en * (0.02 + 0.13 * t * t * 1.35) + (dir < -1.5708 ? -1 : 1) * 0.006;
      const e = (L / n) * (1.1 - 0.35 * t);
      X += Math.cos(a) * e;
      Y += Math.sin(a) * e;
    }
    const larg = (t: number) =>
        W0 *
          Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.9)), 0.8) *
          (1 + 0.24 * Math.sin(t * 30 + fo)) +
        W0 * 0.06,
      d = lamina(q, larg);
    if (longe) {
      junto += d;
      return '';
    }
    const mid = lamina(q.slice(1, 14), (t) => W0 * 0.13 * (1 - t));
    return `<path d="${d}" fill="${cor}" stroke="${li}" stroke-width="${n1(Math.max(0.5, s * 0.0075))}" stroke-linejoin="round"/><path d="${mid}" fill="${lz}" opacity=".6"/>`;
  };
  for (let f = 0; f < F; f++) {
    const u = F > 1 ? f / (F - 1) : 0.5,
      dir = -Math.PI * (0.02 + 0.96 * u) + (r() - 0.5) * 0.16,
      tras = f % 2 === 0,
      ox = Math.cos(dir) * s * 0.17,
      oy = Math.sin(dir) * s * 0.13 - s * 0.02;
    let z = `<path d="${lamina(
      [
        [0, 0],
        [ox * 0.6, oy * 0.7],
        [ox, oy],
      ],
      () => s * 0.018,
    )}" fill="${longe ? c : es}"/>`;
    if (longe)
      junto += lamina(
        [
          [0, 0],
          [ox, oy],
        ],
        () => s * 0.016,
      );
    const ab = [-1.5, 1.5, -0.95, 0.95, -0.4, 0.45];
    ab.forEach((q, i) => {
      z += petala(
        ox,
        oy,
        dir,
        q + (r() - 0.5) * 0.24,
        s * (0.72 + r() * 0.2),
        s * (longe ? 0.036 : 0.036),
        i < 2 ? es : i < 4 ? (tras ? mix(c, es, 0.5) : c) : tras ? c : cl,
      );
    });
    for (let i = 0; i < (longe ? 3 : 5); i++) {
      const q: number[][] = [],
        L = s * (1.08 + r() * 0.3),
        a0 = dir + (i / 4 - 0.5) * 0.5;
      let a = a0,
        X = ox,
        Y = oy;
      const alvo = -1.5708 + (Math.cos(a0) > 0 ? -0.1 : 0.1) * 1.5;
      for (let j = 0; j <= 12; j++) {
        q.push([X, Y]);
        const t = j / 12;
        a += (alvo - a) * 0.085 * t * (Math.abs(Math.cos(a0)) + 0.15);
        X += Math.cos(a) * (L / 12);
        Y += Math.sin(a) * (L / 12);
      }
      const e = q[12];
      sT += lamina(q, (t) => s * 0.0075 * (1.2 - t * 0.5));
      pT += `<ellipse cx="${n1(e[0])}" cy="${n1(e[1])}" rx="${n1(s * 0.026)}" ry="${n1(s * 0.0115)}" transform="rotate(${n1((a * 180) / Math.PI + 90 + (r() - 0.5) * 50)} ${n1(e[0])} ${n1(e[1])})"/>`;
    }
    if (tras) fundo += z;
    else frente += z;
  }
  return longe
    ? `<path d="${sT}${junto}" fill="${c}"/>`
    : `${fundo}<path d="${sT}" fill="${mix(c, '#ff9c84', 0.34)}"/>${frente}<g fill="${mix(c, '#ffe0b0', 0.72)}">${pT}</g>`;
}
/** Pétalas soltas no vento. */
const soltas = (p: P6, n: number, s: number, x0: number, y0: number, w: number, h: number) => {
  const r = rnd(s * 17 + 2);
  let o = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * w,
      y = y0 + r() * h,
      L = 14 + r() * 26,
      g = r() * 6.283,
      q: number[][] = [];
    let a = g,
      X = x,
      Y = y;
    for (let j = 0; j <= 8; j++) {
      q.push([X, Y]);
      a += 0.05 + 0.028 * j;
      X += Math.cos(a) * (L / 8);
      Y += Math.sin(a) * (L / 8);
    }
    o += `<path d="${lamina(q, (t) => L * 0.085 * Math.sin(Math.PI * Math.min(1, t + 0.06)) + 0.3)}" fill="${mix(p.c, i % 3 ? p.k : '#ff8a70', i % 3 ? 0.12 + r() * 0.35 : 0.2)}"/>`;
  }
  return o;
};
/** Montanhas e torii sumindo na névoa. */
const longe6 = (p: P6, cx: number, base: number, w: number, s: number) => {
  const nv = p.claro ? '#ffffff' : mix(p.k, '#c9a4a4', 0.42),
    M = (y: number, am: number, sd: number, cor: string) => {
      const q = rnd(sd);
      let d = `M${cx - w} ${base + 460}`;
      for (let i = 0; i <= 26; i++) {
        const x = cx - w + (i / 26) * w * 2;
        d += `L${n1(x)} ${n1(y - Math.abs(Math.sin(i * 0.42 + sd)) * am - q() * am * 0.28)}`;
      }
      return `<path d="${d}L${cx + w} ${base + 460}z" fill="${cor}"/>`;
    },
    T = (x: number, y: number, h: number, cor: string) => {
      const l = h * 0.5,
        e = h * 0.07;
      return `<g fill="${cor}"><path d="M${n1(x - l * 0.72)} ${n1(y)}L${n1(x - l * 0.62)} ${n1(y - h * 0.9)}h${n1(e * 1.1)}L${n1(x - l * 0.72 + e * 1.4)} ${n1(y)}zM${n1(x + l * 0.72)} ${n1(y)}L${n1(x + l * 0.62)} ${n1(y - h * 0.9)}h${n1(-e * 1.1)}L${n1(x + l * 0.72 - e * 1.4)} ${n1(y)}z"/><path d="M${n1(x - l * 1.12)} ${n1(y - h * 1.04)}Q${n1(x)} ${n1(y - h * 0.93)} ${n1(x + l * 1.12)} ${n1(y - h * 1.04)}L${n1(x + l * 1.04)} ${n1(y - h * 0.9)}Q${n1(x)} ${n1(y - h * 0.83)} ${n1(x - l * 1.04)} ${n1(y - h * 0.9)}z"/><path d="M${n1(x - l * 0.86)} ${n1(y - h * 0.72)}h${n1(l * 1.72)}v${n1(e * 0.95)}h${n1(-l * 1.72)}zM${n1(x - e * 0.5)} ${n1(y - h * 0.88)}h${n1(e)}v${n1(h * 0.17)}h${n1(-e)}z"/></g>`;
    };
  const x0 = cx - w;
  return `<defs><linearGradient id="hk"><stop stop-color="#000"/><stop offset=".22" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/></linearGradient><mask id="hq" maskUnits="userSpaceOnUse" x="${x0}" y="0" width="${w * 2}" height="${H}"><rect x="${x0}" width="${w * 2}" height="${H}" fill="url(#hk)"/></mask><linearGradient id="hj" x2="0" y2="1"><stop stop-color="${nv}" stop-opacity="0"/><stop offset=".55" stop-color="${nv}" stop-opacity="${p.claro ? 0.75 : 0.42}"/><stop offset="1" stop-color="${nv}" stop-opacity="0"/></linearGradient></defs><g mask="url(#hq)">${M(base - 70, 120, 4 + s, mix(p.k, p.c, p.claro ? 0.2 : 0.24))}<rect x="${cx - w}" y="${base - 150}" width="${w * 2}" height="170" fill="url(#hj)"/>${M(base, 74, 9 + s, mix(p.k, p.c, p.claro ? 0.34 : 0.14))}${T(cx - w * 0.52, base + 96, 170, mix(p.c, p.k, p.claro ? 0.25 : 0.42))}${T(cx - w * 0.33, base + 74, 98, mix(p.c, p.k, p.claro ? 0.45 : 0.6))}${T(cx - w * 0.17, base + 62, 56, mix(p.c, p.k, p.claro ? 0.6 : 0.72))}<rect x="${cx - w}" y="${base}" width="${w * 2}" height="190" fill="url(#hj)"/></g>`;
};
/** Ondas em leque, bem de leve, atrás do texto. */
const ondas = (p: P6, w: number, h: number) => {
  let d = '';
  const R = 46;
  for (let y = 0; y < h / (R / 2) + 1; y++)
    for (let x = 0; x < w / (R * 2) + 1; x++) {
      const cx = x * R * 2 + (y % 2 ? R : 0),
        cy = y * (R / 2) + R;
      for (const q of [1, 0.72, 0.44])
        d += `M${n1(cx - R * q)} ${n1(cy)}a${n1(R * q)} ${n1(R * q)} 0 0 1 ${n1(2 * R * q)} 0`;
    }
  return `<path d="${d}" fill="none" stroke="${p.t}" stroke-opacity="${p.claro ? 0.07 : 0.03}" stroke-width="1.500"/>`;
};
/** Pincelada seca embaixo do nome. */
const pinc = (x: number, y: number, w: number, c: string, s: number) => {
  const r = rnd(s * 29 + 1);
  let o = '';
  for (let i = 0; i < 15; i++) {
    const yy = y + (i - 7) * 1.35,
      a = x + r() * 16,
      b = x + w * (0.55 + r() * 0.45),
      q: number[][] = [];
    for (let j = 0; j <= 9; j++)
      q.push([a + ((b - a) * j) / 9, yy + Math.sin(j * 0.7 + i * 0.2) * 1.6 - j * 0.35]);
    o += lamina(q, (t) => (0.5 + r() * 1.1) * (1 - t * 0.55));
  }
  return `<path d="${o}" fill="${c}"/>`;
};
/** Raiz vermelha que sobe pelos cantos, no lugar da moldura. */
export function raiz(x: number, y: number, g0: number, L: number, w: number, s: number): string {
  const r = rnd(s * 37 + 5);
  let d = '';
  const anda = (x0: number, y0: number, a: number, l: number, e: number, n: number) => {
    const p: number[][] = [[x0, y0]];
    let ax = x0,
      ay = y0,
      q = a;
    const k = Math.max(5, Math.round(l / 24));
    for (let i = 0; i < k; i++) {
      q += (r() - 0.5) * 0.62;
      q += (a - q) * 0.22;
      ax += Math.cos(q) * (l / k);
      ay += Math.sin(q) * (l / k);
      p.push([ax, ay]);
      if (n > 0 && i > 0 && r() > 0.5)
        anda(
          ax,
          ay,
          q + (r() > 0.5 ? 1 : -1) * (0.5 + r() * 0.7),
          l * (0.22 + r() * 0.3) * (1 - (i / k) * 0.4),
          e * (1 - i / k) * 0.62 + 0.4,
          n - 1,
        );
    }
    d += lamina(p, (t) => e * (1 - t * 0.92));
  };
  anda(x, y, g0, L, w, 2);
  return d;
}
const memo = new Map<string, string>();
/** Fundo: papel escuro, sol apagado, chuva e névoa. */
function fundo(p: P6, sol: [number, number, number]) {
  const k = `${p.c}|${p.k}|${p.claro}|${sol}`,
    z = memo.get(k);
  if (z) return z;
  const r = rnd(4021),
    nev = p.claro ? '#ffffff' : mix(p.k, mix(p.c, '#c9a0a0', 0.55), 0.42);
  let ch = '',
    gr = '',
    ne = '',
    bu = '';
  for (let i = 0; i < 170; i++) {
    const x = r() * 1700 - 50,
      y = r() * H,
      l = 30 + r() * 110;
    ch += `M${x.toFixed(0)} ${y.toFixed(0)}l${(-l * 0.12).toFixed(1)} ${l.toFixed(0)}`;
  }
  for (let i = 0; i < 520; i++) {
    const x = r() * W,
      y = r() * H,
      a = r() * 9 + 1;
    gr += `M${x.toFixed(0)} ${y.toFixed(0)}l${(a * (r() - 0.5) * 2).toFixed(1)} ${(a * (r() - 0.5)).toFixed(1)}`;
  }
  for (let i = 0; i < 15; i++)
    ne += `<ellipse cx="${(r() * W).toFixed(0)}" cy="${(H * (0.42 + r() * 0.6)).toFixed(0)}" rx="${(260 + r() * 380).toFixed(0)}" ry="${(40 + r() * 90).toFixed(0)}" fill="url(#hn)" opacity="${(0.08 + r() * 0.17).toFixed(2)}"/>`;
  for (let i = 0; i < 74; i++) {
    const a = r() * 6.283,
      q = sol[2] * (0.72 + r() * 0.34),
      b = 4 + r() * r() * 24;
    bu += `M${(sol[0] + Math.cos(a) * q).toFixed(0)} ${(sol[1] + Math.sin(a) * q).toFixed(0)}l${(b * (r() - 0.3)).toFixed(0)} ${(b * 0.12).toFixed(0)}l${(b * 0.5).toFixed(0)} ${(b * 0.16).toFixed(0)}l${(-b * 1.1).toFixed(0)} ${(b * 0.1).toFixed(0)}z`;
  }
  const o = `<defs><radialGradient id="hv" cx=".5" cy=".45" r=".78"><stop stop-color="${mix(p.k, p.claro ? '#ffffff' : mix(p.c, '#3a1a20', 0.6), p.claro ? 0.5 : 0.3)}"/><stop offset=".6" stop-color="${mix(p.k, p.claro ? '#ffffff' : mix(p.c, '#2a1218', 0.6), p.claro ? 0.2 : 0.18)}"/><stop offset="1" stop-color="${p.k}"/></radialGradient><radialGradient id="hn"><stop stop-color="${nev}"/><stop offset="1" stop-color="${nev}" stop-opacity="0"/></radialGradient><linearGradient id="hs" x2="0" y2="1"><stop stop-color="${p.c}"/><stop offset=".62" stop-color="${mix(p.c, p.k, 0.25)}"/><stop offset="1" stop-color="${mix(p.c, p.k, 0.72)}"/></linearGradient><linearGradient id="hb" x2="0" y2="1"><stop stop-color="${p.k}" stop-opacity="0"/><stop offset="1" stop-color="${p.k}" stop-opacity=".92"/></linearGradient><linearGradient id="hl"><stop stop-color="${p.c}"/><stop offset=".6" stop-color="${p.c}" stop-opacity=".6"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></linearGradient><mask id="hm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><path d="${bu}" fill="#000"/></mask></defs><rect width="${W}" height="${H}" fill="${p.k}"/><rect width="${W}" height="${H}" fill="url(#hv)"/><g mask="url(#hm)"><circle cx="${sol[0]}" cy="${sol[1]}" r="${sol[2]}" fill="url(#hs)" opacity=".9"/></g><path d="${ch}" stroke="${nev}" stroke-opacity=".13" stroke-width="1.300"/><path d="${gr}" stroke="${nev}" stroke-opacity=".2" stroke-width="1"/>${ne}`;
  memo.set(k, o);
  return o;
}
/** Flor aberta vista de frente: seis fitas onduladas e estames, tudo de um tom só. */
const aberta = (x: number, y: number, s: number, g0: number, sd: number) => {
  const r = rnd(sd * 43 + 11);
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a0 = g0 + i * 1.0472 + (r() - 0.5) * 0.2,
      L = s * (0.86 + r() * 0.24),
      sg = i % 2 ? 1 : -1,
      q: number[][] = [];
    let a = a0,
      X = x,
      Y = y;
    for (let j = 0; j <= 16; j++) {
      q.push([X, Y]);
      a += sg * (0.012 + 0.0125 * j) * (0.8 + r() * 0.3);
      X += Math.cos(a) * (L / 16);
      Y += Math.sin(a) * (L / 16);
    }
    d += lamina(
      q,
      (t) =>
        s *
        0.062 *
        Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.94)), 0.75) *
        (1 + 0.16 * Math.sin(t * 26 + i)),
    );
  }
  for (let i = 0; i < 6; i++) {
    const a0 = g0 + 0.52 + i * 1.0472 + (r() - 0.5) * 0.2,
      L = s * (1.15 + r() * 0.35),
      q: number[][] = [];
    let a = a0,
      X = x,
      Y = y;
    for (let j = 0; j <= 12; j++) {
      q.push([X, Y]);
      a += (i % 2 ? 1 : -1) * 0.05;
      X += Math.cos(a) * (L / 12);
      Y += Math.sin(a) * (L / 12);
    }
    d +=
      lamina(q, () => s * 0.0055) +
      `M${n1(q[12][0] - s * 0.022)} ${n1(q[12][1])}a${n1(s * 0.022)} ${n1(s * 0.022)} 0 1 0 ${n1(s * 0.044)} 0a${n1(s * 0.022)} ${n1(s * 0.022)} 0 1 0 ${n1(-s * 0.044)} 0z`;
  }
  return d;
};
/** O fundo contaminado: veios que entram pelas bordas, com flores nascendo neles, tudo quase apagado. */
const canto = (p: P6, v: number) => {
  const c = mix(p.c, p.k, p.claro ? 0.2 : 0.12),
    o = p.claro ? 0.8 : 1,
    F = (l: number[][], q: number) =>
      `<path d="${l.map(([x, y, s, g, k]) => aberta(x, y, s, g, k)).join('')}" fill="${c}" opacity="${(q * o).toFixed(2)}"/>`,
    R = (d: string, q: number) => `<path d="${d}" fill="${c}" opacity="${(q * o).toFixed(2)}"/>`;
  return v
    ? R(
        raiz(-6, H - 30, -0.7, 760, 7, 12) +
          raiz(-6, 300, 0.5, 520, 5, 19) +
          raiz(700, H + 6, -1.9, 520, 5, 33),
        0.2,
      ) +
        F(
          [
            [210, 930, 190, 0.3, 4],
            [30, 420, 150, 1.1, 9],
          ],
          0.13,
        ) +
        F(
          [
            [760, 690, 170, 0.8, 6],
            [560, 1120, 120, 0.1, 12],
          ],
          0.09,
        )
    : R(
        raiz(-6, 250, 0.35, 700, 6, 3) +
          raiz(-6, H - 40, -0.75, 820, 8, 12) +
          raiz(620, H + 6, -1.75, 560, 5, 7) +
          raiz(480, -6, 1.2, 420, 4, 25),
        0.2,
      ) +
        F(
          [
            [70, 640, 200, 0.4, 3],
            [330, 1010, 170, 1.0, 8],
          ],
          0.14,
        ) +
        F(
          [
            [690, 470, 210, 0.2, 5],
            [900, 900, 170, 0.7, 14],
            [380, 250, 130, 0.5, 21],
          ],
          0.085,
        );
};
/** Moldura fina, com um botão de flor em cada canto. */
const quadro = (p: P6) => {
  const c = mix(p.c, p.k, p.claro ? 0.1 : 0.3),
    a = 30,
    b = 40;
  let e = '';
  for (const [x, y, sx, sy] of [
    [a, a, 1, 1],
    [W - a, a, -1, 1],
    [a, H - a, 1, -1],
    [W - a, H - a, -1, -1],
  ])
    e += `M${x + sx * 44} ${y + sy * 10}H${x + sx * 10}V${y + sy * 44}M${x + sx * 26} ${y + sy * 18}q${sx * -8} ${sy * 0} ${sx * -8} ${sy * 8}`;
  return `<path d="M${a} ${a}H${W - a}V${H - a}H${a}z" fill="none" stroke="${c}" stroke-width="2.400"/><path d="M${b} ${b}H${W - b}V${H - b}H${b}z" fill="none" stroke="${c}" stroke-width="1" opacity=".6"/><path d="${e}" fill="none" stroke="${p.c}" stroke-width="3"/>`;
};
/** Faixa pincelada: entra cheia de tinta, sai seca. As falhas ficam longe do nome, que vai até m0, e da etiqueta, que começa em m1. */
const tinta = (
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  bg: string,
  s: number,
  m0: number,
  m1: number,
) => {
  const r = rnd(s * 53 + 17),
    f1 = r() * 6,
    f2 = r() * 6,
    n = 26,
    sobe: string[] = [],
    desce: string[] = [],
    ond = (t: number, f: number) =>
      (Math.sin(t * 7 + f) * 0.045 + Math.sin(t * 19 + f * 2) * 0.022 + (r() - 0.5) * 0.045) * h,
    fim = w - 26;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      X = x + 4 + t * (fim - 4),
      ap = Math.max(0, 1 - t * 9) * h * 0.2;
    sobe.push(`${n1(X)} ${n1(y + ap + ond(t, f1))}`);
    desce.unshift(`${n1(X)} ${n1(y + h - ap * 0.8 + ond(t, f2) - t * h * 0.03)}`);
  }
  let cer = '',
    K = 9;
  const pt: string[] = [];
  for (let i = 0; i < K; i++) {
    const y0 = y + (h * (i + 0.12)) / K,
      y1 = y + (h * (i + 0.95)) / K,
      L = 4 + r() * 30,
      gr = r() > 0.72 ? -10 : 0;
    pt.push(
      `${n1(x + fim)} ${n1(y0)}`,
      `${n1(x + fim + L + gr)} ${n1((y0 + y1) / 2 + (r() - 0.5) * 2)}`,
      `${n1(x + fim - r() * 5)} ${n1(y1)}`,
    );
  }
  for (let i = 0; i < 4; i++) {
    const yy = y + h * (0.2 + i * 0.2),
      L = 5 + r() * 9;
    cer += `M${n1(x + 8)} ${n1(yy - 2)}L${n1(x + 4 - L)} ${n1(yy + r() * 3)}L${n1(x + 8)} ${n1(yy + 3)}z`;
  }
  let seco = '',
    gota = '';
  const risco = (a: number, b: number, yy: number, e: number) => {
    if (b - a < 16) return;
    const q: number[][] = [];
    for (let j = 0; j <= 7; j++) q.push([a + ((b - a) * j) / 7, yy + Math.sin(j * 0.8 + a) * 0.7]);
    seco += lamina(q, (t) => e * Math.pow(t, 0.6) + 0.15);
  };
  for (let i = 0; i < 7; i++)
    risco(
      x + w * (0.3 + r() * 0.4),
      x + w + 4,
      y + h * (i % 2 ? 0.9 + r() * 0.07 : 0.03 + r() * 0.07),
      0.5 + r() * 0.8,
    );
  for (let i = 0; i < 6; i++)
    risco(m0 + r() * 20, m1 - 2, y + h * (0.18 + i * 0.13), 0.35 + r() * 0.95);
  for (let i = 0; i < 5; i++) {
    const q = 0.9 + r() * 2.4,
      a = r() > 0.4;
    gota += `<ellipse cx="${n1(a ? x + w * (0.75 + r() * 0.24) : x + r() * 30)}" cy="${n1(r() > 0.5 ? y - 3 - r() * 7 : y + h + 3 + r() * 5)}" rx="${n1(q * 1.3)}" ry="${n1(q)}"/>`;
  }
  return `<g fill="${c}"><path d="M${sobe.join('L')}L${pt.join('L')}L${desce.join('L')}z"/><path d="${cer}"/>${gota}</g><path d="${lamina(
    [
      [x + 10, y + h * 0.88],
      [x + w * 0.2, y + h * 0.9],
      [x + w * 0.42, y + h * 0.88],
    ],
    (t) => h * 0.055 * Math.sin(Math.PI * (0.08 + t * 0.9)),
  )}" fill="#000" opacity=".2"/><path d="${seco}" fill="${bg}" opacity=".62"/>`;
};
/** Habilidade: etiqueta curta pincelada no nome, fio que some, custo do lado e texto solto embaixo. */
const hab6 = (
  p: P6,
  reta: boolean,
  x: number,
  y: number,
  w: number,
  q: number,
  v: number,
  N: string,
  tag: string,
  bar: { v: number; m: number; k: string } | null,
  tx: string,
) => {
  const hh = 40 * q,
    nc = lum(p.c) > 0.6 ? '#1a0607' : '#fff6ee',
    cs = p.claro ? p.c : mix(p.c, '#ffb3a0', 0.45),
    bw = 31 * q,
    tg = tag.toUpperCase(),
    tw = tag ? mede(tg, TX, 17 * q, 800) + 12 : 0,
    bt = bar ? bar.m * bw + 14 * q : 0,
    f = cabe(N, MI, 27 * q, w - 80 * q - tw - bt, 800),
    nw = mede(N, MI, f, 800),
    E = nw + 62 * q,
    r = rico(tx || ' ', x + 15 * q, y + hh + 29 * q, T6(p, 23 * q, w - 20 * q));
  let t = '',
    a =
      `<path d="${lamina(
        [
          [x + 8, y + hh - 1],
          [x + w * 0.5, y + hh],
          [x + w, y + hh - 1],
        ],
        (z) => 1.5 * (1 - z * 0.75),
      )}" fill="${p.c}" opacity=".8"/>` +
      (reta
        ? `<path d="M${n1(x)} ${n1(y + (v % 2) * 2)}L${n1(x + E - 14 * q)} ${n1(y + 1)}L${n1(x + E - 24 * q)} ${n1(y + hh)}L${n1(x + 4)} ${n1(y + hh)}z" fill="${p.c}"/>`
        : tinta(
            x - 4,
            y - 1,
            E,
            hh + 1,
            p.c,
            p.claro ? p.k : mix(p.k, p.c, 0.1),
            v * 7 + N.length,
            x + 18 * q + nw,
            x + E,
          )) +
      txt(N, x + 15 * q, y + 28.8 * q, MI, f, nc, { w: 800 }),
    cx = x + E + 24 * q;
  if (bar) {
    for (let j = 0; j < bar.m; j++) {
      const bx = cx + j * bw;
      a += `<path d="M${n1(bx + 4 * q)} ${n1(y + 7 * q)}h${n1(21 * q)}l${n1(-3 * q)} ${n1(23 * q)}h${n1(-21 * q)}z" fill="${j < bar.v ? p.c : p.k}" fill-opacity="${j < bar.v ? 1 : 0.5}" stroke="${cs}" stroke-width="2"/>`;
      t += Z(`${bar.k}:${j + 1}`, bx - 2, y - 2, bw, hh + 4);
    }
    cx += bt;
  }
  if (tag) a += txt(tg, cx, y + 27 * q, TX, 17 * q, cs, { w: 800 });
  return { a: a + r.svg, t, h: hh + 29 * q + r.h - 6 * q };
};
/** Higanbanas apagadas ao longo de toda a parte de baixo, atrás de tudo, sumindo na névoa. */
const rasteira = (p: P6, sd: number) => {
  const r = rnd(sd * 91 + 7),
    fila = (n: number, y: number, s: number, q: number) => {
      const l: number[][] = [];
      for (let i = 0; i < n; i++)
        l.push([
          (W / n) * (i + 0.5) + (r() - 0.5) * (W / n) * 0.7,
          y + (r() - 0.5) * 44,
          s * (0.78 + r() * 0.5),
          1 + Math.floor(r() * 60),
          (r() - 0.5) * 70,
        ]);
      return campo(p, l, mix(p.c, p.k, q), true);
    },
    k = p.claro ? 0.12 : 0;
  return `<defs><linearGradient id="hr" x2="0" y2="1"><stop stop-color="${p.k}" stop-opacity="0"/><stop offset="1" stop-color="${p.k}" stop-opacity="${p.claro ? 0.45 : 0.62}"/></linearGradient></defs>${fila(21, 1082, 40, 0.76 + k)}${fila(16, 1122, 54, 0.62 + k)}<rect y="1010" width="${W}" height="${H - 1010}" fill="url(#hr)"/>`;
};
/** Campo de flores. Cada uma: lado, altura, tamanho, semente. */
const campo = (p: P6, l: number[][], c = p.c, lg = false) =>
  l.map(([x, y, s, k, v]) => lirio(x, y, s, k, c, p, 1240 - y, (v ?? 0) / 1000, lg)).join('');
const selo = (p: P6, k: string, x: number, y: number, s: number) => {
  const r = rnd(k.charCodeAt(0));
  let f = '';
  for (let i = 0; i < 9; i++)
    f += `<path d="M${n1(x + r() * s)} ${n1(y + r() * s)}l${n1(r() * 5 + 1)} ${n1(r() * 2)}l-2 ${n1(r() * 4)}z" fill="${p.k}" opacity=".7"/>`;
  return `<path d="M${x + 2} ${y}L${x + s - 1} ${y + 2}L${x + s} ${y + s - 3}L${x + 1} ${y + s}z" fill="${p.c}"/>${kj(k, x + s * 0.09, y + s * 0.09, s * 0.82, lum(p.c) > 0.6 ? '#1a0607' : '#fff3e8')}${f}`;
};
const T6 = (p: P6, fs: number, max: number): Tr => ({
  fam: TX,
  famB: TX,
  wB: 800,
  stB: 0,
  fs,
  lh: fs * 1.27,
  c: p.t,
  cB: p.claro ? p.c : mix(p.c, '#ffb3a0', 0.48),
  cD: p.d,
  nB: p.n,
  max,
});
const nome6 = (s: S, x: number, y: number, fs: number, max: number, p: P6) => {
  const nf = nfDe(s, 'min'),
    T0 = s.nome || 'Sem nome',
    T = nf[0].endsWith('SC') || nf[0] === MI ? T0 : T0.toUpperCase(),
    f = cabe(T, nf[0], fs, max / nf[2], nf[1], 0.01);
  return {
    w: mede(T, nf[0], f, nf[1], 0.01) * nf[2],
    s: txt(T, x, y, nf[0], f, p.t, { w: nf[1], sx: nf[2], ls: 0.01 }),
  };
};
const KA: Record<Ak, string> = { f: '体', m: '心', e: '魂' };
/** Frente: perícias descendo na esquerda, vida e habilidades no meio, a pessoa na direita. */
export function folha6(s: S): Folha {
  const p = cor6(s),
    al = Math.min(1090, s.img.u && s.img.w ? (570 * s.img.h) / s.img.w : 1090),
    nc = lum(p.c) > 0.6 ? '#1a0607' : '#fff6ee',
    cs = p.claro ? p.c : mix(p.c, '#ffb3a0', 0.4);
  let a = '',
    t = '';
  const mk: Mk = [],
    K = (k: string) => mk.push([k, a.length, t.length]);
  /* nome, perfil, vocação e nível numa linha só */ K('cab');
  a += fx(kj('彼', 86, 64, 60, p.c) + kj('岸', 86, 128, 60, p.c));
  const n = nome6(s, 164, 160, 112, 570, p);
  a += n.s;
  t += Z('nome', 158, 64, Math.max(200, n.w), 116);
  a += pinc(160, 190, 930, p.c, 3);
  const ix = Math.max(520, 164 + n.w + 34),
    P = s.perf || 'Perfil',
    pw = mede(P, MI, 28, 800);
  a +=
    tinta(ix, 74, pw + 64, 44, p.c, p.k, 31, ix + 20 + pw, ix + pw + 62) +
    txt(P, ix + 18, 105, MI, 28, nc, { w: 800 });
  const vo = s.voc || s.ocup,
    nx = 1026,
    VW = nx - ix - 18,
    vm = /^(.+?) \((.+)\)$/.exec(vo),
    vl = vm && mede(vo, MI, 27, 700) > VW ? [vm[1], vm[2]] : vo ? [vo] : [];
  vl.forEach((q, i) => {
    a += i
      ? txt(q, ix + 6, 175, TX, cabe(q, TX, 21, VW, 700), p.t, { w: 700, o: 0.8 })
      : txt(q, ix + 6, vl.length > 1 ? 150 : 159, MI, cabe(q, MI, 27, VW, 700), p.t, { w: 700 });
  });
  if (s.nv)
    a +=
      txt('NÍVEL', nx + 33, 92, TX, 17, p.t, { a: 'middle', w: 800 }) +
      `<path d="M${nx} 102L${nx + 66} 99L${nx + 68} 164L${nx + 2} 167z" fill="${p.c}"/>` +
      txt(String(s.nv), nx + 34, 151, MI, 50, nc, { a: 'middle', w: 800 });
  t += Z('id', ix - 4, 68, 1100 - ix, 104);
  /* atributos com as perícias embaixo, em coluna */ const L = perDe(s),
    g6 = AT.map(([k]) => L.filter((q) => q.a === k)),
    XL = 76,
    XR = 404,
    HC = 62,
    GG = 20,
    lh = Math.min(36, (1132 - 226 - 3 * HC - 2 * GG) / Math.max(1, L.length)) * Math.min(1, esp(s));
  let y = 226;
  AT.forEach(([k], i) => {
    K('g' + k);
    const dA = atT(s, k),
      nm = nAt(s, k),
      f = cabe(nm, MI, 37, 200, 800),
      w = mede(nm, MI, f, 800);
    a +=
      fx(selo(p, KA[k], XR - 62 - w - 56, y + 2, 44)) +
      txt(nm, XR - 60, y + 37, MI, f, p.t, { a: 'end', w: 800 }) +
      dado(dA, XR - 24, y + 24, 48, p.d, p.n) +
      `<path d="${lamina(
        [
          [XR, y + 55],
          [XR - 150, y + 56],
          [XL, y + 55],
        ],
        (z) => 1.7 * (1 - z * 0.8),
      )}" fill="${p.c}"/>`;
    t += Z(`at:${k}`, XL, y - 2, XR - XL + 4, 58);
    y += HC;
    g6[i].forEach((q) => {
      const c = y + lh / 2,
        tr = q.d > 4,
        z = Math.min(25, lh * 0.76);
      a +=
        (tr
          ? `<path d="M${XL + 6} ${n1(y + 1.5)}H${XR}l-4 ${n1(lh - 3)}H${XL}z" fill="${p.c}" opacity="${p.claro ? 0.2 : 0.34}"/>`
          : '') +
        txt(q.n, XR - 54, c + z * 0.34, TX, cabe(q.n, TX, z, 262, tr ? 800 : 500), p.t, {
          a: 'end',
          w: tr ? 800 : 500,
          o: tr ? 1 : 0.84,
        }) +
        dado(
          q.d,
          XR - 25,
          c,
          Math.min(tr ? 31 : 25, lh * 0.9),
          tr ? p.d : mix(p.t, p.k, 0.62),
          tr ? p.n : p.t,
        );
      t += Z(`per:${q.k}`, XL, y, XR - XL + 4, lh);
      y += lh;
    });
    y += GG;
  });
  /* vida, uma embaixo da outra */ K('bar');
  const XM = 462,
    WM = 626;
  let yb = 230;
  (['pv', 'pd'] as const).forEach((k, i) => {
    const v = s[k],
      m = k === 'pv' ? s.pvM : s.pdM;
    if (!m) return;
    const cr = i ? p.o : p.claro ? p.c : mix(p.c, '#ff6a5a', 0.18),
      tn = String(v),
      nw = mede(tn, MI, 50, 800),
      nb = nBar(s, k),
      x1 = XM + 70 + nw + Math.max(66, mede(`de ${m}`, TX, 22) + 20, mede(nb, MI, 22, 800) + 20),
      W1 = XM + WM - x1;
    a +=
      fx(
        selo(
          { ...p, c: i ? mix(p.o, p.k, p.claro ? 0.1 : 0.55) : p.c },
          i ? '気' : '命',
          XM,
          yb,
          54,
        ),
      ) +
      txt(tn, XM + 66, yb + 45, MI, 50, p.t, { w: 800 }) +
      txt(nb, XM + 75 + nw, yb + 22, MI, 22, p.t, { w: 800 }) +
      txt(`de ${m}`, XM + 75 + nw, yb + 45, TX, 22, p.t, { o: 0.75 });
    t += Z(k, XM - 4, yb - 4, x1 - XM - 2, 62);
    if (m <= 90) {
      const nl = m > 60 ? 3 : m > 18 ? 2 : 1,
        pl = Math.ceil(m / nl),
        g = Math.min(25, W1 / pl),
        hl = nl > 2 ? 20 : 26;
      for (let j = 0; j < m; j++) {
        const px = x1 + g / 2 + (j % pl) * g,
          py = yb + 27 + (Math.floor(j / pl) - (nl - 1) / 2) * hl;
        a += pip(s.vis.pip || 'q', px, py, Math.min(18, g * 0.72, hl * 0.76), j < v, cr);
        t += Z(`${k}:${j + 1}`, px - g / 2, py - hl / 2, g, hl);
      }
    } else
      a += `<path d="M${n1(x1)} ${yb + 17}h${n1(W1)}v20h${n1(-W1)}z" fill="none" stroke="${cr}"/><path d="M${n1(x1)} ${yb + 17}h${n1((W1 * v) / m)}v20h${n1((-W1 * v) / m)}z" fill="${cr}"/>`;
    yb += 70;
  });
  if (s.pa) {
    a += txt(`Armadura ${s.pa}`, XM + 2, yb + 18, TX, 23, cs, { w: 800 });
    yb += 32;
  }
  /* habilidades, uma embaixo da outra */ K('hab');
  const Y0 = yb + 22;
  let hs = '',
    th = '';
  for (let q = 1.12; q > 0.42; q -= 0.03) {
    hs = '';
    th = '';
    let hy = Y0;
    s.hab.forEach((h, i) => {
      const k = hab6(
        p,
        !!s.vis.reta,
        XM,
        hy,
        WM,
        q,
        i,
        h.n || 'Habilidade',
        etiq(h),
        barDe(s, h),
        h.x,
      );
      hs += k.a;
      th += Z(`hab:${h.id}`, XM - 6, hy - 2, WM + 10, k.h) + k.t;
      hy += k.h + 25 * q;
    });
    if (hy - 25 * q < 1126) break;
  }
  a += hs;
  t += th;
  if (!s.hab.length) t += Z('hab', XM, Y0, WM, 200);
  const ar = arruma(s.vis, 6, mk, a, t);
  const tras = longe6(p, 1360, 800, 340, 3) + rasteira(p, 5),
    fr = soltas(p, 22, 5, 1100, 120, 480, 900);
  return {
    w: W,
    h: H,
    c: [
      fundo(p, [1356, 372, 262]) + ondas(p, 1060, H) + MF + canto(p, 0),
      s.vis.semM ? '' : quadro(p),
      tras,
      retrato(
        s.img,
        1346,
        H - al - 7,
        al,
        s.vis.rec || (p.claro ? p.c : '#14090a'),
        6,
        p.claro,
        W,
        H,
        s.vis.sem,
        p.c,
      ),
      `<rect y="${H - 190}" width="${W}" height="190" fill="url(#hb)" opacity=".55"/>` + fr,
      ar.a,
    ],
    toque: Z('img', 1140, 100, 400, 900) + ar.t,
  };
}
const cab6 = (p: P6) => (n: string, x: number, y: number, q: number, w: number) => {
  const k = n === 'Itens' ? '物' : n === 'Relações' ? '縁' : '',
    s = k ? 46 : 0,
    f = cabe(n, MI, (k ? 32 : 29) * q, w - s - 14, 800);
  return {
    h: (k ? 52 : 38) * q,
    w: s + 12 + mede(n, MI, f, 800),
    s:
      (k
        ? selo(p, k, x, y - 8, 44)
        : `<path d="M${n1(x)} ${n1(y + 3)}l7 3l-1 ${n1(24 * q)}l-6 2z" fill="${p.c}"/>`) +
      txt(n, x + (k ? 58 : 16), y + 26 * q, MI, f, p.t, { w: 800 }),
  };
};
export function verso6(s: S): Folha {
  const p = cor6(s),
    T = T6(p, 20, 10),
    q = costasG(
      s,
      { c: p.c, k: p.k, t: p.t, d: p.d, n: p.n, b: T.cB, ti: MI, tw: 700, tx: TX, bw: 800 },
      {
        x: 166,
        y: 66,
        w: 826,
        b: 1090,
        ix: 1070,
        iy: 104,
        iw: 440,
        ib: 1000,
        nf: nfDe(s, 'min'),
        cab: cab6(p),
        pip: 'l',
      },
    ),
    X = 1070,
    WW = 440,
    a =
      fx(kj('記', 92, 74, 58, p.c)) +
      `<path d="M${X - 22} 78L${X + WW + 20} 72L${X + WW + 26} 1010L${X - 18} 1016z" fill="${p.claro ? '#ffffff' : p.k}" opacity="${p.claro ? 0.7 : 0.76}"/><path d="M${X - 22} 78L${X + WW + 20} 72M${X - 18} 1016L${X + WW + 26} 1010" stroke="${p.c}" stroke-width="3"/>` +
      pinc(160, 143, 830, p.c, 5) +
      q.a,
    t = q.t;
  const fr = soltas(p, 9, 14, 1000, 60, 580, 980);
  return {
    w: W,
    h: H,
    c: [
      fundo(p, [1290, 420, 300]) + ondas(p, W, H) + MF + canto(p, 1),
      s.vis.semM ? '' : quadro(p),
      longe6(p, 1290, 880, 460, 7) + rasteira(p, 9),
      fr,
      a,
    ],
    toque: t,
  };
}
/** Foto quadrada de uma pessoa ou de um item. Sem foto, a primeira letra. */
export const retr = (
  u: string | undefined,
  x: number,
  y: number,
  s: number,
  c: string,
  k: string,
  n = '',
) =>
  `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(s)}" height="${n1(s)}" fill="${mix(c, k, 0.7)}"/>${u ? `<image href="${u}" x="${n1(x)}" y="${n1(y)}" width="${n1(s)}" height="${n1(s)}" preserveAspectRatio="xMidYMid slice"/>` : txt((n || '?')[0].toUpperCase(), x + s / 2, y + s * 0.7, 'Gupter', s * 0.56, c, { a: 'middle', w: 700 })}<rect x="${n1(x)}" y="${n1(y)}" width="${n1(s)}" height="${n1(s)}" fill="none" stroke="${c}" stroke-width="${n1(Math.max(1, s * 0.035))}"/>`;
