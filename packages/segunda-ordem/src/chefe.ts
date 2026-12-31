/* A folha de chefe: fases com PV próprio, ações separadas por fase da rodada e uma página de táticas. */
import { AT } from './base';
import { atT, corF, etiq, nomeEl, nomeEn, nAt, perDe, perK, type Ac, type C } from './tipos';
import { Z, lum, mix, nfDe, retrato, type Folha } from './folhas';
import { raiz } from './higan';
import { corre, nomeEm, tr, type Bl, type Tm } from './motor';
import { MF, astro, cabe, caracol, dado, fx, mede, ramo, rico, rnd, txt } from './traco';
const W = 1240,
  H = 1700,
  FE = 'Federo',
  TX = 'Alegreya Sans',
  n1 = (v: number) => v.toFixed(1);
interface Ph extends Tm {
  cb: string;
  br: string;
  mo: string;
  cx: string;
}
const corC = (c: C): Ph => {
  const v = c.vis,
    l = v.claro,
    co = corF(c),
    k = v.fun || (l ? '#efe4cf' : mix('#090403', co, 0.035)),
    t = v.let || (l ? '#20120a' : '#f6ecdc'),
    cb = l ? mix(co, '#2a0f04', 0.45) : mix(co, '#d08c5a', 0.62),
    d = v.dad || (l ? cb : mix(co, '#c98a50', 0.4));
  return {
    c: co,
    k,
    t,
    d,
    n: lum(d) < 0.45 ? '#ffffff' : '#170a04',
    b: l ? '#000000' : '#ffffff',
    ti: FE,
    tw: 400,
    tx: TX,
    bw: 800,
    cb,
    br: l ? co : mix(co, '#fff0a0', 0.35),
    mo: v.mol || cb,
    cx: l ? mix(k, co, 0.24) : mix(k, co, 0.27),
  };
};
/** Sinais inventados, em caixa de 40, um embaixo do outro. */
const sinais = (x: number, y0: number, y1: number, w: number, s: number) => {
  const r = rnd(s * 71 + 3);
  let d = '',
    y = y0;
  while (y < y1) {
    const h = w * (0.55 + r() * 0.5),
      m = 2 + Math.floor(r() * 3);
    d += `M${n1(x + w * (0.1 + r() * 0.2))} ${n1(y + h * r() * 0.4)}H${n1(x + w * (0.7 + r() * 0.3))}M${n1(x + w * (0.3 + r() * 0.4))} ${n1(y)}v${n1(h * (0.6 + r() * 0.35))}`;
    for (let i = 0; i < m; i++) {
      const a = x + r() * w * 0.6,
        b = y + r() * h * 0.8;
      d +=
        r() > 0.5
          ? `M${n1(a)} ${n1(b)}q${n1(w * 0.3)} ${n1(h * (r() - 0.3) * 0.7)} ${n1(w * (0.2 + r() * 0.3))} ${n1(h * 0.3)}`
          : `M${n1(a)} ${n1(b)}l${n1(w * (0.1 + r() * 0.3))} ${n1(h * (r() - 0.4) * 0.6)}`;
    }
    y += h + 9;
  }
  return d;
};
/** Traço aceso: halo largo, halo curto e miolo claro. */
const aceso = (d: string, p: Ph, e: number, q = 1) =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${p.c}" stroke-width="${e * 5}" opacity="${(0.1 * q).toFixed(2)}"/><path d="${d}" stroke="${p.c}" stroke-width="${e * 2.6}" opacity="${(0.3 * q).toFixed(2)}"/><path d="${d}" stroke="${p.br}" stroke-width="${e}" opacity="${q}"/></g>`;
const cheio = (d: string, p: Ph, q = 1) =>
  `<path d="${d}" fill="${p.c}" stroke="${p.c}" stroke-width="15" stroke-linejoin="round" opacity="${(0.1 * q).toFixed(2)}"/><path d="${d}" fill="${p.c}" stroke="${p.c}" stroke-width="6" stroke-linejoin="round" opacity="${(0.28 * q).toFixed(2)}"/><path d="${d}" fill="${p.br}" opacity="${q}"/>`;
/** Sino com fita e badalo. */
export const sino = (x: number, y: number, s: number, g = 0) => {
  const R = (a: number, b: number) => {
    const c = Math.cos(g),
      z = Math.sin(g);
    return `${n1(x + (a * c - b * z) * s)} ${n1(y + (a * z + b * c) * s)}`;
  };
  return `M${R(-0.08, 0)}L${R(0.08, 0)}L${R(0.1, 0.14)}C${R(0.36, 0.2)} ${R(0.34, 0.6)} ${R(0.52, 0.86)}L${R(-0.52, 0.86)}C${R(-0.34, 0.6)} ${R(-0.36, 0.2)} ${R(-0.1, 0.14)}zM${R(-0.6, 0.92)}L${R(0.6, 0.92)}L${R(0.54, 1.04)}L${R(-0.54, 1.04)}zM${R(-0.13, 1.09)}L${R(0.13, 1.09)}L${R(0.07, 1.26)}L${R(-0.07, 1.26)}z`;
};
const memo = new Map<string, string>();
function chao(p: Ph, c: C, lado: number) {
  const k = `${p.c}|${p.k}|${p.mo}|${p.t}|${c.ele}|${c.modo}|${lado}|${c.vis.semM}`,
    z = memo.get(k);
  if (z) return z;
  if (memo.size > 9) memo.clear();
  const r = rnd(911 + lado * 7);
  let m = '',
    g = '',
    f = '';
  for (let i = 0; i < 46; i++)
    m += `<ellipse cx="${n1(r() * W)}" cy="${n1(r() * H)}" rx="${n1(50 + r() * 210)}" ry="${n1(40 + r() * 170)}" fill="url(#bm)" opacity="${(0.1 + r() * 0.26).toFixed(2)}"/>`;
  for (let i = 0; i < 1500; i++) {
    const x = r() * W,
      y = r() * H,
      s = r() * r() * 9 + 0.8;
    g += `M${n1(x)} ${n1(y)}l${n1(s)} ${n1((r() - 0.5) * s)}l${n1(-s * 0.4)} ${n1(s * 0.6)}z`;
  }
  for (let i = 0; i < 420; i++) {
    const x = r() * W,
      y = r() * H,
      s = r() * r() * 5 + 0.7;
    f += `M${n1(x)} ${n1(y)}h${n1(s)}v${n1(s * 0.7)}h${n1(-s)}z`;
  }
  let or = '';
  if (!c.vis.semM) {
    const lx = lado === 1 ? W - 74 : 26;
    or += aceso(sinais(lx, -10, H + 10, 46, 4 + lado), p, 4.2, 0.95);
    const K = c.modo === 'krampus',
      X = lado === 1 ? 0 : W,
      S = lado === 1 ? 1 : -1,
      q = (v: number) => X + S * v;
    if (c.ele === 'Sangue')
      or += cheio(
        raiz(X, -6, lado === 1 ? 0.5 : 2.64, 640, 9, 5) +
          raiz(X, 60, lado === 1 ? 1.3 : 1.84, 560, 7, 11),
        p,
        0.8,
      );
    else if (c.ele === 'Energia') {
      let d = '';
      for (let i = 0; i < 6; i++) {
        let x = q(40 + i * 86),
          y = -10;
        d += `M${n1(x)} ${y}`;
        while (y < 120 + r() * 170) {
          x += (r() - 0.5) * 80;
          y += 18 + r() * 30;
          d += `L${n1(x)} ${n1(y)}`;
        }
      }
      or += aceso(d, p, 3.4, 0.9);
    } else if (c.ele === 'Medo') {
      let d = '';
      for (let i = 0; i < 26; i++)
        d += `M${n1(q(r() * 620))} ${n1(-10 + r() * 60)}l${n1(-S * (30 + r() * 90))} ${n1(40 + r() * 150)}`;
      or += aceso(d, p, 2.6, 0.6);
    } else {
      or += cheio(
        ramo([q(0), 70, q(160), 10, q(300), 170, q(520), 40], 8, 3, 0, 4) +
          ramo([q(80), -6, q(130), 150, q(330), 20, q(400), 150], 7, 3, 5, 3) +
          caracol(q(470), 96, 46, 0.4, 1.2, 9, -S) +
          caracol(q(250), 150, 38, 2.4, 1.1, 8, S),
        p,
        0.9,
      );
      if (K)
        or += cheio(
          sino(q(120), 26, 92, 0.12 * S) +
            sino(q(330), 14, 74, -0.16 * S) +
            sino(q(224), 74, 58, 0.2 * S) +
            sino(q(52), 118, 52, 0.26 * S),
          p,
          1,
        );
    }
  }
  const o = `<defs><radialGradient id="bm"><stop stop-color="${p.c}"/><stop offset=".55" stop-color="${mix(p.c, '#5a1404', 0.6)}" stop-opacity=".5"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></radialGradient><radialGradient id="bv" cx=".5" cy=".5" r=".75"><stop offset=".3" stop-color="${p.k}" stop-opacity=".72"/><stop offset="1" stop-color="${p.k}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/>${m}<path d="${g}" fill="${p.k}" opacity=".8"/><path d="${f}" fill="${p.c}" opacity=".34"/>${MF}<rect width="${W}" height="${H}" fill="url(#bv)"/>${or}`;
  memo.set(k, o);
  return o;
}
/** Caixa de cor com a borda gasta. */
const caixa = (x: number, y: number, w: number, h: number, p: Ph, s: number) => {
  const r = rnd(s * 41 + 7),
    l: string[] = [],
    n = Math.max(4, Math.round(w / 34));
  for (let i = 0; i <= n; i++) l.push(`${n1(x + (w * i) / n)} ${n1(y + (r() - 0.5) * 5)}`);
  for (let i = n; i >= 0; i--) l.push(`${n1(x + (w * i) / n)} ${n1(y + h + (r() - 0.5) * 5)}`);
  return `<path d="M${l.join('L')}z" fill="${p.cx}" fill-opacity=".95"/><path d="M${n1(x)} ${n1(y - 5)}h${n1(w)}M${n1(x)} ${n1(y + h + 5)}h${n1(w)}" stroke="${p.mo}" stroke-width="2.600" stroke-dasharray="90 4 30 3 160 5"/>`;
};
const IC: Record<string, string> = {
  g: 'M12 7a5 5 0 1 0 .1 0M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3',
  d: 'M12 4a8 8 0 1 0 .1 0M12 0v7M12 17v7M0 12h7M17 12h7',
  c: 'M4 9h4V5h4v4h4V6h4v8l-4 7H8l-4-6zM8 9v3M12 9v3M16 9v3',
  r: 'M20 12a8 8 0 1 1-3-6M20 2v5h-5',
};
export const FAS: Record<string, string> = {
  g: 'Fase geral',
  d: 'Fase à distância',
  c: 'Fase corpo a corpo',
  r: 'Reação',
};
export const faseDe = (a: Ac) => a.f || (a.t === 'luta' ? 'c' : a.t === 'pont' ? 'd' : 'g');
/** Título. "f|" na frente põe antes o cabeçalho da fase da rodada. */
const cabC = (p: Ph) => (n0: string, x: number, y: number, q: number, w: number) => {
  const m = n0.match(/^([gdcr])\|(.*)$/),
    n = m ? m[2] : n0,
    gh = m ? 52 * q : 0,
    f = cabe(n, FE, 27 * q, w);
  let s = '';
  if (m) {
    const g = FAS[m[1]],
      e = 23 * q;
    s +=
      `<path transform="translate(${n1(x)} ${n1(y + 6 * q)}) scale(${n1(e / 24)})" d="${IC[m[1]]}" fill="none" stroke="${p.cb}" stroke-width="2.400" stroke-linejoin="round"/>` +
      txt(g, x + 33 * q, y + 27 * q, FE, 32 * q, p.cb, { st: 0.7 }) +
      `<path d="M${n1(x)} ${n1(y + 38 * q)}h${n1(w)}" stroke="${p.mo}" stroke-width="2.600"/><path d="M${n1(x)} ${n1(y + 42 * q)}h${n1(w * 0.7)}" stroke="${p.mo}" stroke-width="1" opacity=".7"/>`;
  }
  return {
    h: gh + 31 * q,
    w: mede(n, FE, f),
    s: s + txt(n, x, y + gh + 23 * q, FE, f, p.cb, { st: 0.9 }),
  };
};
const placaT = (t: string, x: number, y: number, p: Ph) => {
  const w = mede(t, FE, 33) + 62;
  return (
    `<path d="M${x} ${y}h${n1(w)}l-5 46h${n1(-w + 2)}z" fill="${p.cb}"/><path d="M${x + 16} ${y + 13}l13 10l-13 10z" fill="${p.k}"/>` +
    txt(t, x + 38, y + 35, FE, 33, p.k, { st: 1 })
  );
};
const PV = (c: C) => c.rot.pv || 'PV';
/** Página 1: quem é, fases, defesas e a criatura inteira. */
export function chefe1(c: C): Folha {
  const p = corC(c),
    nf = nfDe(c, 'phi');
  let a = '',
    t = '';
  const X = 116,
    NM = c.nome || 'Sem nome',
    vi = NM.indexOf(','),
    A = vi > 0 ? NM.slice(0, vi) : NM,
    B = vi > 0 ? NM.slice(vi + 1).trim() : '';
  const n = nomeEm(A.toUpperCase(), X, 164, 100, B ? 560 : 900, nf, p.cb),
    bf = B ? cabe(B.toUpperCase(), FE, 46, 380) : 0;
  a +=
    (B ? txt(',', n.x + n.w + 2, 164, FE, 60, p.cb) : '') +
    n.s.replace('stroke-width', 'data-x') +
    (B ? txt(B.toUpperCase(), n.x + n.w + 28, 164, FE, bf, p.cb, { st: 1 }) : '') +
    `<path d="M${X} 184H${W - 116}" stroke="${p.mo}" stroke-width="2.600"/><path d="${astro(W / 2, 184, 15, 4, 0.34)}" fill="${p.mo}"/>`;
  t += Z('nome', X, 76, n.w + (B ? mede(B.toUpperCase(), FE, bf) + 30 : 0), 100);
  const el = nomeEl(c).toUpperCase(),
    ew = mede(el, TX, 25, 800) + 28;
  a +=
    `<path d="M${X} 208h${n1(ew)}l-4 34h${n1(-ew + 1)}z" fill="${p.c}"/>` +
    txt(el, X + 13, 234, TX, 25, lum(p.c) > 0.5 ? '#170a04' : '#ffffff', { w: 800 }) +
    txt(
      [c.cat, c.nv ? `Nível ${c.nv}` : ''].filter(Boolean).join(', '),
      X + ew + 16,
      234,
      TX,
      25,
      p.t,
      { o: 0.85 },
    );
  t += Z('id', X, 204, ew + 200, 42);
  let x = X;
  for (const [k] of AT) {
    const N = nAt(c, k).toUpperCase(),
      f = cabe(N, FE, 35, 160),
      w = mede(N, FE, f);
    a += txt(N, x, 300, FE, f, p.t, { st: 1 }) + dado(atT(c, k), x + w + 27, 288, 42, p.d, p.n);
    t += Z(`at:${k}`, x - 4, 262, w + 58, 52);
    x += w + 72;
  }
  const pe = perDe(c).filter((q) => q.d > 4),
    pr = rico(
      pe.map((q) => `*${q.n.toUpperCase()}* [${q.d}]`).join(', ') || 'Sem perícia treinada.',
      X,
      350,
      { ...tr(p, 24, 640), cB: p.t },
    );
  a += pr.svg;
  t += Z('pericias', X, 326, 640, pr.h + 6);
  /* fases */ const fa = c.fas.length ? c.fas : [{ pv: c.pvM, d: 0 }];
  {
    const X2 = 820;
    a +=
      `<path transform="translate(${X2} 222) scale(.44)" d="M50 90C10 62 2 40 8 24C16 4 40 6 50 26C60 6 84 4 92 24C98 40 90 62 50 90z" fill="${p.t}"/>` +
      txt(PV(c), X2 + 52, 262, FE, 44, p.t, { st: 1.2 });
    fa.forEach((q, i) => {
      const on = i === c.fn || fa.length === 1,
        y = 210 + i * 62,
        cur = on ? c.pv : q.pv,
        tx = on && c.pv !== c.pvM ? `${cur}` : String(q.pv);
      a +=
        `<g opacity="${on ? 1 : i < c.fn ? 0.34 : 0.62}"><path d="M${X2 + 118} ${y}h96l-3 54h-94z" fill="${on ? p.cb : p.cx}" stroke="${p.mo}" stroke-width="1.500"/>` +
        txt(tx, X2 + 165, y + 43, FE, 48, on ? p.k : p.t, { a: 'middle', st: 1.4 }) +
        (i < c.fn
          ? `<path d="M${X2 + 112} ${y + 28}h106" stroke="${p.t}" stroke-width="4"/>`
          : '') +
        (fa.length > 1
          ? txt('FASE', X2 + 226, y + 37, TX, 25, p.t, { w: 800 }) +
            `<path d="M${X2 + 314} ${y + 3}l24 24l-24 24l-24 -24z" fill="${p.d}"/>` +
            txt(String(i + 1), X2 + 314, y + 37, FE, 30, p.n, { a: 'middle', st: 1 })
          : '') +
        '</g>';
      t += Z(on ? 'pv' : `fase:${i}`, X2 + 110, y - 2, 232, 60);
    });
    const y = 214 + fa.length * 62,
      bw = 338;
    a +=
      `<path d="M${X2} ${y}h${bw}v13h${-bw}z" fill="${p.k}" fill-opacity=".6" stroke="${p.mo}" stroke-width="1.500"/><path d="M${X2} ${y}h${n1((bw * c.pv) / Math.max(1, c.pvM))}v13H${X2}z" fill="${p.br}"/>` +
      (c.pdM
        ? txt(
            `${c.rot.pd || 'PD'} ${c.pd === c.pdM ? c.pdM : `${c.pd}/${c.pdM}`}`,
            X2,
            y + 44,
            FE,
            30,
            p.t,
            { st: 0.7 },
          )
        : '');
    if (c.pdM) t += Z('pd', X2, y + 16, 200, 34);
  }
  /* texto à esquerda, criatura à direita */ const y0 = 376 + pr.h,
    qd = c.hab.find((h) => h.t === 'Quadro') ?? c.hab.find((h) => /presença aterradora/i.test(h.n)),
    bl: Bl[] = [
      ...(c.rd
        ? [
            {
              z: 'pv',
              n: `Redução de dano ${c.rd}`,
              x: c.rdx || 'Tire esse tanto de todo dano que ela sofre.',
            },
          ]
        : []),
      ...(c.desc ? [{ z: 'id', n: '', x: c.desc, liso: true }] : []),
      ...c.hab
        .filter((h) => h !== qd)
        .map((h): Bl => ({
          z: `hab:${h.id}`,
          n: h.n,
          x: h.x || ' ',
          tg: etiq(h),
          bar: h.bar ? { ...h.bar, k: `bar:${h.id}` } : undefined,
        })),
    ];
  const TW = 500;
  let bf0 = 23.5,
    bh = 0;
  if (qd) {
    bh = rico(qd.x, 0, 0, tr(p, bf0, TW - 56)).h + 88;
  }
  const h = corre(bl, [{ x: X, y: y0, w: TW, b: 1640 - bh }], p, cabC(p), {
    fs: 25,
    gap: 15,
    pip: 'l',
    mx: 1.12,
  });
  a += h.a;
  t += h.t;
  if (qd) {
    const y = Math.min(h.fim[0] + 26, 1640 - bh + 8);
    a +=
      caixa(X - 14, y, TW + 28, bh - 14, p, 5) +
      cabC(p)(qd.n, X + 14, y + 16, 1, TW - 28).s +
      rico(qd.x, X + 14, y + 72, tr(p, bf0, TW - 28)).svg;
    t += Z(`hab:${qd.id}`, X - 14, y, TW + 28, bh - 14);
  }
  const tall = c.img.w && c.img.h ? c.img.h / c.img.w : 2.2,
    al = Math.min(1270, 800 * tall);
  return {
    w: W,
    h: H,
    c: [
      chao(p, c, 0),
      `<defs><linearGradient id="bf" x2="0" y2="1"><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="bk" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#bf)"/></mask></defs><g mask="url(#bk)">${retrato(c.img, Math.max(900, W + 10 - al / tall / 2), H - al - 6, al, c.vis.rec || p.c, 6, c.vis.claro && !!c.img.u, W, H, c.vis.sem, p.c)}</g>`,
      a,
    ],
    toque: Z('img', 660, 480, 560, 1180) + t,
  };
}
/** Página 2: as ações, na ordem da rodada. */
export function chefe2(c: C): Folha {
  const p = corC(c);
  let a = placaT('AÇÕES', 92, 196, p),
    t = '';
  const bl: Bl[] = [];
  for (const f of ['g', 'd', 'c', 'r'])
    c.ac
      .filter((q) => faseDe(q) === f)
      .forEach((q, i) => {
        const k = q.t ? perK(c, q.t) : null;
        bl.push({
          z: `ac:${q.id}`,
          n: `${i ? '' : f + '|'}${q.n || 'Ação'}`,
          dd: k ? `[${k.d}]+[${atT(c, k.a)}] ` : '',
          x: `${k ? `*${q.t === 'luta' ? 'Corpo a corpo' : q.t === 'pont' ? 'À distância' : k.n}.* ` : ''}${q.x}`,
        });
      });
  if (!bl.length) t += Z('ac', 92, 160, 1000, 300);
  const h = corre(
    bl,
    [
      { x: 92, y: 268, w: 506, b: 1630 },
      { x: 640, y: 196, w: 506, b: 1630 },
    ],
    p,
    cabC(p),
    { fs: 26, gap: 17, mx: 1.3 },
  );
  a += h.a;
  t += h.t;
  return { w: W, h: H, c: [chao(p, c, 1), a], toque: t };
}
/** Página 3: táticas, o que funciona contra ela, enigma e história. */
export function chefe3(c: C): Folha {
  const p = corC(c);
  let a = '',
    t = '';
  const li = (l: C['tat']) => l.map((q) => `- *${q.n}.* ${q.x}`).join('\n'),
    es = c.est.filter(Boolean),
    bl: Bl[] = [
      {
        z: 'est',
        n: 'Táticas',
        x:
          [
            es.length
              ? es
                  .map((q, i) =>
                    es.length > 1 ? `*Rodada ${i + 1}.* ${q}${/[.!?]$/.test(q) ? '' : '.'}` : q,
                  )
                  .join(' ')
              : '',
            li(c.tat),
          ]
            .filter(Boolean)
            .join('\n') || 'Escreva em Estratégia o que ela faz para vencer.',
      },
      ...(c.eqp.length ? [{ z: 'est', n: 'O que funciona contra ela', x: li(c.eqp) }] : []),
      ...(c.en ? [{ z: 'en', n: nomeEn(c), x: c.en }] : []),
      ...(c.hist ? [{ z: 'costas', n: 'História', x: c.hist }] : []),
      ...(c.secX ? [{ z: 'costas', n: c.secT || 'Segredo', x: c.secX }] : []),
      ...(c.it.length
        ? [{ z: 'itens', n: 'Itens', x: c.it.map((q) => `- *${q.n}.* ${q.x}`).join('\n') }]
        : []),
      ...(c.rel.length
        ? [{ z: 'costas', n: 'Relações', x: c.rel.map((q) => `- *${q.n}.* ${q.x}`).join('\n') }]
        : []),
    ];
  const cab = (n: string, x: number, y: number, q: number, w: number) => {
    const f = cabe(n, FE, 37 * q, w);
    return { h: 48 * q, w: mede(n, FE, f), s: txt(n, x, y + 33 * q, FE, f, p.cb, { st: 1.1 }) };
  };
  let h = corre(
    bl,
    [
      { x: 142, y: 176, w: 462, b: 1530 },
      { x: 646, y: 176, w: 462, b: 1530 },
    ],
    p,
    cab,
    { fs: 26, gap: 24, mx: 1.3, eq: bl.length > 2 },
  );
  a += caixa(104, 138, 1032, Math.min(1424, Math.max(...h.fim) - 138 + 10), p, 9) + h.a;
  t += h.t;
  const n = c.nome || 'Sem nome';
  a += fx(
    txt(n, W / 2, 1626, FE, 30, p.cb, { a: 'middle' }) +
      `<path d="M${W / 2 - 330} 1616h${n1(300 - mede(n, FE, 30) / 2 + 10)}M${W / 2 + 330} 1616h${n1(-310 + mede(n, FE, 30) / 2)}" stroke="${p.mo}" stroke-width="2"/>`,
  );
  return { w: W, h: H, c: [chao(p, c, 2), a], toque: t };
}
