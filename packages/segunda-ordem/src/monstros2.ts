/* Mais folhas de criatura: carta de tarô, chapa de raio X e cartaz de aviso. */
import { AT } from './base';
import { atT, corF, nAt, nomeEl, type C, type S } from './tipos';
import { Z, lum, mix, nfDe, retrato, type Folha } from './folhas';
import { blocos, corre, costasG, nomeEm, tr, treinadas, type Tm } from './motor';
import { sino } from './chefe';
import { MF, astro, cabe, dado, fx, mede, rico, rnd, txt } from './traco';
const n1 = (v: number) => v.toFixed(1),
  CZ = 'Cinzel',
  TX = 'Alegreya Sans',
  SE = 'Special Elite',
  UL = 'Ultra',
  nas = (c: string) => (lum(c) < 0.45 ? '#fff6e8' : '#140c08');
interface Pq extends Tm {
  mo: string;
  claro: boolean;
}
const memo = new Map<string, string>(),
  guarda = (k: string, g: () => string) => {
    let v = memo.get(k);
    if (!v) {
      if (memo.size > 10) memo.clear();
      v = g();
      memo.set(k, v);
    }
    return v;
  };
const deM = (v: number, m: number) => (v === m ? `${m}` : `${v}/${m}`),
  PV = (c: C) => c.rot.pv || 'PV',
  PD = (c: C) => c.rot.pd || 'PD',
  tallD = (c: C) => (c.img.w && c.img.h ? c.img.h / c.img.w : 2.2);
void sino;
/* ================= tarô ================= */
const TW = 1700,
  TH = 1240;
const cor16 = (c: C | S): Pq => {
  const v = c.vis,
    l = v.claro,
    co = corF(c),
    k = v.fun || (l ? '#f0e4c8' : mix('#0a0a16', co, 0.08)),
    t = v.let || (l ? '#1c140e' : '#f6ecd6'),
    d = v.dad || (l ? mix(co, '#000000', 0.2) : co),
    mo = v.mol || (l ? '#7a5420' : '#d9b56a');
  return {
    c: co,
    k,
    t,
    d,
    n: nas(d),
    b: l ? mix(co, '#000000', 0.3) : '#e8c884',
    ti: CZ,
    tw: 400,
    tx: TX,
    bw: 800,
    mo,
    claro: l,
  };
};
const ROMA = (n: number) => {
  const l: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let s = '',
    q = Math.max(1, Math.min(39, n));
  for (const [v, z] of l)
    while (q >= v) {
      s += z;
      q -= v;
    }
  return s;
};
const mesa16 = (p: Pq) =>
  guarda(`16|${p.c}|${p.k}|${p.mo}|${p.claro}`, () => {
    const r = rnd(44);
    let e = '',
      a = '';
    for (let i = 0; i < 260; i++) e += `M${n1(r() * TW)} ${n1(r() * TH)}h${n1(0.8 + r() * 2)}`;
    for (let i = 0; i < 16; i++) a += astro(r() * TW, r() * TH, 6 + r() * 13, 4, 0.12);
    let con = '';
    for (let i = 0; i < 9; i++) {
      let x = 760 + r() * 900,
        y = r() * TH;
      con += `M${n1(x)} ${n1(y)}`;
      for (let j = 0; j < 4; j++) {
        x += (r() - 0.5) * 190;
        y += (r() - 0.5) * 150;
        con += `L${n1(x)} ${n1(y)}`;
      }
    }
    const m = 26;
    return `<defs><radialGradient id="tq" cx=".28" cy=".5" r=".8"><stop stop-color="${mix(p.k, p.c, p.claro ? 0.12 : 0.34)}"/><stop offset="1" stop-color="${p.k}"/></radialGradient></defs><rect width="${TW}" height="${TH}" fill="${p.k}"/><rect width="${TW}" height="${TH}" fill="url(#tq)"/><path d="${con}" fill="none" stroke="${p.mo}" stroke-opacity=".12" stroke-width="1.500"/><path d="${e}" stroke="${p.t}" stroke-opacity=".5" stroke-width="1.800"/><path d="${a}" fill="${p.mo}" opacity=".5"/>${MF}<path d="M${m} ${m}H${TW - m}V${TH - m}H${m}zM${m + 9} ${m + 9}H${TW - m - 9}V${TH - m - 9}H${m + 9}z" fill="none" stroke="${p.mo}" stroke-width="2"/>`;
  });
const cab16 = (p: Pq) => (n: string, x: number, y: number, q: number, w: number) => {
  const N = n.toUpperCase(),
    f = cabe(N, CZ, 28 * q, w - 34 * q);
  return {
    h: 39 * q,
    w: mede(N, CZ, f) + 32 * q,
    s:
      `<path d="${astro(x + 12 * q, y + 16 * q, 12 * q, 8, 0.4)}" fill="${p.mo}"/>` +
      txt(N, x + 32 * q, y + 26 * q, CZ, f, p.b, { st: 0.7 }),
  };
};
/** A carta: moldura dupla, sol de raios, lua, chão e a criatura dentro. */
function carta(c: C, p: Pq, X: number, Y: number, W: number, H: number) {
  const R = 34,
    ix = X + 40,
    iy = Y + 96,
    iw = W - 80,
    ih = H - 236,
    cx = X + W / 2,
    cy = iy + ih * 0.42,
    G = p.mo,
    noite = mix(p.c, '#0b0a1c', 0.62),
    papel = p.claro ? '#fbf3dd' : '#efe2c0',
    tin = '#1b120c',
    r = rnd(c.nome.length * 17 + 5);
  let ra = '',
    on = '',
    ce = '';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.2832,
      o = i % 2,
      L = ih * (o ? 0.78 : 0.62),
      w = o ? 0.026 : 0.05;
    ra += o
      ? `M${n1(cx + Math.cos(a) * 130)} ${n1(cy + Math.sin(a) * 130)}q${n1(Math.cos(a + 0.12) * L * 0.4)} ${n1(Math.sin(a + 0.12) * L * 0.4)} ${n1(Math.cos(a) * L)} ${n1(Math.sin(a) * L)}`
      : `M${n1(cx + Math.cos(a - w) * 130)} ${n1(cy + Math.sin(a - w) * 130)}L${n1(cx + Math.cos(a) * L)} ${n1(cy + Math.sin(a) * L)}L${n1(cx + Math.cos(a + w) * 130)} ${n1(cy + Math.sin(a + w) * 130)}z`;
  }
  for (let i = 0; i < 34; i++)
    on += `M${n1(ix + r() * iw)} ${n1(iy + ih - 6 - r() * 90)}q22 -14 44 0t44 0`;
  for (let i = 0; i < 22; i++)
    ce += astro(ix + r() * iw, iy + r() * ih * 0.72, 4 + r() * 9, 4, 0.14);
  const num = ROMA(c.fas.length > 1 ? c.fas.length + 12 : 1 + ((c.nome.length * 7 + c.pvM) % 21)),
    can = (sx: number, sy: number) =>
      `<path transform="translate(${sx > 0 ? X + 16 : X + W - 16} ${sy > 0 ? Y + 16 : Y + H - 16}) scale(${sx} ${sy})" d="M0 46Q0 0 46 0M10 58Q12 12 58 10M22 22a7 7 0 1 0 .1 0" fill="none" stroke="${tin}" stroke-width="2.600"/>`;
  const al = Math.min(ih + 26, iw * 1.02 * tallD(c)),
    nf = nfDe(c, 'cin'),
    N = nf[0] === CZ ? (c.nome || 'Sem nome').toUpperCase() : c.nome || 'Sem nome';
  return {
    cena: `<rect x="${X + 14}" y="${Y + 18}" width="${W}" height="${H}" rx="${R}" fill="#000" opacity=".42"/><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="${R}" fill="${papel}"/><rect x="${X + 12}" y="${Y + 12}" width="${W - 24}" height="${H - 24}" rx="${R - 10}" fill="none" stroke="${tin}" stroke-width="3"/><rect x="${X + 20}" y="${Y + 20}" width="${W - 40}" height="${H - 40}" rx="${R - 16}" fill="none" stroke="${tin}" stroke-width="1.200"/>${can(1, 1)}${can(-1, 1)}${can(1, -1)}${can(-1, -1)}<defs><clipPath id="tc"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}"/></clipPath></defs><g clip-path="url(#tc)"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="${noite}"/><path d="${ra}" fill="${mix(noite, G, 0.55)}" stroke="${mix(noite, G, 0.55)}" stroke-width="2"/><circle cx="${cx}" cy="${n1(cy)}" r="124" fill="${mix(p.c, '#ffe9b0', 0.62)}" stroke="${tin}" stroke-width="3"/><path d="${ce}" fill="#fff0c4" opacity=".9"/><path d="M${ix} ${iy + ih - 92}q${iw * 0.25} -46 ${iw * 0.5} -10t${iw * 0.5} -16V${iy + ih}H${ix}z" fill="${mix(noite, '#000000', 0.45)}"/><path d="${on}" fill="none" stroke="${mix(noite, G, 0.4)}" stroke-width="2"/>`,
    img: retrato(
      c.img,
      cx,
      iy + ih - al + 10,
      al,
      c.vis.rec || '#fff0c4',
      6,
      false,
      TW,
      TH,
      c.vis.sem,
      p.c,
    ),
    fim:
      `</g><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="none" stroke="${tin}" stroke-width="4"/>` +
      fx(
        txt(num, cx, Y + 74, CZ, 46, tin, { a: 'middle', st: 1.2 }) +
          `<path d="${astro(cx - 96, Y + 58, 12, 4, 0.2)}${astro(cx + 96, Y + 58, 12, 4, 0.2)}" fill="${tin}"/>`,
      ) +
      nomeEm(N, cx, Y + H - 72, 58, W - 96, nf, tin, 'middle').s +
      txt(
        [c.cat, nomeEl(c)].filter(Boolean).join(', '),
        cx,
        Y + H - 38,
        TX,
        24,
        mix(p.c, tin, 0.45),
        { a: 'middle', w: 800 },
      ),
    t:
      Z('nome', ix, Y + H - 130, iw, 66) +
      Z('id', ix, Y + H - 62, iw, 34) +
      Z('img', ix, iy, iw, ih),
  };
}
function folha16(c: C): Folha {
  const p = cor16(c),
    K = carta(c, p, 72, 66, 640, 1108);
  let a = '',
    t = K.t;
  const X = 772,
    WW = 850;
  AT.forEach(([k], i) => {
    const x = X + 56 + i * 172;
    a +=
      `<circle cx="${x}" cy="124" r="50" fill="${p.k}" fill-opacity=".6" stroke="${p.mo}" stroke-width="2.600"/><circle cx="${x}" cy="124" r="43" fill="none" stroke="${p.mo}" stroke-width="1"/>` +
      dado(atT(c, k), x, 124, 54, p.d, p.n) +
      txt(nAt(c, k), x, 206, CZ, cabe(nAt(c, k), CZ, 24, 150), p.t, { a: 'middle', st: 0.4 });
    t += Z(`at:${k}`, x - 56, 70, 112, 146);
  });
  const vx = X + 560;
  a +=
    txt(String(c.pv), vx, 150, CZ, 92, p.t, { st: 1.6 }) +
    txt(c.pv === c.pvM ? PV(c) : `${PV(c)} de ${c.pvM}`, vx + 4, 186, CZ, 27, p.b, { st: 0.6 });
  t += Z('pv', vx - 6, 74, 190, 120);
  [c.pdM ? `${PD(c)} ${deM(c.pd, c.pdM)}` : '', c.rd ? `Redução ${c.rd}` : '']
    .filter(Boolean)
    .forEach((z, i) => {
      a += txt(z, X + WW, 112 + i * 38, TX, 29, p.t, { a: 'end', w: 800 });
      t += Z(i || !c.pdM ? 'pv' : 'pd', X + WW - 180, 82 + i * 38, 180, 36);
    });
  const pr = rico(treinadas(c) || ' ', X, 262, tr(p, 25, WW));
  a += pr.svg + `<path d="M${X} ${n1(250 + pr.h)}h${WW}" stroke="${p.mo}" stroke-width="2"/>`;
  t += Z('pericias', X, 236, WW, pr.h + 8);
  const y0 = 274 + pr.h,
    h = corre(
      blocos(c),
      [
        { x: X, y: y0, w: 408, b: 1178 },
        { x: X + 442, y: y0, w: 408, b: 1178 },
      ],
      p,
      cab16(p),
      { fs: 24, pip: 'l', gap: 16, eq: true, mx: 1.3 },
    );
  a += h.a;
  t += h.t;
  return { w: TW, h: TH, c: [mesa16(p), K.cena, K.img, K.fim, a], toque: t };
}
/* ================= raio X ================= */
const cor17 = (c: C | S): Pq => {
  const v = c.vis,
    co = v.cor || mix(corF(c), '#7fd4ff', 0.72),
    k = v.fun || (v.claro ? '#dfeaf0' : '#02060c'),
    t = v.let || (v.claro ? '#06131c' : '#eaf6ff'),
    d = v.dad || co;
  return {
    c: co,
    k,
    t,
    d,
    n: nas(d),
    b: v.claro ? mix(co, '#00202e', 0.5) : co,
    ti: SE,
    tw: 400,
    tx: TX,
    bw: 800,
    mo: v.mol || co,
    claro: v.claro,
  };
};
const cab17 = (p: Pq) => (n: string, x: number, y: number, q: number, w: number) => {
  const f = cabe(n, SE, 27 * q, w - 20),
    l = mede(n, SE, f);
  return {
    h: 36 * q,
    w: l + 8,
    s:
      txt(n, x, y + 23 * q, SE, f, p.b) +
      `<path d="M${n1(x - 2)} ${n1(y + 30 * q)}q${n1(l * 0.4)} ${n1(5 * q)} ${n1(l + 10)} ${n1(-2 * q)}" fill="none" stroke="${p.b}" stroke-width="${n1(2.4 * q)}" stroke-linecap="round"/>`,
  };
};
const caixa17 = (p: Pq, W: number, H: number) =>
  guarda(`17|${p.c}|${p.k}|${W}`, () => {
    const r = rnd(66);
    let e = '';
    for (let i = 0; i < 500; i++) e += `M${n1(r() * W)} ${n1(r() * H)}h${n1(0.7 + r() * 2)}`;
    return `<defs><radialGradient id="xl" cx=".3" cy=".5" r=".62"><stop stop-color="${mix(p.k, p.c, 0.5)}"/><stop offset=".7" stop-color="${mix(p.k, p.c, 0.16)}"/><stop offset="1" stop-color="${p.k}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/><rect width="${W}" height="${H}" fill="url(#xl)"/><path d="${e}" stroke="${p.t}" stroke-opacity=".16" stroke-width="1.600"/>${MF}`;
  });
function folha17(c: C): Folha {
  const W = 1600,
    H = 1193,
    p = cor17(c),
    nf = nfDe(c, 'spe');
  let a = '',
    t = '';
  const FX = 58,
    FW = 660,
    FY = 54,
    FH = 1086,
    al = Math.min(FH - 90, FW * 0.98 * tallD(c)),
    im = retrato(
      { ...c.img, op: false },
      FX + FW / 2,
      FY + FH - al - 22,
      al,
      p.c,
      6,
      false,
      W,
      H,
      true,
      p.c,
    ),
    [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(p.c.slice(i, i + 2), 16) / 255),
    T = (v: number) =>
      [0, 0.16 * v, 0.42 * v, 0.8 * v, 0.6 + 0.4 * v].map((q) => q.toFixed(3)).join(' '),
    sil = !c.img.u;
  const filt = `<defs><clipPath id="xc"><path d="M${FX + 14} ${FY + 14}h${FW - 28}v${FH - 28}h${-FW + 28}z"/></clipPath><filter id="xf" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" values="${sil ? '0 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3' : '-1.3 -.9 -.3 0 1.12 -1.3 -.9 -.3 0 1.12 -1.3 -.9 -.3 0 1.12'} 0 0 0 1 0" result="n"/><feComponentTransfer in="n" result="t"><feFuncR type="table" tableValues="${T(r0)}"/><feFuncG type="table" tableValues="${T(g0)}"/><feFuncB type="table" tableValues="${T(b0)}"/></feComponentTransfer><feMorphology in="SourceAlpha" operator="erode" radius="2" result="e"/><feGaussianBlur in="e" stdDeviation="3" result="e2"/><feComposite in="SourceAlpha" in2="e2" operator="out" result="bo"/><feFlood flood-color="${mix(p.c, '#ffffff', 0.6)}"/><feComposite in2="bo" operator="in" result="lz"/><feGaussianBlur in="SourceAlpha" stdDeviation="16" result="h"/><feFlood flood-color="${p.c}" flood-opacity=".45"/><feComposite in2="h" operator="in" result="hl"/><feMerge><feMergeNode in="hl"/><feMergeNode in="t"/><feMergeNode in="lz"/></feMerge></filter></defs>`;
  let re = '';
  for (let i = 0; i <= 20; i++)
    re += `M${FX + FW - 26} ${n1(FY + 60 + i * ((FH - 120) / 20))}h${i % 5 ? -14 : -30}`;
  const chapa = `<path d="M${FX} ${FY + 26}q0 -26 26 -26h${FW - 52}q26 0 26 26v${FH - 52}q0 26 -26 26h${-FW + 52}q-26 0 -26 -26z" fill="#01040a" fill-opacity=".82" stroke="${mix(p.c, '#ffffff', 0.35)}" stroke-width="3"/>`;
  const mk = (x: number, y: number, r: number) =>
    `<path d="M${x - r} ${y}q${r * 0.1} ${-r * 1.05} ${r * 1.06} ${-r}t${r * 0.94} ${r * 1.02}t${-r * 1.04} ${r * 0.98}t${-r * 0.93} ${-r * 1.1}" fill="none" stroke="#ff5a4a" stroke-width="5" stroke-linecap="round"/>`;
  a +=
    fx(
      txt('E', FX + 44, FY + 76, SE, 58, p.t) +
        txt(
          `CHAPA ${String(((c.nome.length * 37 + c.pvM) % 900) + 100)}`,
          FX + FW - 60,
          FY + 66,
          SE,
          24,
          p.t,
          { a: 'end' },
        ) +
        `<path d="${re}" stroke="${p.t}" stroke-opacity=".7" stroke-width="2.400"/>`,
    ) +
    mk(FX + FW * 0.5, FY + FH - al * 0.62, 64) +
    `<path d="M${FX + FW * 0.5 + 60} ${n1(FY + FH - al * 0.62 - 26)}l74 -46" stroke="#ff5a4a" stroke-width="4" stroke-linecap="round"/>` +
    fx(
      txt('não é osso', FX + FW * 0.5 + 78, FY + FH - al * 0.62 - 86, SE, 27, '#01040a', {
        r: -5,
        st: 11,
        o: 0.85,
      }) +
        txt('não é osso', FX + FW * 0.5 + 78, FY + FH - al * 0.62 - 86, SE, 27, '#ff8272', {
          r: -5,
        }),
    );
  const X = 770,
    WW = 772,
    n = nomeEm(c.nome || 'Sem nome', X, 134, 86, WW, nf, p.t);
  a += n.s;
  t += Z('nome', X, 60, n.w, 92);
  a += txt([c.cat, nomeEl(c)].filter(Boolean).join(', '), X + 2, 176, SE, 27, p.b);
  t += Z('id', X, 148, WW, 38);
  AT.forEach(([k], i) => {
    const x = X + i * 176;
    a +=
      dado(atT(c, k), x + 26, 226, 48, p.d, p.n) +
      txt(nAt(c, k), x + 60, 235, SE, cabe(nAt(c, k), SE, 26, 108), p.t);
    t += Z(`at:${k}`, x, 198, 168, 58);
  });
  a += txt(PV(c), X + 552, 244, SE, 30, p.b) + txt(deM(c.pv, c.pvM), X + 604, 246, SE, 62, p.t);
  t += Z('pv', X + 546, 192, 220, 64);
  const ex = [c.pdM ? `${PD(c)} ${deM(c.pd, c.pdM)}` : '', c.rd ? `Redução de dano ${c.rd}` : '']
      .filter(Boolean)
      .join(', '),
    pr = rico(
      [treinadas(c), ex ? `*${ex}*` : ''].filter(Boolean).join('. ') || ' ',
      X,
      298,
      tr(p, 25, WW),
    );
  a +=
    pr.svg +
    `<path d="M${X} ${n1(284 + pr.h)}h${WW}" stroke="${p.c}" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>`;
  t += Z('pericias', X, 270, WW, pr.h + 10);
  const h = corre(blocos(c), [{ x: X, y: 306 + pr.h, w: WW, b: 1132 }], p, cab17(p), {
    fs: 25,
    pip: 'b',
    gap: 16,
    mx: 1.3,
  });
  a += h.a;
  t += h.t;
  return {
    w: W,
    h: H,
    c: [
      caixa17(p, W, H) + (c.vis.semM ? '' : chapa),
      filt,
      `<g clip-path="url(#xc)"><g filter="url(#xf)">${im}</g></g>`,
      a,
    ],
    toque: Z('img', FX, FY, FW, FH) + t,
  };
}
/* ================= cartaz ================= */
const CW = 1240,
  CH = 1700;
const cor18 = (c: C | S): Pq => {
  const v = c.vis,
    c0 = corF(c),
    k = v.fun || (v.claro ? '#f6f1e4' : '#dcc9a0'),
    cl = lum(k) > 0.42,
    co = cl && lum(c0) > 0.42 ? mix(c0, '#1a0c04', 0.5) : c0,
    t = v.let || (cl ? '#1d130b' : '#f2e6cc'),
    d = v.dad || co;
  return {
    c: co,
    k,
    t,
    d,
    n: nas(d),
    b: co,
    ti: UL,
    tw: 400,
    tx: TX,
    bw: 800,
    mo: v.mol || t,
    claro: cl,
  };
};
const muro = (p: Pq, verso: boolean) =>
  guarda(`18|${p.c}|${p.k}|${p.t}|${p.mo}|${verso}`, () => {
    const W = CW,
      H = CH,
      r = rnd(321);
    let ta = '',
      ve = '',
      g = '',
      m = '';
    for (let i = 0; i < 9; i++) {
      const x = i * 140,
        c = mix('#3a2a1c', '#1c130c', r());
      ta += `<rect x="${x}" y="0" width="138" height="${H}" fill="${c}"/>`;
      for (let j = 0; j < 9; j++)
        ve += `M${n1(x + 8 + r() * 120)} ${n1(r() * H)}q${n1((r() - 0.5) * 16)} ${n1(120 + r() * 120)} 0 ${n1(240 + r() * 260)}`;
    }
    const l: string[] = [],
      ed = (x0: number, y0: number, x1: number, y1: number, n: number) => {
        for (let i = 0; i < n; i++)
          l.push(
            `${n1(x0 + ((x1 - x0) * i) / n + (r() - 0.5) * 9)} ${n1(y0 + ((y1 - y0) * i) / n + (r() - 0.5) * 9)}`,
          );
      };
    ed(56, 50, W - 60, 44, 30);
    ed(W - 60, 44, W - 52, H - 130, 40);
    l.push(`${W - 60} ${H - 132}`, `${W - 118} ${H - 104}`, `${W - 150} ${H - 52}`);
    ed(W - 160, H - 52, 62, H - 46, 26);
    ed(62, H - 46, 56, 50, 40);
    for (let i = 0; i < 1000; i++)
      g += `M${n1(60 + r() * (W - 120))} ${n1(50 + r() * (H - 100))}h${n1(0.6 + r() * 5)}`;
    for (let i = 0; i < 26; i++)
      m += `<ellipse cx="${n1(60 + r() * (W - 120))}" cy="${n1(50 + r() * (H - 100))}" rx="${n1(60 + r() * 200)}" ry="${n1(40 + r() * 160)}" fill="url(#wm)" opacity="${(0.1 + r() * 0.24).toFixed(2)}"/>`;
    const pr = (x: number, y: number) =>
      `<circle cx="${x + 3}" cy="${y + 5}" r="13" fill="#000" opacity=".4"/><circle cx="${x}" cy="${y}" r="12" fill="#8a8478"/><circle cx="${x - 3}" cy="${y - 4}" r="4" fill="#e4dfd2"/>`;
    return `<defs><radialGradient id="wm"><stop stop-color="#6a4412"/><stop offset="1" stop-color="#6a4412" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#120b07"/>${ta}<path d="${ve}" fill="none" stroke="#0d0805" stroke-opacity=".6" stroke-width="2"/>${MF}<path d="M${l.join('L')}z" fill="#000" opacity=".45" transform="translate(9 13)"/><path d="M${l.join('L')}z" fill="${p.k}"/>${m}<path d="${g}" stroke="${p.t}" stroke-opacity=".14" stroke-width="1.200"/><path d="M56 ${H * 0.5}Q${W / 2} ${H * 0.5 + 5} ${W - 56} ${H * 0.5}M${W * 0.5} 48V${H - 50}" fill="none" stroke="${p.t}" stroke-opacity=".12" stroke-width="3"/><path d="M96 90H${W - 96}V${H - 146}M96 90V${H - 92}H${W - 190}" fill="none" stroke="${p.mo}" stroke-width="5"/><path d="M108 102H${W - 108}V${H - 160}M108 102V${H - 104}H${W - 200}" fill="none" stroke="${p.mo}" stroke-width="1.600"/>${pr(W / 2, 66)}${pr(82, H - 72)}${pr(W - 84, 78)}`;
  });
const cab18 = (p: Pq) => (n: string, x: number, y: number, q: number, w: number) => {
  const N = n.toUpperCase(),
    f = cabe(N, UL, 23 * q, w);
  return {
    h: 37 * q,
    w: mede(N, UL, f),
    s:
      txt(N, x, y + 23 * q, UL, f, p.b) +
      `<path d="M${n1(x)} ${n1(y + 29 * q)}h${n1(w)}" stroke="${p.t}" stroke-width="1.600"/>`,
  };
};
function folha18(c: C): Folha {
  const W = CW,
    H = CH,
    p = cor18(c),
    nf = nfDe(c, 'ult'),
    X = 140,
    WW = 960;
  let a = '',
    t = '';
  const bi =
      c.cat === 'Humano'
        ? 'PROCURADO'
        : c.cat === 'Animal'
          ? 'CUIDADO'
          : c.cat === 'Chefe'
            ? 'FUJA'
            : 'NÃO CHEGUE PERTO',
    f = cabe(bi, UL, 128, WW);
  a += fx(txt(bi, W / 2, 128 + f * 0.8, UL, f, p.t, { a: 'middle' }));
  const y1 = 128 + f * 0.8 + 26;
  a += fx(
    txt('Quem encontrar, não fique sozinho com isso.', W / 2, y1 + 22, SE, 27, p.t, {
      a: 'middle',
    }),
  );
  const FY = y1 + 52,
    FH = 560,
    tall = tallD(c),
    FW = 560,
    FX = W / 2 - FW / 2,
    al = Math.min(FH + 60, FW * 0.98 * tall),
    [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(p.k.slice(i, i + 2), 16) / 255),
    [r1, g1, b1] = [1, 3, 5].map((i) => parseInt(p.t.slice(i, i + 2), 16) / 255),
    TT = (z: number, v: number) =>
      (p.claro
        ? [z * 0.7, z * 0.55 + v * 0.35, z * 0.25 + v * 0.68, v * 0.96, v]
        : [v * 0.4, v * 0.6, (v + z) / 2, z * 0.9, z]
      )
        .map((q) => q.toFixed(2))
        .join(' ');
  const im = retrato(
    c.img,
    W / 2,
    FY + FH - al + (al > FH ? 60 : 0),
    al,
    c.vis.rec || p.t,
    6,
    false,
    W,
    H,
    c.vis.sem || !c.vis.rec,
    p.c,
  );
  const ft = `<defs><clipPath id="wc"><path d="M${FX} ${FY}h${FW}v${FH}h${-FW}z"/></clipPath><filter id="wf" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB"><feColorMatrix values=".7 1 .35 0 .04 .7 1 .35 0 .04 .7 1 .35 0 .04 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues="${TT(r1, r0)}"/><feFuncG type="table" tableValues="${TT(g1, g0)}"/><feFuncB type="table" tableValues="${TT(b1, b0)}"/></feComponentTransfer></filter></defs><path d="M${FX - 12} ${FY - 12}h${FW + 24}v${FH + 24}h${-FW - 24}z" fill="${p.t}"/><g clip-path="url(#wc)"><path d="M${FX} ${FY}h${FW}v${FH}h${-FW}z" fill="${mix(p.k, p.t, 0.22)}"/><ellipse cx="${W / 2}" cy="${FY + FH * 0.45}" rx="${FW * 0.56}" ry="${FH * 0.56}" fill="${mix(p.k, '#ffffff', 0.35)}" opacity=".75"/>${c.vis.tom ? im : `<g filter="url(#wf)">${im}</g>`}</g>`;
  t += Z('img', FX, FY, FW, FH);
  AT.forEach(([k], i) => {
    const y = FY + 60 + i * 150;
    a +=
      dado(atT(c, k), X + 74, y, 74, p.d, p.n) +
      txt(
        nAt(c, k).toUpperCase(),
        X + 74,
        y + 72,
        UL,
        cabe(nAt(c, k).toUpperCase(), UL, 24, 150),
        p.t,
        { a: 'middle' },
      );
    t += Z(`at:${k}`, X, y - 46, 150, 130);
  });
  const rx = W - X - 76;
  a +=
    txt(PV(c), rx, FY + 40, UL, 34, p.t, { a: 'middle' }) +
    txt(String(c.pv), rx, FY + 118, UL, cabe(String(c.pv), UL, 84, 150), p.c, { a: 'middle' }) +
    (c.pv !== c.pvM ? txt(`de ${c.pvM}`, rx, FY + 150, TX, 26, p.t, { a: 'middle', w: 800 }) : '');
  t += Z('pv', rx - 76, FY, 152, 160);
  [c.pdM ? [PD(c), String(c.pd)] : null, c.rd ? ['REDUÇÃO', String(c.rd)] : null]
    .filter((q): q is string[] => !!q)
    .forEach(([n0, v], i) => {
      const y = FY + 220 + i * 150;
      a +=
        txt(n0, rx, y, UL, cabe(n0, UL, 26, 150), p.t, { a: 'middle' }) +
        txt(v, rx, y + 62, UL, 60, p.t, { a: 'middle' });
      t += Z(i || !c.pdM ? 'pv' : 'pd', rx - 76, y - 30, 152, 104);
    });
  const ny = FY + FH + 90,
    NN = nf[0] === UL ? (c.nome || 'Sem nome').toUpperCase() : c.nome || 'Sem nome',
    n = nomeEm(NN, W / 2, ny, 78, WW, nf, p.t, 'middle');
  a +=
    n.s +
    txt([c.cat, nomeEl(c)].filter(Boolean).join(', '), W / 2, ny + 38, SE, 27, p.c, {
      a: 'middle',
    });
  t += Z('nome', n.x, ny - 64, n.w, 74) + Z('id', W / 2 - 200, ny + 12, 400, 36);
  const pr = rico(treinadas(c) || ' ', X, ny + 84, tr(p, 25, WW));
  a += pr.svg;
  t += Z('pericias', X, ny + 58, WW, pr.h + 6);
  const y0 = ny + 80 + pr.h,
    h = corre(
      blocos(c),
      [
        { x: X, y: y0, w: 464, b: 1580 },
        { x: X + 496, y: y0, w: 464, b: 1500 },
      ],
      p,
      cab18(p),
      { fs: 24, pip: 'q', gap: 15, eq: true, mx: 1.35 },
    );
  a += h.a;
  t += h.t;
  return { w: W, h: H, c: [muro(p, false), ft, a], toque: t };
}
export const FM2: Record<number, (c: C) => Folha> = { 16: folha16, 17: folha17, 18: folha18 };
export function verso2M(s: S, l: number): Folha {
  if (l === 18) {
    const p = cor18(s),
      q = costasG(s, p, {
        x: 140,
        y: 130,
        w: 960,
        b: 1090,
        ix: 140,
        iy: 1130,
        iw: 960,
        ib: 1570,
        nf: nfDe(s, 'ult'),
        cab: cab18(p),
        pip: 'l',
      });
    return { w: CW, h: CH, c: [muro(p, true), q.a], toque: q.t };
  }
  const p = l === 16 ? cor16(s) : cor17(s),
    W = l === 16 ? TW : 1600,
    H = l === 16 ? TH : 1193,
    q = costasG(s, p, {
      x: 84,
      y: 84,
      w: W - 690,
      b: H - 76,
      ix: W - 556,
      iy: 94,
      iw: 470,
      ib: H - 90,
      nf: nfDe(s, l === 16 ? 'cin' : 'spe'),
      cab: l === 16 ? cab16(p) : cab17(p),
      pip: 'l',
    });
  return { w: W, h: H, c: [l === 16 ? mesa16(p) : caixa17(p, W, H), q.a], toque: q.t };
}
