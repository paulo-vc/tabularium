/* Modelos próprios desta ficha: Areia, Cordel e Fita. Tudo desenhado aqui. */
import { atT, corF, perDe, type F, type S } from './tipos';
import { Z, arruma, esp, lum, mix, nfDe, retrato, type Folha, type Mk } from './folhas';
import { blocos, coluna, corre, costasG, marcas, nomeEm, tr, type Tm } from './motor';
import { MF, cabe, fx, mede, rico, rnd, txt } from './traco';
const n1 = (v: number) => v.toFixed(1),
  P = (l: number[][], z = true) =>
    l.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('') + (z ? 'z' : '');
const nas = (c: string) => (lum(c) < 0.42 ? '#fff6e6' : '#140b06');
const sub = (s: S) => [s.perf, s.voc || s.ocup, s.nv ? `Nível ${s.nv}` : ''].filter(Boolean);
/* ================= Areia ================= */
const AM = 'El Messiri',
  TX = 'Alegreya Sans';
interface Pa extends Tm {
  r: string;
  mo: string;
  ceu: string[];
  claro: boolean;
}
const cor7 = (f: F): Pa => {
  const v = f.vis,
    l = v.claro,
    c = corF(f),
    d = v.dad || c,
    k = v.fun || (l ? '#f1dfba' : '#0c1128');
  return {
    c,
    k,
    d,
    n: nas(d),
    t: v.let || (l ? '#2a1a10' : '#fbeed6'),
    b: l ? mix(c, '#3a1508', 0.45) : mix(c, '#fff0c8', 0.35),
    ti: AM,
    tw: 700,
    tx: TX,
    bw: 800,
    r: l ? '#1f8f8a' : '#2fb3a8',
    mo: v.mol || c,
    claro: l,
    ceu: l
      ? [mix(k, '#ffffff', 0.35), k, mix(k, '#e0a050', 0.4)]
      : [k, mix(k, '#5a2350', 0.42), mix(k, '#c2552a', 0.42)],
  };
};
/** Estrela de oito pontas. */
export const khatam = (x: number, y: number, r: number, g = 0.3927) =>
  P(
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8 + g,
        q = i % 2 ? r * 0.765 : r;
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    }),
  );
/** Faixa de estrelas ligadas, no jeito dos azulejos. */
function azulejo(x: number, y: number, w: number, h: number, p: Pa, vert = false) {
  const L = vert ? h : w,
    e = vert ? w : h,
    n = Math.max(1, Math.round(L / e)),
    q = L / n;
  let a = '',
    b = '',
    c = '';
  for (let i = 0; i < n; i++) {
    const m = q * (i + 0.5),
      cx = vert ? x + e / 2 : x + m,
      cy = vert ? y + m : y + e / 2;
    a += khatam(cx, cy, e * 0.44, 0);
    b += khatam(cx, cy, e * 0.21);
    const s = vert ? [cx, cy + q / 2] : [cx + q / 2, cy];
    if (i < n - 1)
      c += `M${n1(s[0])} ${n1(s[1] - e * 0.17)}l${n1(e * 0.1)} ${n1(e * 0.17)}l${n1(-e * 0.1)} ${n1(e * 0.17)}l${n1(-e * 0.1)} ${n1(-e * 0.17)}z`;
    const o = e * 0.3;
    for (const [dx, dy] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      c += `M${n1(cx + dx * o)} ${n1(cy + dy * o)}L${n1(cx + dx * e * 0.5)} ${n1(cy + dy * e * 0.5)}`;
  }
  return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${mix(p.r, p.k, p.claro ? 0.25 : 0.68)}"/><path d="${a}" fill="${mix(p.k, p.r, 0.12)}" stroke="${p.mo}" stroke-width="${n1(e * 0.05)}"/><path d="${c}" fill="none" stroke="${p.mo}" stroke-width="${n1(e * 0.05)}"/><path d="${b}" fill="${p.mo}"/><path d="M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}z" fill="none" stroke="${p.mo}" stroke-width="2.500"/>`;
}
/** Dunas: cada camada tem o lado da luz e o da sombra. */
function dunas(x: number, y: number, w: number, h: number, p: Pa, s: number, n = 4) {
  const r = rnd(s * 97 + 3),
    lz = p.claro ? '#d99a4e' : mix(p.c, '#7a3418', 0.45);
  let o = '';
  for (let i = 0; i < n; i++) {
    const by = y + (h * i) / n,
      am = (h / n) * (0.9 + r() * 0.7),
      cr = x + w * (0.15 + r() * 0.7),
      cor = mix(lz, p.claro ? '#f3dba8' : p.k, p.claro ? 0.5 - i * 0.12 : 0.32 + i * 0.16),
      c2 = mix(cor, p.claro ? '#8a4a1e' : '#05060f', 0.34);
    o += `<path d="M${n1(x)} ${n1(by + am * 0.8)}C${n1(x + (cr - x) * 0.5)} ${n1(by + am * 0.7)} ${n1(cr - w * 0.12)} ${n1(by)} ${n1(cr)} ${n1(by)}C${n1(cr + w * 0.14)} ${n1(by + am * 0.1)} ${n1(cr + w * 0.24)} ${n1(by + am)} ${n1(x + w)} ${n1(by + am * 0.6)}V${n1(y + h)}H${n1(x)}z" fill="${cor}"/><path d="M${n1(cr)} ${n1(by)}C${n1(cr - w * 0.03)} ${n1(by + am * 0.5)} ${n1(cr + w * 0.1)} ${n1(by + am * 0.8)} ${n1(cr - w * 0.04)} ${n1(by + am * 1.9)}C${n1(cr + w * 0.2)} ${n1(by + am * 1.7)} ${n1(cr + w * 0.3)} ${n1(by + am * 1.4)} ${n1(x + w)} ${n1(by + am * 1.2)}V${n1(by + am * 0.6)}C${n1(cr + w * 0.24)} ${n1(by + am)} ${n1(cr + w * 0.14)} ${n1(by + am * 0.1)} ${n1(cr)} ${n1(by)}z" fill="${c2}" opacity=".6"/>`;
    let on = '';
    for (let j = 0; j < 9; j++) {
      const ox = x + r() * w,
        oy = by + am * (1 + r());
      on += `M${n1(ox)} ${n1(oy)}q${n1(w * 0.03)} ${n1(-4)} ${n1(w * 0.06)} 0t${n1(w * 0.06)} 0`;
    }
    o += `<path d="${on}" fill="none" stroke="${mix(cor, '#ffe2a8', 0.3)}" stroke-opacity=".3" stroke-width="1.300"/>`;
  }
  return o;
}
/** Palmeira ao longe. */
function palma(x: number, y: number, h: number, s: number) {
  const r = rnd(s * 13 + 1),
    tx = x + h * 0.1;
  let d = `M${n1(x - h * 0.025)} ${n1(y)}Q${n1(x + h * 0.02)} ${n1(y - h * 0.5)} ${n1(tx - h * 0.012)} ${n1(y - h)}h${n1(h * 0.024)}Q${n1(x + h * 0.07)} ${n1(y - h * 0.5)} ${n1(x + h * 0.03)} ${n1(y)}z`;
  for (let i = 0; i < 11; i++) {
    const a = -3.3 + i * 0.35 + r() * 0.15,
      L = h * (0.38 + r() * 0.12),
      ex = tx + Math.cos(a) * L,
      ey = y - h + Math.sin(a) * L * 0.55 + L * 0.42,
      mx = tx + Math.cos(a) * L * 0.6,
      my = y - h + Math.sin(a) * L * 0.75;
    d += `M${n1(tx)} ${n1(y - h)}Q${n1(mx)} ${n1(my - h * 0.03)} ${n1(ex)} ${n1(ey)}Q${n1(mx)} ${n1(my + h * 0.05)} ${n1(tx)} ${n1(y - h + 3)}z`;
  }
  return d;
}
/** Cidade no horizonte: cúpulas, torres e muros. */
function cidade(x: number, y: number, w: number, s: number) {
  const r = rnd(s * 41 + 9);
  let d = '',
    q = x;
  while (q < x + w) {
    const l = 16 + r() * 30,
      h = 14 + r() * 34,
      z = r();
    d += `M${n1(q)} ${n1(y)}v${n1(-h)}h${n1(l)}v${n1(h)}z`;
    if (z > 0.72) {
      const tl = l * 0.34,
        th = h + 34 + r() * 30,
        tx = q + l * 0.5;
      d += `M${n1(tx - tl / 2)} ${n1(y)}v${n1(-th)}h${n1(-2)}v-5h${n1(tl + 4)}v5h-2v${n1(th)}zM${n1(tx - tl * 0.32)} ${n1(y - th - 5)}v-9q${n1(tl * 0.32)} -12 ${n1(tl * 0.64)} 0v9z`;
    } else if (z > 0.4)
      d += `M${n1(q + l * 0.1)} ${n1(y - h)}C${n1(q - l * 0.05)} ${n1(y - h - l * 0.5)} ${n1(q + l * 0.35)} ${n1(y - h - l * 0.6)} ${n1(q + l * 0.5)} ${n1(y - h - l * 0.92)}C${n1(q + l * 0.65)} ${n1(y - h - l * 0.6)} ${n1(q + l * 1.05)} ${n1(y - h - l * 0.5)} ${n1(q + l * 0.9)} ${n1(y - h)}z`;
    q += l * 0.94;
  }
  return d;
}
/** Arco de ferradura com aduelas de duas cores. Devolve o vão e o desenho. */
function arco(cx: number, cy: number, r: number, base: number, p: Pa) {
  const g = 0.46,
    N = 23,
    R = r * 1.2,
    a0 = Math.PI - g,
    tot = Math.PI + 2 * g,
    pt = (i: number, q: number) => {
      const a = a0 + (tot * i) / N;
      return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
    };
  let v1 = '',
    v2 = '';
  for (let i = 0; i < N; i++) {
    const z = P([
      pt(i, r),
      pt(i, R),
      pt(i + 0.5, R * 1.004),
      pt(i + 1, R),
      pt(i + 1, r),
      pt(i + 0.5, r * 1.004),
    ]);
    if (i % 2) v2 += z;
    else v1 += z;
  }
  const j = Math.cos(g) * r,
    jy = cy + Math.sin(g) * r,
    vao = `M${n1(cx - j)} ${base}V${n1(jy)}A${r} ${r} 0 1 1 ${n1(cx + j)} ${n1(jy)}V${base}z`,
    cl = 30;
  const col = (x: number) =>
    `<path d="M${n1(x - cl / 2)} ${n1(jy + 34)}h${cl}V${base - 20}h${-cl}z" fill="${mix(p.mo, p.k, 0.45)}"/><path d="M${n1(x - cl / 2 + 5)} ${n1(jy + 34)}h6V${base - 20}h-6z" fill="${mix(p.mo, '#ffffff', 0.25)}" opacity=".6"/><path d="M${n1(x - cl * 0.9)} ${n1(jy)}h${n1(cl * 1.8)}l-9 18v16h${n1(-cl * 1.8 + 18)}v-16z" fill="${p.mo}"/><path d="M${n1(x - cl * 0.8)} ${base}h${n1(cl * 1.6)}v-10h-6v-10h${n1(-cl * 1.6 + 12)}v10h-6z" fill="${p.mo}"/>`;
  return {
    vao,
    j,
    svg: `<path d="${v1}" fill="${p.claro ? '#b5442c' : mix('#b0402a', p.k, 0.12)}"/><path d="${v2}" fill="${p.claro ? '#fbecc9' : '#e9cf9b'}"/><path d="${P(
      Array.from({ length: N + 1 }, (_, i) => pt(i, R)),
      false,
    )}" fill="none" stroke="${p.mo}" stroke-width="7"/><path d="${P(
      Array.from({ length: N + 1 }, (_, i) => pt(i, r)),
      false,
    )}" fill="none" stroke="${p.mo}" stroke-width="5"/>${col(cx - j - cl * 0.55)}${col(cx + j + cl * 0.55)}`,
  };
}
const memo = new Map<string, string>(),
  guarda = (k: string, g: () => string) => {
    let v = memo.get(k);
    if (!v) {
      if (memo.size > 14) memo.clear();
      v = g();
      memo.set(k, v);
    }
    return v;
  };
const chave = (p: Tm & { mo?: string; claro?: boolean }) =>
  `${p.c}|${p.k}|${p.t}|${p.mo}|${p.claro}`;
const chao7 = (p: Pa, W: number, H: number, sem: boolean) =>
  guarda(`7|${chave(p)}|${sem}`, () => {
    const r = rnd(551);
    let e = '',
      e2 = '',
      ar = '';
    for (let i = 0; i < 230; i++) {
      const z = r();
      e += `M${n1(r() * W)} ${n1(r() * H * 0.72)}h${n1(0.8 + z * z * 2.2)}`;
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * W,
        y = r() * H * 0.5,
        s = 4 + r() * 5;
      e2 += `M${n1(x)} ${n1(y - s)}L${n1(x + s * 0.18)} ${n1(y - s * 0.18)}L${n1(x + s)} ${n1(y)}L${n1(x + s * 0.18)} ${n1(y + s * 0.18)}L${n1(x)} ${n1(y + s)}L${n1(x - s * 0.18)} ${n1(y + s * 0.18)}L${n1(x - s)} ${n1(y)}L${n1(x - s * 0.18)} ${n1(y - s * 0.18)}z`;
    }
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 13; x++)
        ar +=
          khatam(x * 132 + (y % 2 ? 66 : 0), y * 132 + 60, 52, 0) +
          khatam(x * 132 + (y % 2 ? 66 : 0), y * 132 + 60, 24);
    return `<defs><linearGradient id="a7" x2="0" y2="1"><stop stop-color="${p.ceu[0]}"/><stop offset=".6" stop-color="${p.ceu[1]}"/><stop offset="1" stop-color="${p.ceu[2]}"/></linearGradient><linearGradient id="a8" x2="0" y2="1"><stop stop-color="${p.claro ? '#8ec5cf' : '#141a44'}"/><stop offset=".5" stop-color="${p.claro ? '#f6dca0' : '#7a2c4a'}"/><stop offset="1" stop-color="${p.claro ? '#f0b25c' : '#f08a3a'}"/></linearGradient><radialGradient id="a9"><stop stop-color="${p.claro ? '#ffffff' : '#ffd98a'}" stop-opacity=".95"/><stop offset="1" stop-color="${p.claro ? '#ffffff' : '#ff9a4a'}" stop-opacity="0"/></radialGradient><linearGradient id="af"><stop stop-color="${p.c}"/><stop offset=".7" stop-color="${p.c}" stop-opacity=".6"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/><rect width="${W}" height="${H}" fill="url(#a7)"/>${p.claro ? '' : `<path d="${e}" stroke="#ffe9c4" stroke-opacity=".6" stroke-width="1.700"/><path d="${e2}" fill="#ffe9c4" opacity=".8"/>`}<path d="${ar}" fill="none" stroke="${p.mo}" stroke-opacity="${p.claro ? 0.16 : 0.07}" stroke-width="1.600"/><g opacity="${p.claro ? 0.7 : 0.8}">${dunas(0, H * 0.84, W, H * 0.18, p, 4, 3)}</g>${MF}${sem ? '' : azulejo(26, 24, W - 52, 40, p) + azulejo(26, H - 64, W - 52, 40, p) + azulejo(26, 64, 40, H - 128, p, true) + azulejo(W - 66, 64, 40, H - 128, p, true) + `<path d="M74 72H${W - 74}V${H - 72}H74z" fill="none" stroke="${p.mo}" stroke-width="1.600" opacity=".7"/>`}`;
  });
const cab7 = (p: Pa) => (n: string, x: number, y: number, q: number, w: number) => {
  const f = cabe(n, AM, 30 * q, w - 40 * q, 700),
    l = mede(n, AM, f, 700);
  return {
    h: 42 * q,
    w: 30 * q + l,
    s:
      `<path d="${khatam(x + 11 * q, y + 15 * q, 12 * q, 0)}" fill="${p.c}"/><path d="${khatam(x + 11 * q, y + 15 * q, 5 * q)}" fill="${p.k}"/>` +
      txt(n, x + 30 * q, y + 25 * q, AM, f, p.b, { w: 700 }),
  };
};
export function folha14(s: S): Folha {
  const W = 1600,
    H = 1193,
    p = cor7(s),
    CX = 322,
    CY = 372,
    R = 204,
    B = 1112,
    A = arco(CX, CY, R, B, p);
  const al = Math.min(890, s.img.u && s.img.w ? (500 * s.img.h) / s.img.w : 860);
  let a = '',
    t = '';
  const mk: Mk = [],
    K = (k: string) => mk.push([k, a.length, t.length]),
    X = 600,
    WW = 916;
  K('cab');
  const n = nomeEm(s.nome || 'Sem nome', X, 172, 104, WW, nfDe(s, 'mes'), p.t);
  a += n.s;
  t += Z('nome', X - 6, 92, Math.max(240, n.w), 96);
  a += `<path d="M${X} 194h${WW}v3H${X}z" fill="url(#af)"/><path d="${khatam(X + WW * 0.5, 195, 11, 0)}" fill="${p.c}"/>`;
  let x = X;
  sub(s).forEach((q, i) => {
    if (i) {
      a += `<path d="${khatam(x + 14, 225, 6, 0)}" fill="${p.c}"/>`;
      x += 30;
    }
    a += txt(q, x, 235, AM, 27, i ? p.t : p.b, { w: 600 });
    x += mede(q, AM, 27, 600) + 4;
  });
  t += Z('id', X - 6, 206, x - X + 12, 40);
  K('bar');
  (['pv', 'pd'] as const).forEach((k, i) => {
    const M = k === 'pv' ? s.pvM : s.pdM;
    if (!M) return;
    const bx = X + i * (WW / 2 + 8),
      w = WW / 2 - 8,
      cr = i ? p.r : p.c,
      v = s[k],
      nm = s.rot[k] || k.toUpperCase(),
      wn = mede(String(v), AM, 50, 700);
    a +=
      `<path d="M${bx} 266h${w}v92h${-w}z" fill="${p.claro ? '#ffffff' : p.k}" fill-opacity=".5" stroke="${cr}" stroke-opacity=".6" stroke-width="1.600"/>` +
      fx(txt(nm, bx + 14, 292, AM, 21, mix(cr, p.t, 0.3), { w: 700 })) +
      txt(String(v), bx + 14, 342, AM, 50, p.t, { w: 700 }) +
      txt(`/${M}`, bx + 20 + wn, 342, TX, 21, p.t, { o: 0.7 });
    t += Z(k, bx, 266, 100, 92);
    const m = marcas(s, k, bx + 108, M > 90 ? 304 : 276, w - 122, 74, cr, 'l');
    a += m.a;
    t += m.t;
  });
  if (s.pa) a += txt(`Armadura ${s.pa}`, X + WW, 235, AM, 24, p.b, { a: 'end', w: 600 });
  const L = perDe(s),
    mx = Math.max(...['f', 'm', 'e'].map((k) => L.filter((q) => q.a === k).length)),
    lh = Math.min(31, 300 / Math.max(1, mx)) * esp(s);
  let fim = 0;
  (['f', 'm', 'e'] as const).forEach((k, i) => {
    K('g' + k);
    const c = coluna(s, k, X + i * 312, 386, 288, lh, p, {
      linha: `<path d="M${X + i * 312} 446h288" stroke="${p.c}" stroke-width="2"/><path d="M${X + i * 312} 451h288" stroke="${p.r}" stroke-width="1.200"/>`,
    });
    a += c.a;
    t += c.t;
    fim = Math.max(fim, 386 + c.h);
  });
  K('hab');
  const y0 = fim + 16,
    h = corre(
      blocos(s),
      [
        { x: X, y: y0, w: 442, b: 1100 },
        { x: X + 474, y: y0, w: 442, b: 1100 },
      ],
      p,
      cab7(p),
      { fs: 22, pip: 'l', eq: true, mx: 1.18 },
    );
  a += h.a;
  t += h.t || Z('hab', X, y0, WW, 200);
  const ar = arruma(s.vis, 14, mk, a, t),
    dd = (z: string) =>
      `<defs><clipPath id="a7c"><path d="${A.vao}"/></clipPath></defs><g clip-path="url(#a7c)">${z}</g>`;
  return {
    w: W,
    h: H,
    c: [
      chao7(p, W, H, s.vis.semM),
      dd(
        `<path d="${A.vao}" fill="url(#a8)"/><circle cx="${CX}" cy="${CY + 10}" r="190" fill="url(#a9)" opacity=".7"/><circle cx="${CX}" cy="${CY + 10}" r="96" fill="${p.claro ? '#fffdf2' : '#ffcf7a'}"/><path d="${cidade(110, 812, 420, 6)}" fill="${p.claro ? '#c98f56' : '#3a1730'}"/><path d="${palma(170, 846, 170, 3)}${palma(470, 852, 130, 8)}" fill="${p.claro ? '#8a5a30' : '#240d22'}"/>${dunas(100, 800, 440, 330, p, 9, 4)}`,
      ),
      dd(
        retrato(
          s.img,
          CX,
          B - al + 14,
          al,
          s.vis.rec || (p.claro ? '#fff2cf' : '#1a0b18'),
          6,
          p.claro && !!s.img.u,
          W,
          H,
          s.vis.sem,
          p.c,
        ),
      ),
      A.svg,
      ar.a,
    ],
    toque: Z('img', CX - 170, 230, 340, 870) + ar.t,
  };
}
export function verso14(s: S): Folha {
  const W = 1600,
    H = 1193,
    p = cor7(s),
    q = costasG(s, p, {
      x: 112,
      y: 96,
      w: 880,
      b: 1092,
      ix: 1056,
      iy: 108,
      iw: 440,
      ib: 1088,
      nf: nfDe(s, 'mes'),
      cab: cab7(p),
      pip: 'l',
    });
  return {
    w: W,
    h: H,
    c: [
      chao7(p, W, H, s.vis.semM),
      `<path d="M1024 92H1522V1100H1024z" fill="${p.claro ? '#ffffff' : p.k}" fill-opacity=".55" stroke="${p.mo}" stroke-width="1.600"/>`,
      q.a,
    ],
    toque: q.t,
  };
}
/* ================= Cordel ================= */
const VT = 'VT323';
interface Pf extends Tm {
  mo: string;
  r: string;
  g: string;
  claro: boolean;
}
export const cor13 = (f: F): Pf => {
  const v = f.vis,
    c = corF(f),
    l = v.claro,
    d = v.dad || c,
    k = v.fun || (l ? '#d9dde0' : '#06070d');
  return {
    c,
    k,
    d,
    n: nas(d),
    t: v.let || (l ? '#0b1016' : '#e8f3f2'),
    b: l ? mix(c, '#000000', 0.45) : c,
    ti: VT,
    tw: 400,
    tx: VT,
    bw: 400,
    esc: 1.2,
    ent: 1.06,
    mo: v.mol || c,
    r: l ? '#a01850' : '#ff4f8f',
    g: mix(c, '#ffd84a', 0.8),
    claro: l,
  };
};
/** Fundo de tubo: linhas, chuvisco e uma faixa de imagem quebrada. */
export const chao13 = (p: Pf, W: number, H: number, s = 3) =>
  guarda(`13|${chave(p)}|${W}|${s}`, () => {
    const r = rnd(s * 71 + 3);
    let l = '',
      n = '',
      q = '';
    for (let y = 0; y < H; y += 5) l += `M0 ${y}H${W}`;
    for (let i = 0; i < 700; i++) n += `M${n1(r() * W)} ${n1(r() * H)}h${n1(1 + r() * r() * 26)}`;
    for (let i = 0; i < 90; i++) {
      const y = H * 0.945 + r() * 26;
      q += `M${n1(r() * W)} ${n1(y)}h${n1(10 + r() * 130)}`;
    }
    return `<defs><radialGradient id="fv" cx=".5" cy=".46" r=".75"><stop stop-color="${mix(p.k, p.claro ? '#ffffff' : '#27407a', p.claro ? 0.5 : 0.42)}"/><stop offset="1" stop-color="${p.k}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#fv)"/><path d="${n}" stroke="${p.t}" stroke-opacity=".12" stroke-width="2"/><path d="${q}" stroke="${p.t}" stroke-opacity=".28" stroke-width="2.500"/><path d="${l}" stroke="${p.claro ? '#000000' : p.c}" stroke-opacity=".075" stroke-width="2"/>${MF}`;
  });
/** Cor fora de registro: a imagem sai três vezes, uma de cada cor. */
export const croma = (z: string, c: string, r: string, d: number, W: number, H: number) => {
  const f = (id: string, cor: string) => {
      const v = [1, 3, 5].map((i) => (parseInt(cor.slice(i, i + 2), 16) / 255).toFixed(2));
      return `<filter id="${id}" filterUnits="userSpaceOnUse" x="-40" y="0" width="${W + 80}" height="${H}" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 ${v[0]} 0 0 0 0 ${v[1]} 0 0 0 0 ${v[2]} 0 0 0 .75 0"/></filter>`;
    },
    z2 = z.replace(/ id="(\w+)"/g, ' id="$1b"').replace(/url\(#(\w+)\)/g, 'url(#$1b)'),
    z3 = z.replace(/ id="(\w+)"/g, ' id="$1d"').replace(/url\(#(\w+)\)/g, 'url(#$1d)');
  return `<defs>${f('fr1', c)}${f('fr2', r)}</defs><g filter="url(#fr1)"><g transform="translate(${-d} 0)">${z2}</g></g><g filter="url(#fr2)"><g transform="translate(${d} 0)">${z3}</g></g>${z}`;
};
const cab13 = (p: Pf) => (n: string, x: number, y: number, q: number, w: number) => {
  const N = `> ${n}`,
    f = cabe(N, VT, 35 * q, w);
  return { h: 38 * q, w: mede(N, VT, f), s: txt(N, x, y + 26 * q, VT, f, p.b) };
};
/** Fita cassete com etiqueta. */
const fitaK = (x: number, y: number, w: number, h: number, p: Pf) => {
  const R = h * 0.2,
    cy = y + h * 0.62,
    rl = (cx: number) => {
      let d = '';
      for (let i = 0; i < 6; i++) {
        const a = i * 1.0472;
        d += `M${n1(cx + Math.cos(a) * R * 0.42)} ${n1(cy + Math.sin(a) * R * 0.42)}L${n1(cx + Math.cos(a) * R * 0.72)} ${n1(cy + Math.sin(a) * R * 0.72)}`;
      }
      return `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(R)}" fill="${p.k}" stroke="${p.t}" stroke-width="2.500"/><circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(R * 0.4)}" fill="${p.t}"/><path d="${d}" stroke="${p.t}" stroke-width="4"/>`;
    };
  return `<path d="M${x + 8} ${y}h${w - 16}l8 8v${h - 16}l-8 8h${-w + 16}l-8 -8v${-h + 16}z" fill="${mix(p.k, p.t, 0.14)}" stroke="${p.t}" stroke-width="2.500"/><path d="M${x + 16} ${y + 12}h${w - 32}v${n1(h * 0.24)}h${-w + 32}z" fill="${p.t}"/><path d="M${x + 16} ${n1(y + 12 + h * 0.24)}h${w - 32}v6h${-w + 32}z" fill="${p.c}"/><path d="M${n1(x + w * 0.2)} ${n1(cy - h * 0.16)}h${n1(w * 0.6)}v${n1(h * 0.32)}h${n1(-w * 0.6)}z" fill="${p.k}" stroke="${p.t}" stroke-width="2"/>${rl(x + w * 0.31)}${rl(x + w * 0.69)}`;
};
/** Barra de cores de teste. */
const barras = (x: number, y: number, w: number, h: number, p: Pf) =>
  ['#e8e8e8', '#e6d74a', p.c, '#4ed36a', '#c84fd0', p.r, '#3f62e0']
    .map(
      (c, i) =>
        `<path d="M${n1(x + (w / 7) * i)} ${y}h${n1(w / 7 + 0.5)}v${h}h${n1(-w / 7 - 0.5)}z" fill="${c}"/>`,
    )
    .join('');
/** Janela nova: título com listras, sombra dura atrás. */
const jn = (x: number, y: number, w: number, h: number, n: string, p: Pf, c = p.mo, dir = '') => {
  let l = '';
  for (let i = 0; i < 4; i++)
    l += `M${n1(x + 22 + mede(n, VT, 29))} ${y + 9 + i * 5}H${x + w - 58 - (dir ? mede(dir, VT, 27) + 14 : 0)}`;
  return (
    `<path d="M${x + 7} ${y + 8}h${w}v${h}h${-w}z" fill="${c}" opacity=".2"/><path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${p.k}" fill-opacity=".86" stroke="${c}" stroke-width="2.500"/><path d="M${x} ${y}h${w}v33h${-w}z" fill="${c}"/><path d="${l}" stroke="${nas(c)}" stroke-width="1.600" opacity=".4"/>` +
    txt(n, x + 11, y + 25, VT, 29, nas(c)) +
    (dir ? txt(dir, x + w - 56, y + 25, VT, 27, nas(c), { a: 'end' }) : '') +
    `<path d="M${x + w - 25} ${y + 9}l15 15m0 -15l-15 15M${x + w - 48} ${y + 23}h14" stroke="${nas(c)}" stroke-width="2.800" fill="none"/>`
  );
};
export function folha13(s: S): Folha {
  const W = 1600,
    H = 1000,
    p = cor13(s),
    nf = nfDe(s, 'vt'),
    p2 = { ...p, esc: 1.2 };
  let a = '',
    t = '';
  const mk: Mk = [],
    K = (k: string) => mk.push([k, a.length, t.length]);
  K('cab');
  const N = nf[0] === VT ? (s.nome || 'Sem nome').toUpperCase() : s.nome || 'Sem nome',
    n = nomeEm(N, 206, 112, 104, 780, nf, p.t),
    e = (dx: number, c: string) =>
      txt(N, n.x + dx, 112, nf[0], n.f, c, { w: nf[1], sx: nf[2], ls: 0.01, o: 0.85 });
  a += fx(fitaK(40, 34, 146, 106, p)) + e(-5, p.c) + e(5, p.r) + n.s;
  t += Z('nome', 200, 34, n.w + 10, 84);
  a += txt(sub(s).join(' / '), 208, 148, VT, 34, p.b);
  t += Z('id', 204, 122, 700, 36);
  K('bar');
  (['pv', 'pd'] as const).forEach((k, i) => {
    const M = k === 'pv' ? s.pvM : s.pdM;
    if (!M) return;
    const y = 34 + i * 58,
      x = 1010,
      w = 550,
      cr = i ? p.r : p.c,
      nm = s.rot[k] || k.toUpperCase();
    a +=
      `<path d="M${x} ${y}h${w}v48h${-w}z" fill="${p.k}" fill-opacity=".8" stroke="${cr}" stroke-width="2.500"/><path d="M${x} ${y}h148v48h-148z" fill="${cr}"/>` +
      txt(nm, x + 10, y + 34, VT, 38, nas(cr)) +
      txt(`${s[k]}/${M}`, x + 138, y + 34, VT, 38, nas(cr), { a: 'end' });
    t += Z(k, x, y, 148, 48);
    const X = x + 158,
      B = w - 168;
    if (M <= 60) {
      const g = B / M;
      for (let j = 0; j < M; j++) {
        a += `<path d="M${n1(X + j * g)} ${y + 9}h${n1(g - Math.min(4, g * 0.25))}v30h${n1(-g + Math.min(4, g * 0.25))}z" ${j < s[k] ? `fill="${cr}"` : `fill="${cr}" fill-opacity=".16"`}/>`;
        t += Z(`${k}:${j + 1}`, X + j * g, y, g, 48);
      }
    } else
      a += `<path d="M${X} ${y + 9}h${B}v30h${-B}z" fill="${cr}" fill-opacity=".16"/><path d="M${X} ${y + 9}h${n1((B * s[k]) / M)}v30H${X}z" fill="${cr}"/>`;
  });
  const im0 = [40, 182, 420, 766],
    L = perDe(s),
    mx = Math.max(...['f', 'm', 'e'].map((k) => L.filter((q) => q.a === k).length)),
    lh = Math.min(33, 300 / Math.max(1, mx)) * esp(s),
    wj = 356,
    hj = 33 + 66 + mx * lh + 14;
  (['f', 'm', 'e'] as const).forEach((k, i) => {
    K('g' + k);
    const x = 482 + i * (wj + 5),
      y = 182,
      c = [p.c, p.g, p.r][i],
      w = wj - 11;
    const cl = coluna(
      s,
      k,
      x + 13,
      y + 39,
      w - 26,
      lh,
      { ...p2, d: s.vis.dad || c, n: nas(s.vis.dad || c) },
      {
        cab: 58,
        linha: `<path d="M${x + 13} ${y + 95}h${w - 26}" stroke="${c}" stroke-width="2" stroke-dasharray="9 5"/>`,
      },
    );
    a += jn(x, y, w, hj, ['CORPO.EXE', 'MENTE.EXE', 'ALMA.EXE'][i], p, c) + cl.a;
    t += cl.t;
  });
  K('hab');
  const y1 = 182 + hj + 22,
    hb = 948 - y1,
    it = s.it.filter((q) => q.n),
    wh = it.length ? 722 : 1078;
  a += jn(482, y1, wh, hb, 'HABILIDADES.TXT', p, p.mo);
  {
    const cw = (wh - 52) / 2,
      h = corre(
        blocos(s),
        [
          { x: 500, y: y1 + 48, w: cw, b: 936 },
          { x: 516 + cw, y: y1 + 48, w: cw, b: 936 },
        ],
        p,
        cab13(p),
        { fs: 21, pip: 'q', mx: 1.25, eq: true, gap: 16 },
      );
    a += h.a;
    t += h.t || Z('hab', 482, y1, wh, hb);
  }
  if (it.length) {
    const x = 1220,
      w = 340;
    a += jn(x, y1, w, hb, 'MOCHILA', p, p.g, `${s.it.reduce((q, z) => q + z.e, 0)}/${s.cap}`);
    const l2 = Math.min(84, (hb - 44) / it.length);
    it.forEach((q, i) => {
      const y = y1 + 42 + i * l2,
        d = q.x && l2 > 40;
      if (q.u)
        a += `<image href="${q.u}" x="${x + 12}" y="${n1(y + 4)}" width="${n1(l2 - 10)}" height="${n1(l2 - 10)}"/>`;
      const z = x + 12 + (q.u ? l2 : 0),
        m = w - 50 - (q.u ? l2 : 0);
      a +=
        txt(q.n, z, y + l2 * (d ? 0.42 : 0.66), VT, cabe(q.n, VT, Math.min(29, l2 * 0.6), m), p.t) +
        txt(String(q.e), x + w - 14, y + l2 * 0.6, VT, Math.min(31, l2 * 0.62), p.g, { a: 'end' });
      if (d) {
        let fz = 23;
        while (
          fz > 12 &&
          rico(q.x, 0, 0, { ...tr(p, fz, m), fs: fz, lh: fz * 0.95 }).n > (l2 > 54 ? 2 : 1)
        )
          fz -= 0.5;
        a += `<g opacity=".75">${rico(q.x, z, y + l2 * 0.42 + fz * 0.95, { ...tr(p, fz, m), fs: fz, lh: fz * 0.9 }).svg}</g>`;
      }
      a += `<path d="M${x + 12} ${n1(y + l2 - 1)}h${w - 24}" stroke="${p.g}" stroke-opacity=".3" stroke-dasharray="4 5"/>`;
    });
    t += Z('itens', x, y1, w, hb);
  }
  if (s.pa) a += txt(`ARMADURA ${s.pa}`, 988, 148, VT, 32, p.g, { a: 'end' });
  const ar = arruma(s.vis, 13, mk, a, t),
    [ix, iy, iw, ih] = im0,
    tl = s.img.u && s.img.w ? s.img.h / s.img.w : 2.4,
    al = Math.min(ih - 56, iw * 1.06 * tl),
    im = retrato(
      s.img,
      ix + iw / 2,
      iy + ih - al - 2,
      al,
      s.vis.rec || p.c,
      6,
      p.claro && !!s.img.u,
      W,
      H,
      true,
      p.c,
    ),
    c2 = (z: string) =>
      `<defs><clipPath id="fj"><path d="M${ix + 2} ${iy + 33}h${iw - 4}v${ih - 35}h${-iw + 4}z"/></clipPath></defs><g clip-path="url(#fj)">${z}</g>`;
  let g = '',
    lx = '',
    qb = '';
  for (let i = 0; i < 12; i++)
    g += `M${ix} ${iy + ih - 6 - i * i * 1.9}h${iw}M${ix + iw / 2 + (i - 5.5) * 26} ${iy + ih - 276}L${ix + iw / 2 + (i - 5.5) * 130} ${iy + ih}`;
  for (let q = iy + 33; q < iy + ih; q += 5) lx += `M${ix} ${q}h${iw}`;
  const r = rnd(s.nome.length * 7 + 5);
  for (let i = 0; i < 16; i++)
    qb += `M${n1(ix + r() * iw * 0.6)} ${n1(iy + ih * 0.8 + r() * 26)}h${n1(30 + r() * 220)}`;
  const cy = iy + ih * 0.4,
    sol13 = `<defs><linearGradient id="fs" x2="0" y2="1"><stop stop-color="${p.g}"/><stop offset="1" stop-color="${p.r}"/></linearGradient><linearGradient id="fu" x2="0" y2="1"><stop stop-color="${mix(p.k, p.c, 0.1)}"/><stop offset=".62" stop-color="${mix(p.k, p.r, 0.42)}"/><stop offset=".64" stop-color="${mix(p.k, p.c, 0.2)}"/><stop offset="1" stop-color="${p.k}"/></linearGradient></defs><path d="M${ix} ${iy}h${iw}v${ih}h${-iw}z" fill="url(#fu)"/><circle cx="${ix + iw / 2}" cy="${n1(cy)}" r="168" fill="url(#fs)" opacity=".9"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${ix} ${n1(cy + 14 + i * 27)}h${iw}v${3 + i * 2.4}h${-iw}z" fill="${mix(p.k, p.r, 0.3)}"/>`).join('')}<path d="${g}" stroke="${p.c}" stroke-opacity=".6" stroke-width="2"/>`,
    hh = `00:${String((s.nome.length * 7) % 60).padStart(2, '0')}:${String((s.pvM * 3) % 60).padStart(2, '0')}`;
  return {
    w: W,
    h: H,
    c: [
      chao13(p, W, H) +
        barras(0, H - 22, W, 10, p) +
        `<path d="M0 ${H - 12}h${W}v12h${-W}z" fill="${p.k}"/><path d="M40 166H1560" stroke="${p.mo}" stroke-width="2.500"/><path d="M40 171H1560" stroke="${p.r}" stroke-width="1.500" opacity=".8"/>`,
      jn(ix, iy, iw, ih, 'CÂMERA 1', p, p.mo) + c2(sol13),
      c2(
        croma(im, p.c, p.r, 8, W, H) +
          `<path d="${qb}" stroke="${p.t}" stroke-opacity=".34" stroke-width="3"/><path d="${lx}" stroke="${p.k}" stroke-opacity=".28" stroke-width="2"/>`,
      ) +
        fx(
          txt('PLAY', ix + 18, iy + 74, VT, 38, p.t) +
            `<path d="M${ix + 92} ${iy + 50}l20 12l-20 12z" fill="${p.t}"/>` +
            txt('SP', ix + 18, iy + ih - 18, VT, 36, p.t) +
            txt(hh, ix + iw - 18, iy + ih - 18, VT, 36, p.t, { a: 'end' }),
        ),
      ar.a,
    ],
    toque: Z('img', ix, iy + 34, iw, ih - 34) + ar.t,
  };
}
export function verso13(s: S): Folha {
  const W = 1600,
    H = 1000,
    p = cor13(s),
    q = costasG(s, p, {
      x: 62,
      y: 90,
      w: 916,
      b: 926,
      ix: 1046,
      iy: 90,
      iw: 490,
      ib: 930,
      nf: nfDe(s, 'vt'),
      cab: cab13(p),
      pip: 'q',
    });
  return {
    w: W,
    h: H,
    c: [
      chao13(p, W, H),
      barras(0, H - 22, W, 10, p) +
        jn(40, 34, 960, 914, 'HISTÓRICO.TXT', p) +
        jn(1024, 34, 536, 914, 'MOCHILA', p, p.r),
      q.a,
    ],
    toque: q.t,
  };
}
void atT;
