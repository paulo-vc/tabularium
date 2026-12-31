/* Areia: vale de pedra, templo em ruínas e moldura de sinais. Os sinais são enfeite, não formam texto. */
import { AT, type Ak } from './base';
import { atT, corF, etiq, nBar, nAt, perDe, type F, type S } from './tipos';
import { Z, arruma, barDe, esp, lum, mix, nfDe, retrato, type Folha, type Mk } from './folhas';
import { costasG, tr, type Tm } from './motor';
import { MF, cabe, dado, fx, mede, pip, rico, rnd, txt } from './traco';
const W = 1600,
  H = 1193,
  CZ = 'Cinzel',
  TX = 'Alegreya Sans',
  n1 = (v: number) => v.toFixed(1),
  P = (l: number[][], z = true) =>
    l.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('') + (z ? 'z' : '');
interface Pe extends Tm {
  mo: string;
  pl: string;
  es: string;
  cr: string;
  claro: boolean;
}
const cor7 = (f: F): Pe => {
  const v = f.vis,
    l = v.claro,
    c = corF(f),
    k = v.fun || (l ? '#e8d3a4' : '#3b2a1c'),
    t = v.let || (l ? '#2a180c' : '#fdeccb'),
    d = v.dad || (l ? mix(c, '#3a1c08', 0.35) : '#fbe3b4');
  return {
    c,
    k,
    t,
    d,
    n: lum(d) < 0.5 ? '#fff4dc' : '#2b1a0e',
    b: l ? mix(c, '#3a1508', 0.55) : '#ffffff',
    ti: CZ,
    tw: 400,
    tx: TX,
    bw: 800,
    mo: v.mol || c,
    pl: l ? '#4a2f1a' : mix(k, '#120a05', 0.62),
    es: l ? '#ffffff' : '#0d0704',
    cr: '#fdeccb',
    claro: l,
  };
};
/** Sinais em caixa de 24, só traço. */
const SG = [
  'M2 12Q12 3 22 12Q12 20 2 12M12 8.500a3.500 3.500 0 1 0 .1 0M8 16L6 22M15 16q0 5 5 5',
  'M12 2a4 5 0 1 0 .1 0M12 11V22M6 13H18',
  'M2 9l3-3 3 3 3-3 3 3 3-3 3 3 2-2M2 17l3-3 3 3 3-3 3 3 3-3 3 3 2-2',
  'M9 22V8Q9 2 15 3Q17 8 9 10',
  'M12 5a7 7 0 1 0 .1 0M12 10.500a1.500 1.500 0 1 0 .1 0',
  'M3 18Q4 8 11 8Q12 4 16 5L20 7L16 8Q18 14 12 17H21M10 17V22M13 17V22',
  'M2 16Q6 10 10 15T18 14Q21 12 21 8M18 8h4',
  'M4 16A8 8 0 0 1 20 16z',
  'M3 12H21Q18 19 12 19T3 12',
  'M12 3L21 20H3z',
  'M12 4Q17 4 17 11Q17 20 12 20T7 11Q7 4 12 4M7 11H17M12 11V20M7 9L3 6M17 9L21 6M7 15L3 18M17 15L21 18',
  'M12 22V12M12 12Q4 11 5 3Q10 5 12 12Q14 5 19 3Q20 11 12 12M12 12V4',
  'M4 4H20V20H9V9H15V15',
  'M5 21V5h14v16M5 9h14M9 21v-7h6v7',
  'M4 7H20M4 12H20M4 17H20',
  'M6 21L9 3M9 3Q17 3 17 8M12 21L13 12',
  'M4 12h12M16 7v10l5-5zM4 9v6',
  'M8 3v18M8 3h8M16 3v6M5 21h6',
];
/** Faixa de sinais: fundo escuro, dois frisos e as colunas de desenho. */
function faixa(x: number, y: number, w: number, h: number, p: Pe, s: number, vert = false) {
  const r = rnd(s * 61 + 5),
    L = vert ? h : w,
    e = vert ? w : h,
    g = e * 0.62;
  let d = '',
    q = 0;
  const poe = (u: number, v: number, z: number) => {
    const [px, py] = vert ? [x + v, y + u] : [x + u, y + v];
    d += `<path transform="translate(${n1(px)} ${n1(py)}) scale(${(z / 24).toFixed(3)})" d="${SG[Math.floor(r() * SG.length)]}"/>`;
  };
  q = 14;
  while (q < L - g) {
    if (r() > 0.45) {
      poe(q, (e - g) / 2, g);
      q += g * 1.12;
    } else {
      const m = g * 0.5;
      poe(q, e * 0.18, m);
      poe(q, e * 0.18 + m * 1.12, m);
      if (r() > 0.4) {
        poe(q + m * 1.15, e * 0.18, m);
        poe(q + m * 1.15, e * 0.18 + m * 1.12, m);
        q += m * 1.15;
      }
      q += m * 1.3;
    }
    if (r() > 0.8) {
      const a = vert
        ? `M${n1(x + e * 0.16)} ${n1(y + q)}h${n1(e * 0.68)}`
        : `M${n1(x + q)} ${n1(y + e * 0.16)}v${n1(e * 0.68)}`;
      d += `<path d="${a}"/>`;
      q += 9;
    }
  }
  const f = vert
    ? `M${x + 3} ${y}V${y + h}M${x + w - 3} ${y}V${y + h}M${x + w * 0.12} ${y}V${y + h}M${x + w * 0.88} ${y}V${y + h}`
    : `M${x} ${y + 3}H${x + w}M${x} ${y + h - 3}H${x + w}M${x} ${y + h * 0.12}H${x + w}M${x} ${y + h * 0.88}H${x + w}`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p.pl}"/><g fill="none" stroke="${mix(p.mo, '#ffe2ab', 0.25)}" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity=".82">${d.replace(/<path transform/g, '<path vector-effect="non-scaling-stroke" transform')}</g><path d="${f}" stroke="${p.mo}" stroke-width="2.600" fill="none"/>`;
}
/** Uma asa aberta: três fileiras de penas. sx vira o lado. */
function asa(x: number, y: number, w: number, h: number, sx: number, p: Pe) {
  const X = (v: number) => x + sx * v,
    G = mix(p.mo, '#ffe2ab', 0.2);
  const cima = (u: number) => h * (0.02 + 0.1 * Math.sin(u * 3.1) * (1 - u)),
    baixo = (u: number) => h * (0.98 - 0.9 * Math.pow(u, 2.3));
  const bor: number[][] = [];
  for (let i = 0; i <= 24; i++) bor.push([X((i / 24) * w), y + cima(i / 24)]);
  for (let i = 24; i >= 0; i--) bor.push([X((i / 24) * w), y + baixo(i / 24)]);
  let pen = '',
    fil = '',
    co = '';
  for (let i = 1; i < 22; i++) {
    const u = i / 22,
      u2 = Math.min(1, u * 1.03 + 0.015),
      a = [X(u * w * 0.62 + w * 0.03), y + h * 0.42 * (1 - u * 0.55) + cima(u)],
      b = [X(u2 * w), y + baixo(u2)];
    pen += `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
  }
  for (const q of [0.34, 0.62]) {
    const l: number[][] = [];
    for (let i = 0; i <= 18; i++) {
      const u = (i / 18) * (q + 0.24);
      l.push([X(u * w), y + cima(u) + (baixo((u / (q + 0.24)) * 0.98) - cima(u)) * q]);
    }
    fil += P(l, false);
  }
  for (let i = 0; i < 13; i++) {
    const u = i / 13,
      v = (i + 0.8) / 13,
      m = 0.58;
    co += P([
      [X(u * w * m), y + cima(u * m)],
      [X(v * w * m), y + cima(v * m)],
      [X(v * w * m * 0.94), y + cima(v * m) + (baixo(v) - cima(v * m)) * 0.3],
      [X((u + v) * 0.5 * w * m * 0.94), y + cima(v * m) + (baixo(v) - cima(v * m)) * 0.36],
      [X(u * w * m * 0.94), y + cima(u * m) + (baixo(u) - cima(u * m)) * 0.3],
    ]);
  }
  return `<path d="${P(bor)}" fill="${p.pl}" stroke="${G}" stroke-width="3.500" stroke-linejoin="round"/><path d="${co}" fill="${G}"/><path d="${pen}${fil}" fill="none" stroke="${G}" stroke-width="2.400" stroke-linecap="round"/>`;
}
/** Disco do sol entre duas asas e duas serpentes. */
const solAlado = (cx: number, y: number, w: number, h: number, p: Pe) => {
  const G = mix(p.mo, '#ffe2ab', 0.2),
    R = h * 0.36,
    cy = y + h * 0.44,
    sn = (s: number) =>
      `<path d="M${n1(cx + s * R * 0.8)} ${n1(cy + R * 0.75)}q${n1(s * R * 0.7)} ${n1(-R * 0.4)} ${n1(s * R * 0.42)} ${n1(-R * 1.1)}q${n1(s * -R * 0.1)} ${n1(-R * 0.75)} ${n1(s * R * 0.42)} ${n1(-R * 0.72)}l${n1(s * R * 0.3)} ${n1(R * 0.28)}" fill="none" stroke="${G}" stroke-width="${n1(R * 0.2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return (
    asa(cx + R * 0.5, y, w / 2 - R * 0.5, h, 1, p) +
    asa(cx - R * 0.5, y, w / 2 - R * 0.5, h, -1, p) +
    sn(1) +
    sn(-1) +
    `<circle cx="${cx}" cy="${n1(cy)}" r="${n1(R)}" fill="${mix(p.pl, p.mo, 0.18)}" stroke="${G}" stroke-width="6"/><circle cx="${cx}" cy="${n1(cy)}" r="${n1(R * 0.74)}" fill="none" stroke="${G}" stroke-width="1.600" opacity=".6"/>`
  );
};
/** Canto: quarto de sol com penas dos dois lados. */
const cantoS = (x: number, y: number, sx: number, sy: number, p: Pe) => {
  const G = mix(p.mo, '#ffe2ab', 0.2);
  let d = '';
  for (let i = 1; i < 9; i++) {
    const u = i / 9;
    d += `M${46 + u * 40} ${10 + u * 2}L${70 + u * 118} ${n1(54 - u * u * 40)}M${10 + u * 2} ${46 + u * 40}L${n1(54 - u * u * 40)} ${70 + u * 118}`;
  }
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 0H204Q176 56 58 60Q56 176 0 204z" fill="${p.pl}" stroke="${G}" stroke-width="3"/><path d="${d}M86 8Q92 38 66 58M8 86Q38 92 58 66" fill="none" stroke="${G}" stroke-width="2.200"/><circle cx="36" cy="36" r="23" fill="${mix(p.pl, p.mo, 0.25)}" stroke="${G}" stroke-width="5"/></g>`;
};
/** Paisagem fora de foco: paredão, templo, areia e água. */
function vale(p: Pe) {
  const r = rnd(733),
    M = (c: string, q: number) => mix(c, p.k, q),
    sky = p.claro ? '#f3e2ba' : '#b39a72';
  let o = '',
    fac = '';
  const pared = (
    x0: number,
    w: number,
    y0: number,
    s: number,
    c1: string,
    c2: string,
    sg: number,
  ) => {
    const q = rnd(s);
    let x = x0,
      d = '';
    const pts: number[][] = [];
    while (x < x0 + w) {
      const u = (x - x0) / w,
        y = y0 + (sg > 0 ? u * u : (1 - u) * (1 - u)) * 330 + q() * 90;
      pts.push([x, y], [x + 22 + q() * 40, y + q() * 24]);
      x += 30 + q() * 62;
    }
    d = P([[x0, 1100], ...pts, [x0 + w, 1100]]);
    let v = '',
      lz = '';
    for (const [a, b] of pts) {
      v += `M${n1(a)} ${n1(b)}l${n1(-6 + q() * 12)} ${n1(300 + q() * 460)}l${n1(12 + q() * 16)} 0l${n1(-6)} ${n1(-300 - q() * 300)}z`;
      if (q() > 0.5)
        lz += `M${n1(a + 8)} ${n1(b + 6)}l${n1(10 + q() * 22)} ${n1(4)}l${n1(-4)} ${n1(120 + q() * 330)}h${n1(-14)}z`;
    }
    return `<path d="${d}" fill="${c1}"/><path d="${v}" fill="${c2}" opacity=".7"/><path d="${lz}" fill="${mix(c1, '#ffe6b4', 0.32)}" opacity=".6"/>`;
  };
  o +=
    pared(-60, 760, 150, 5, M('#6b533a', 0.2), M('#38281a', 0.15), 1) +
    pared(560, 520, 330, 9, M('#a08659', 0.12), M('#77603f', 0.12), -1) +
    pared(920, 760, -120, 13, M('#a48556', 0.1), M('#6a5032', 0.12), -1);
  /* templo */ const pe = M('#c4a26c', 0.06),
    so = M('#5d4429', 0.1),
    lu = M('#ecd29a', 0.05),
    X = 880,
    Y = 300;
  fac += `<path d="M${X} ${Y}l640 -76v110l-640 40z" fill="${pe}"/><path d="M${X - 26} ${Y - 26}l700 -84v44l-700 74z" fill="${lu}"/>`;
  for (let i = 0; i < 7; i++) {
    const cx = X + 30 + i * 92,
      w = 44 + i * 3,
      y0 = Y + 66 - i * 6,
      h = 420 + i * 30;
    fac += `<path d="M${cx} ${y0}h${w}l5 ${h}h${-w - 10}z" fill="${pe}"/><path d="M${n1(cx + w * 0.62)} ${y0}h${n1(w * 0.38)}l5 ${h}h${n1(-w * 0.42)}z" fill="${so}" opacity=".75"/><path d="M${cx + 5} ${y0}h9v${h}h-9z" fill="${lu}" opacity=".7"/><path d="M${cx - 9} ${y0 - 12}h${w + 18}v24h${-w - 18}z" fill="${lu}"/>`;
    if (i < 6)
      fac += `<path d="M${cx + w + 5} ${y0 + 24}h${92 - w - 12}v${h - 24}h${-(92 - w - 12)}z" fill="${M('#2c1d10', 0.05)}" opacity=".78"/>`;
  }
  for (let i = 0; i < 40; i++)
    fac += `<path d="M${n1(X - 60 + r() * 760)} ${n1(720 + r() * 140)}l${n1(16 + r() * 60)} ${n1(-8 - r() * 30)}l${n1(20 + r() * 40)} ${n1(22 + r() * 24)}l${n1(-60)} ${n1(16)}z" fill="${r() > 0.5 ? pe : so}" opacity=".8"/>`;
  o +=
    fac +
    `<path d="M-60 830C240 760 420 900 760 830S1300 860 1700 780V1260H-60z" fill="${M('#b8935a', 0.12)}"/><path d="M-60 930C300 880 560 990 900 940S1400 930 1700 900V1260H-60z" fill="${M('#8a673b', 0.12)}"/><path d="M420 1010C700 980 1000 1030 1700 1000V1090C1200 1080 760 1110 420 1060z" fill="${M('#8d9086', 0.2)}" opacity=".75"/>`;
  return `<defs><linearGradient id="ec" x2="0" y2="1"><stop stop-color="${M(sky, p.claro ? 0 : 0.25)}"/><stop offset="1" stop-color="${M('#c9a468', 0.1)}"/></linearGradient><filter id="eb" filterUnits="userSpaceOnUse" x="-60" y="-60" width="1720" height="1313"><feGaussianBlur stdDeviation="7"/></filter><linearGradient id="es"><stop stop-color="${p.claro ? '#f1dfb4' : '#120a05'}" stop-opacity="${p.claro ? 0.74 : 0.66}"/><stop offset=".55" stop-color="${p.claro ? '#f1dfb4' : '#120a05'}" stop-opacity="${p.claro ? 0.5 : 0.36}"/><stop offset="1" stop-color="${p.claro ? '#f1dfb4' : '#120a05'}" stop-opacity=".08"/></linearGradient><radialGradient id="ev" cx=".6" cy=".45" r=".8"><stop offset=".5" stop-color="${p.k}" stop-opacity="0"/><stop offset="1" stop-color="${mix(p.k, '#000000', 0.5)}" stop-opacity=".75"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/><g filter="url(#eb)"><rect x="-60" y="-60" width="1720" height="1313" fill="url(#ec)"/><circle cx="800" cy="170" r="120" fill="#ffeec2" opacity="${p.claro ? 0.9 : 0.4}"/>${o}</g><rect width="${W}" height="${H}" fill="${p.c}" opacity=".07"/>${MF}<rect width="${W}" height="${H}" fill="url(#ev)"/><rect width="${W}" height="${H}" fill="url(#es)"/>`;
}
const memo = new Map<string, string>(),
  ch = (p: Pe, k: string) => `${k}|${p.c}|${p.k}|${p.mo}|${p.claro}`,
  guarda = (k: string, g: () => string) => {
    let v = memo.get(k);
    if (!v) {
      if (memo.size > 10) memo.clear();
      v = g();
      memo.set(k, v);
    }
    return v;
  };
const quadro = (p: Pe, sol: boolean) =>
  guarda(
    ch(p, 'q' + sol),
    () =>
      faixa(0, 0, W, 46, p, 3) +
      faixa(0, H - 46, W, 46, p, 8) +
      faixa(0, 46, 32, H - 92, p, 5, true) +
      faixa(W - 32, 46, 32, H - 92, p, 11, true) +
      cantoS(0, 0, 1, 1, p) +
      cantoS(W, 0, -1, 1, p) +
      cantoS(0, H, 1, -1, p) +
      cantoS(W, H, -1, -1, p) +
      (sol ? solAlado(800, 8, 330, 104, p) : ''),
  );
/** Placa gasta com a grega nas pontas. */
const placa = (x: number, y: number, w: number, h: number, p: Pe, s: number, rt = 0) => {
  const r = rnd(s * 37 + 9),
    G = p.mo,
    l: number[][] = [];
  const n = Math.max(4, Math.round(w / 16));
  for (let i = 0; i <= n; i++) l.push([x + (w * i) / n, y + (r() - 0.5) * 3.4]);
  l.push([x + w + 3, y + h * 0.4], [x + w - 2, y + h * 0.6]);
  for (let i = n; i >= 0; i--) l.push([x + (w * i) / n, y + h + (r() - 0.5) * 3.4]);
  l.push([x - 3, y + h * 0.55], [x + 2, y + h * 0.35]);
  const e = h * 0.19,
    gr = (gx: number, sx: number) =>
      `M${n1(gx)} ${n1(y + h * 0.14)}h${n1(sx * e * 2.6)}v${n1(h * 0.5)}h${n1(-sx * e * 1.6)}v${n1(-h * 0.24)}h${n1(sx * e * 0.8)}M${n1(gx)} ${n1(y + h * 0.86)}h${n1(sx * e * 2.6)}`;
  return `<g${rt ? ` transform="rotate(${rt} ${n1(x + w / 2)} ${n1(y + h / 2)})"` : ''}><path d="${P(l)}" fill="${p.pl}" fill-opacity=".94" stroke="${G}" stroke-width="1.800" stroke-dasharray="26 3 9 2 40 4"/><path d="${gr(x + 5, 1)}${gr(x + w - 5, -1)}" fill="none" stroke="${G}" stroke-width="2" opacity=".85"/></g>`;
};
/** Texto com sombra, para ler por cima da paisagem. */
const so = (p: Pe, s: string) =>
  p.claro
    ? s
    : `<g opacity=".7" transform="translate(1.2 1.6)">${s.replace(/fill="#[0-9a-f]{6}"/gi, `fill="${p.es}"`)}</g>${s}`;
const medalha = (x: number, y: number, r: number, p: Pe) => {
  let d = '';
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.2832;
    d += `M${n1(x + Math.cos(a) * r * 0.74)} ${n1(y + Math.sin(a) * r * 0.74)}L${n1(x + Math.cos(a + 0.12) * r * 0.93)} ${n1(y + Math.sin(a + 0.12) * r * 0.93)}`;
  }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.pl}" stroke="${p.mo}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${n1(r * 0.7)}" fill="${mix(p.pl, p.mo, 0.16)}" stroke="${p.mo}" stroke-width="1.500"/><path d="${d}" stroke="${p.mo}" stroke-width="2.200"/>`;
};
const cab7 = (p: Pe) => (n: string, x: number, y: number, q: number, w: number) => {
  const N = n.toUpperCase(),
    h = 34 * q,
    f = cabe(N, CZ, 23 * q, w - 70 * q, 400, 0.05),
    l = mede(N, CZ, f, 400, 0.05) + 56 * q;
  return {
    h: h + 8 * q,
    w: l,
    s:
      placa(x, y, l, h, p, Math.round(x + y) % 40) +
      txt(N, x + 28 * q, y + h * 0.5 + f * 0.35, CZ, f, p.cr, { ls: 0.05, st: 0.7 }),
  };
};
export function folha7(s: S): Folha {
  const p = cor7(s),
    nf = nfDe(s, 'cin'),
    al = Math.min(1030, s.img.u && s.img.w ? (590 * s.img.h) / s.img.w : 980);
  let a = '',
    t = '';
  const mk: Mk = [],
    K = (k: string) => mk.push([k, a.length, t.length]);
  K('cab');
  {
    const [N1, ...N2] = (s.nome || 'Sem nome').split(' '),
      A = N1.toUpperCase(),
      B = N2.join(' ').toUpperCase();
    let q = 76,
      wa = 0,
      wb = 0;
    const m = () => {
      wa = mede(A, nf[0], q, nf[1], 0.02) * nf[2];
      wb = B ? mede(B, CZ, q * 0.42, 400, 0.03) + 18 : 0;
    };
    m();
    if (wa + wb > 530) {
      q *= 530 / (wa + wb);
      m();
    }
    a += so(
      p,
      txt(A, 104, 142, nf[0], q, p.t, { w: nf[1], sx: nf[2], ls: 0.02, st: 1.6 }) +
        (B
          ? txt(B, 104 + wa + 18, 142, CZ, q * 0.42, p.claro ? p.b : mix(p.c, '#ffffff', 0.15), {
              ls: 0.03,
              st: 0.9,
            })
          : ''),
    );
    t += Z('nome', 98, 76, wa + wb + 12, 76);
  }
  {
    const pf = s.perf.toUpperCase(),
      f = cabe(pf, CZ, 23, 170, 400, 0.08),
      w = mede(pf, CZ, f, 400, 0.08) + 58;
    a += placa(1000, 108, w, 38, p, 4) + txt(pf, 1029, 135, CZ, f, p.cr, { ls: 0.08, st: 0.7 });
    let x = 1000 + w + 20;
    const oc = (s.voc || s.ocup).toUpperCase(),
      z = s.nv ? 118 : 0;
    if (oc) {
      const f2 = cabe(oc, CZ, 24, 1500 - x - z - 20, 400, 0.05);
      a +=
        `<circle cx="${n1(x)}" cy="128" r="4" fill="${p.c}"/>` +
        so(p, txt(oc, x + 14, 136, CZ, f2, p.t, { ls: 0.05, st: 0.8 }));
      x += 14 + mede(oc, CZ, f2, 400, 0.05) + 20;
    }
    if (s.nv)
      a +=
        `<circle cx="${n1(x)}" cy="128" r="4" fill="${p.c}"/>` +
        so(
          p,
          txt('NÍVEL', x + 14, 134, CZ, 17, p.t, { ls: 0.05 }) +
            txt(String(s.nv), x + 82, 140, CZ, 40, p.t, { st: 1.4 }),
        );
    t += Z('id', 996, 100, 520, 54);
  }
  a += `<path d="M104 158H1496" stroke="${p.c}" stroke-width="2"/><path d="M104 163H640M960 163H1496" stroke="${p.c}" stroke-width="1" opacity=".6"/>`;
  K('atr');
  a +=
    placa(104, 238, 206, 42, p, 9, 3) +
    `<g transform="rotate(3 207 259)">${fx(txt('ATRIBUTOS', 207, 268, CZ, 24, p.cr, { a: 'middle', ls: 0.08, st: 0.7 }))}</g><path d="M352 186L322 250L352 316L330 250z" fill="${p.c}"/>`;
  (
    [
      ['f', 404, 224, 3],
      ['m', 384, 270, 0],
      ['e', 404, 316, -2],
    ] as [Ak, number, number, number][]
  ).forEach(([k, x, y, g]) => {
    const N = nAt(s, k).toUpperCase(),
      f = cabe(N, CZ, 38, 170),
      w = mede(N, CZ, f);
    a +=
      so(p, txt(N, x, y, CZ, f, p.t, { r: g, st: 1.1 })) +
      dado(atT(s, k), x + w + 32, y - 13 + (g * w) / 90, 42, p.d, p.n);
    t += Z(`at:${k}`, x - 4, y - 38, w + 62, 46);
  });
  K('bar');
  (['pv', 'pd'] as const).forEach((k, i) => {
    const M = k === 'pv' ? s.pvM : s.pdM,
      y = 214 + i * 84;
    if (!M) return;
    a +=
      placa(646, y - 21, 100, 42, p, 14 + i) +
      fx(txt(nBar(s, k), 678, y + 9, CZ, 25, p.cr, { st: 0.8 })) +
      medalha(762, y, 37, p) +
      txt(String(s[k]), 762, y + 13, CZ, s[k] > 99 ? 28 : 38, p.cr, { a: 'middle', st: 1.1 });
    t += Z(k, 650, y - 38, 152, 76);
    const cs = M > 60 ? 0 : Math.max(10, Math.ceil(M / 2)),
      g = Math.min(24, 300 / Math.max(1, cs));
    if (cs)
      for (let j = 0; j < M; j++) {
        const px = 826 + (j % cs) * g + (j >= cs ? -4 : 0),
          py = y - 12 + Math.floor(j / cs) * 24,
          on = j < s[k];
        a += s.vis.pip
          ? pip(s.vis.pip, px + g / 2, py, g * 0.62, on, p.d)
          : `<path d="M${n1(px + 4)} ${n1(py - 9)}h${n1(g - 3.5)}l-4 17h${n1(-g + 3.5)}z" fill="${on ? p.d : 'none'}" stroke="${p.d}" stroke-opacity="${on ? 1 : 0.5}" stroke-width="1.300"/>`;
        t += Z(`${k}:${j + 1}`, px, py - 12, g, 24);
      }
    else
      a += `<path d="M826 ${y - 9}h230v18h-230z" fill="none" stroke="${p.d}"/><path d="M826 ${y - 9}h${n1((230 * s[k]) / M)}v18H826z" fill="${p.d}"/>`;
  });
  if (s.pa) a += so(p, txt(`Armadura ${s.pa}`, 826, 344, TX, 21, p.t, { w: 800 }));
  K('per');
  a +=
    placa(104, 368, 158, 36, p, 21) +
    fx(txt('PERÍCIAS', 183, 393, CZ, 20, p.cr, { a: 'middle', ls: 0.08, st: 0.6 }));
  const L = perDe(s),
    l0 = Math.min(33.5, 690 / Math.max(1, L.length)),
    e = Math.min(1, l0 / 31),
    lh = l0 * esp(s);
  L.forEach((q, i) => {
    const y = 432 + i * lh,
      on = q.d > 4,
      N = q.n.toUpperCase(),
      f = 20.5 * e;
    a +=
      so(
        p,
        txt(N, 318, y + f * 0.35, TX, cabe(N, TX, f, 212, on ? 800 : 500, 0.03), p.t, {
          a: 'end',
          w: on ? 800 : 500,
          ls: 0.03,
          o: on ? 1 : 0.94,
        }),
      ) +
      dado(q.d, 341, y, 27 * e, on ? p.d : mix(p.d, p.k, 0.3), p.n) +
      txt('+', 367, y + 6, TX, 18 * e, p.t, { a: 'middle' }) +
      dado(atT(s, q.a), 389, y, 21 * e, p.d, p.n) +
      so(
        p,
        txt(nAt(s, q.a).toUpperCase(), 407, y + f * 0.32, TX, 16.5 * e, p.t, { ls: 0.03, w: 700 }),
      );
    t += Z(`per:${q.k}`, 100, y - lh / 2, 390, lh);
  });
  K('hab');
  const X = 516,
    WWW = s.img.u || s.img.r !== 'nada' ? 566 : 960;
  let hs = '',
    th = '';
  for (let q = 1.1; q > 0.42; q -= 0.035) {
    hs = '';
    th = '';
    let y = 368;
    for (const h of s.hab) {
      const N = (h.n || 'Habilidade').toUpperCase(),
        b = barDe(s, h),
        hh = 38 * q,
        bw = 32 * q,
        ex = b ? b.m * bw + 14 * q : 0,
        f = cabe(N, CZ, 24 * q, WWW - ex - 60 * q, 400, 0.05),
        nw = mede(N, CZ, f, 400, 0.05),
        w = nw + 58 * q + ex;
      hs +=
        placa(X, y, w, hh, p, 30 + (Math.round(y) % 20)) +
        txt(N, X + 28 * q, y + hh * 0.5 + f * 0.35, CZ, f, p.cr, { ls: 0.05, st: 0.7 });
      if (etiq(h) && !b)
        hs += so(p, txt(etiq(h), X + w + 12, y + hh * 0.64, TX, 17 * q, p.t, { o: 0.85 }));
      const r = rico(h.x || ' ', X + 4, y + hh + 25 * q, { ...tr(p, 22.5 * q, WWW - 8), cB: p.b });
      th += Z(`hab:${h.id}`, X, y, WWW, hh + r.h + 22 * q);
      if (b)
        for (let j = 0; j < b.m; j++) {
          const bx = X + 36 * q + nw + j * bw;
          hs += `<path d="M${n1(bx)} ${n1(y + 9 * q)}h${n1(bw - 4 * q)}v${n1(20 * q)}h${n1(-bw + 4 * q)}z" fill="${j < b.v ? p.cr : '#000'}" fill-opacity="${j < b.v ? 1 : 0.35}" stroke="${p.mo}" stroke-width="1.300"/>`;
          th += Z(`${b.k}:${j + 1}`, bx - 2, y, bw, hh);
        }
      hs += so(p, r.svg);
      y += hh + 25 * q + r.h + 15 * q;
    }
    const it = s.it.filter((z) => z.n);
    if (it.length) {
      const N = 'EQUIPAMENTO',
        f = 22 * q,
        w = mede(N, CZ, f, 400, 0.05) + 58 * q,
        r = rico(
          it.map((z) => `*${z.n}*${z.x ? ` (${z.x})` : ''}`).join(', ') + '.',
          X + 18,
          y + 62 * q,
          { ...tr(p, 20 * q, WWW - 36), cB: p.b },
        );
      hs +=
        `<path d="M${X} ${n1(y + 18 * q)}h${WWW}v${n1(r.h + 48 * q)}h${-WWW}z" fill="${p.pl}" fill-opacity="${p.claro ? 0.12 : 0.72}" stroke="${p.mo}" stroke-opacity=".6" stroke-width="1.500"/>` +
        placa(X + 12, y, w, 36 * q, p, 51) +
        txt(N, X + 12 + 28 * q, y + 25.5 * q, CZ, f, p.cr, { ls: 0.05, st: 0.7 }) +
        r.svg;
      th += Z('itens', X, y, WWW, r.h + 70 * q);
      y += r.h + 70 * q;
    }
    if (y < 1128) break;
  }
  a += hs;
  t += th || Z('hab', X, 368, WWW, 200);
  const ar = arruma(s.vis, 7, mk, a, t);
  return {
    w: W,
    h: H,
    c: [
      guarda(ch(p, 'v'), () => vale(p)),
      retrato(
        s.img,
        1318,
        H - 40 - al,
        al,
        s.vis.rec || (p.claro ? '#fff2cf' : '#160c06'),
        6,
        p.claro && !!s.img.u,
        W,
        H,
        s.vis.sem,
        p.c,
      ),
      s.vis.semM ? '' : quadro(p, true),
      ar.a,
    ],
    toque: Z('img', 1100, 170, 440, 960) + ar.t,
  };
}
export function verso7(s: S): Folha {
  const p = cor7(s),
    q = costasG(
      s,
      { ...p, b: p.claro ? p.b : mix(p.c, '#ffffff', 0.25) },
      {
        x: 104,
        y: 92,
        w: 880,
        b: 1118,
        ix: 1060,
        iy: 104,
        iw: 424,
        ib: 1100,
        nf: nfDe(s, 'cin'),
        cab: cab7(p),
        pip: 'l',
      },
    );
  return {
    w: W,
    h: H,
    c: [
      guarda(ch(p, 'v'), () => vale(p)) +
        `<rect width="${W}" height="${H}" fill="${p.claro ? p.k : '#0f0804'}" opacity=".5"/><path d="M1034 88H1510V1114H1034z" fill="${p.pl}" fill-opacity="${p.claro ? 0.14 : 0.7}" stroke="${p.mo}" stroke-width="2"/>`,
      s.vis.semM ? '' : quadro(p, false),
      q.a,
    ],
    toque: q.t,
  };
}
void AT;
