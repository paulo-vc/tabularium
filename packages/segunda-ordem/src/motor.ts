/* Peças comuns dos temas próprios: atributos com perícias, vida e textos que se ajeitam sozinhos. */
import { type Ak } from './base';
import {
  atT,
  carga,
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
import { Z, mix, saco } from './folhas';
import { retr } from './higan';
import { medeRel, relG } from './relac';
import { cabe, dado, fx, mede, pip, rico, txt, type Tr } from './traco';
export interface Tm {
  c: string;
  k: string;
  t: string;
  d: string;
  n: string;
  b: string;
  ti: string;
  tw: number;
  tx: string;
  bw: number;
  esc?: number;
  ent?: number;
}
export interface Pc {
  a: string;
  t: string;
  h: number;
}
export const tr = (m: Tm, fs: number, max: number): Tr => ({
  fam: m.tx,
  famB: m.tx,
  wB: m.bw,
  stB: m.bw > 400 ? 0 : 0.5,
  fs: fs * (m.esc ?? 1),
  lh: fs * (m.esc ?? 1) * (m.ent ?? 1.28),
  c: m.t,
  cB: m.b,
  cD: m.d,
  nB: m.n,
  max,
});
/** Nome que encolhe para caber. */
export const nomeEm = (
  n: string,
  x: number,
  y: number,
  fs: number,
  max: number,
  nf: readonly [string, number, number, string],
  c: string,
  a: 'start' | 'middle' | 'end' = 'start',
) => {
  const f = cabe(n, nf[0], fs, max / nf[2], nf[1], 0.01),
    w = mede(n, nf[0], f, nf[1], 0.01) * nf[2],
    x0 = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x;
  return { w, x: x0, f, s: txt(n, x0, y, nf[0], f, c, { w: nf[1], sx: nf[2], ls: 0.01 }) };
};
/** Uma coluna: o atributo em cima e as perícias dele embaixo. */
export function coluna(
  f: F,
  k: Ak,
  x: number,
  y: number,
  w: number,
  lh: number,
  m: Tm,
  o: {
    selo?: (x: number, y: number, s: number) => string;
    cab?: number;
    linha?: string;
    so?: boolean;
  } = {},
): Pc {
  const s0 = o.selo ? 56 : 0,
    cb = o.cab ?? 70,
    N = nAt(f, k);
  let a = o.selo ? fx(o.selo(x, y, s0)) : '';
  a +=
    txt(N, x + (s0 ? s0 + 12 : 0), y + 41, m.ti, cabe(N, m.ti, 35, w - s0 - 66, m.tw), m.t, {
      w: m.tw,
    }) +
    dado(atT(f, k), x + w - 24, y + 28, 45, m.d, m.n) +
    (o.linha ??
      `<path d="M${x} ${y + cb - 2}h${w}l-3 2.400h${-w + 3}z" fill="${m.c}" opacity=".75"/>`);
  let t = Z(`at:${k}`, x - 4, y - 4, w + 8, cb);
  const l = perDe(f).filter((q) => q.a === k && (!o.so || q.d > 4));
  l.forEach((q, j) => {
    const z = y + cb + 23 + j * lh,
      on = q.d > 4,
      fs = Math.min(23, lh * 0.7);
    a +=
      txt(
        q.n,
        x + 2,
        z + fs * 0.34,
        m.tx,
        cabe(q.n, m.tx, fs * (m.esc ?? 1), w - 46, on ? m.bw : 400),
        m.t,
        { w: on ? m.bw : 400, o: on ? 1 : 0.62 },
      ) + dado(q.d, x + w - 20, z, Math.min(28, lh * 0.88), on ? m.d : mix(m.d, m.k, 0.5), m.n);
    t += Z(`per:${q.k}`, x - 4, z - lh / 2, w + 8, lh);
  });
  return { a, t, h: cb + 23 + l.length * lh };
}
/** Quadradinhos de vida numa caixa, ou uma barra quando são muitos. */
export function marcas(
  f: F,
  k: 'pv' | 'pd',
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
  pp: string,
): Pc {
  const v = f[k],
    M = k === 'pv' ? f.pvM : f.pdM;
  let a = '',
    t = '';
  if (!M) return { a, t, h: 0 };
  if (M > 90)
    return {
      a: `<path d="M${x} ${y}h${w}v14h${-w}z" fill="none" stroke="${c}" stroke-width="1.500"/><path d="M${x} ${y}h${((w * v) / M).toFixed(1)}v14h${((-w * v) / M).toFixed(1)}z" fill="${c}"/>`,
      t: '',
      h: 14,
    };
  const cs = M > 40 ? 15 : M > 30 ? 12 : 10,
    g = w / cs,
    rs = Math.ceil(M / cs),
    rh = Math.min(25, h / rs);
  for (let j = 0; j < M; j++) {
    const px = x + g / 2 + (j % cs) * g,
      py = y + rh / 2 + Math.floor(j / cs) * rh;
    a += pip(f.vis.pip || pp, px, py, Math.min(17, g * 0.7, rh * 0.74), j < v, c);
    t += Z(`${k}:${j + 1}`, px - g / 2, py - rh / 2, g, rh);
  }
  return { a, t, h: rs * rh };
}
export interface Bl {
  z: string;
  n: string;
  x: string;
  /** custo e tipo */ tg?: string;
  dd?: string;
  bar?: { v: number; m: number; k: string };
  liso?: boolean;
}
/** Tudo que é texto na ficha, em ordem. */
export function blocos(f: F): Bl[] {
  const hb = f.hab.map((h): Bl => ({
    z: `hab:${h.id}`,
    n: h.n || 'Habilidade',
    x: h.x || ' ',
    tg: etiq(h),
    bar:
      ehImp(h) && f.impM
        ? { v: f.imp, m: f.impM, k: 'imp' }
        : h.bar
          ? { ...h.bar, k: `bar:${h.id}` }
          : undefined,
  }));
  if (f.t === 'a') return hb;
  const es = f.est.filter(Boolean);
  return [
    ...(f.desc ? [{ z: 'id', n: '', x: f.desc, liso: true }] : []),
    ...(es.length
      ? [
          {
            z: 'est',
            n: 'Como age',
            x:
              es.length > 1
                ? f.est
                    .map((q, i) =>
                      q ? `*Rodada ${i + 1}.* ${q}${/[.!?]$/.test(q) ? '' : '.'}` : '',
                    )
                    .filter(Boolean)
                    .join(' ')
                : es[0],
          },
        ]
      : []),
    ...f.ac.map((q): Bl => {
      const p = q.t ? perK(f, q.t) : null;
      return {
        z: `ac:${q.id}`,
        n: q.n || 'Ação',
        dd: p ? `[${p.d}]+[${atT(f, p.a)}] ` : '',
        x: `${p ? `*${q.t === 'luta' ? 'Corpo a corpo' : q.t === 'pont' ? 'À distância' : p.n}.* ` : ''}${q.x}`,
      };
    }),
    ...hb,
    ...(f.en ? [{ z: 'en', n: nomeEn(f), x: f.en }] : []),
  ];
}
export interface Cl {
  x: number;
  y: number;
  w: number;
  b: number;
}
/** Distribui os blocos nas colunas e diminui a letra até caber tudo. cab desenha o título. */
export function corre(
  bl: Bl[],
  cols: Cl[],
  m: Tm,
  cab: (
    n: string,
    x: number,
    y: number,
    q: number,
    w: number,
  ) => { s: string; h: number; w: number },
  o: { fs?: number; gap?: number; pip?: string; eq?: boolean; mx?: number } = {},
): { a: string; t: string; fim: number[] } {
  let a = '',
    t = '',
    fim: number[] = [];
  for (let q = o.mx ?? 1; q > 0.4; q -= 0.035) {
    a = '';
    t = '';
    let i = 0,
      y = cols[0].y,
      ok = true;
    fim = cols.map((c) => c.y);
    for (const b of bl) {
      let c = cols[i];
      const H = (z: Cl) => {
        const cb = b.n && !b.liso ? cab(b.n, z.x, 0, q, z.w).h : 0;
        return cb + rico((b.dd ?? '') + b.x, z.x, 0, tr(m, (o.fs ?? 22) * q, z.w)).h;
      };
      if (o.eq) {
        i = fim.indexOf(Math.min(...fim));
        c = cols[i];
        y = fim[i];
      } else if (y + H(c) > c.b && i < cols.length - 1) {
        i++;
        c = cols[i];
        y = c.y;
      }
      const y0 = y;
      if (b.n && !b.liso) {
        const tz = 17 * q,
          tg = (b.bar?.m ?? 0) > 5 ? '' : b.tg,
          tW = tg ? mede(tg, m.tx, tz, m.bw) + 14 * q : 0,
          k = cab(b.n, c.x, y, q, c.w - tW - (b.bar ? Math.min(b.bar.m * 28 * q, c.w * 0.5) : 0)),
          pt = b.bar ? Math.min(28 * q, (c.w - tW - k.w - 20 * q) / b.bar.m) : 0;
        a += k.s;
        if (tg)
          a += txt(tg, c.x + c.w, y + k.h * 0.4 + tz * 0.36, m.tx, tz, m.b, { a: 'end', w: m.bw });
        if (b.bar)
          for (let j = 0; j < b.bar.m; j++) {
            const bx = c.x + k.w + 20 * q + j * pt,
              by = y + k.h * 0.4;
            a += pip(o.pip ?? 'q', bx, by, Math.min(20 * q, pt * 0.74), j < b.bar.v, m.c, 1.8);
            t += Z(`${b.bar.k}:${j + 1}`, bx - pt / 2, by - 17 * q, pt, 34 * q);
          }
        y += k.h;
      }
      const fs = (o.fs ?? 22) * q * (m.esc ?? 1),
        r = rico((b.dd ?? '') + b.x, c.x, y + fs, tr(m, (o.fs ?? 22) * q, c.w));
      a += b.liso ? `<g opacity=".86">${r.svg}</g>` : r.svg;
      y += r.h + (o.gap ?? 24) * q;
      t = Z(b.z, c.x - 8, y0, c.w + 16, y - y0 - 4) + t;
      fim[i] = y;
      if (y - (o.gap ?? 24) * q > c.b) ok = false;
    }
    if (ok) break;
  }
  return { a, t, fim };
}
/** As linhas de itens: foto, nome grande, espaços e o que ele faz. e é a escala da página. */
export function itensG(s: S, m: Tm, X0: number, y0: number, W0: number, B0: number, e = 1): string {
  let a = '';
  const dois = W0 > 800 * e && s.it.length > 5,
    CI = dois ? (W0 - 36) / 2 : W0,
    por = Math.max(dois ? 4 : 5, Math.ceil(s.it.length / (dois ? 2 : 1))),
    lh0 = Math.min(132 * e, (B0 - y0) / por),
    pes = (i: number) => {
      const q = s.it[i];
      return !q ? 1 : q.x.length > 170 ? 1.75 : q.x.length > 110 ? 1.35 : q.x.length < 45 ? 0.8 : 1;
    };
  /* quem tem texto longo ganha mais altura */ const som = [0, 1].map((k) => {
      let q = 0;
      for (let j = 0; j < por; j++) q += pes(k * por + j);
      return q;
    }),
    alt = (i: number) => (lh0 < 128 * e ? (lh0 * por * pes(i)) / som[i >= por ? 1 : 0] : lh0);
  let z = y0;
  for (let i = 0; i < por * (dois ? 2 : 1); i++) {
    const c0 = i >= por ? por : 0;
    if (i === c0) z = y0;
    else z += alt(i - 1);
    const lh = alt(i),
      it = s.it[i],
      X = X0 + (i >= por ? CI + 36 : 0);
    if (!it) {
      a += `<path d="M${X} ${(z + lh - 5).toFixed(1)}h${CI.toFixed(1)}" stroke="${m.t}" stroke-opacity=".16"/>`;
      continue;
    }
    const ph = it.u ? Math.min(92 * e, lh - 16) : 0,
      x = X + (ph ? ph + 14 : 4),
      nk = Math.min(27 * e, lh * 0.36),
      cw = 58 * e,
      w = CI - (x - X) - 6;
    if (i % 2 === 0)
      a += `<path d="M${X - 6} ${(z + 2).toFixed(1)}h${(CI + 12).toFixed(1)}v${(lh - 7).toFixed(1)}h${(-CI - 12).toFixed(1)}z" fill="${m.t}" opacity=".07"/>`;
    a += `<path d="M${X} ${(z + lh - 5).toFixed(1)}h${CI.toFixed(1)}" stroke="${m.c}" stroke-opacity=".6" stroke-width="1.500"/>`;
    if (ph) a += retr(it.u, X, z + (lh - 5 - ph) / 2, ph, m.c, m.k, it.n);
    const d2 = !!it.x && lh > 40 * e,
      fz0 = Math.min(22.5 * e, Math.max(15 * e, lh * 0.2));
    let fz = fz0;
    if (d2)
      while (
        fz > 13 * e &&
        rico(it.x, 0, 0, tr(m, fz, w)).n >
          Math.max(1, Math.floor((lh - 14 - nk * 1.15) / (fz * 1.2)))
      )
        fz -= 0.5;
    const r = d2 ? rico(it.x, 0, 0, tr(m, fz, w)) : null,
      H = nk + (r ? r.h + 2 : 0),
      y1 = z + (lh - 5 - H) / 2 + nk * 0.84;
    a +=
      txt(it.n, x, y1, m.tx, cabe(it.n, m.tx, nk, w - cw, m.bw), m.t, { w: m.bw }) +
      saco(X + CI - 24 * e - mede(String(it.e), m.tx, 24 * e, m.bw) - 8, y1 - 18 * e, 20 * e, m.c) +
      txt(String(it.e), X + CI - 4, y1, m.tx, 24 * e, m.t, { a: 'end', w: m.bw });
    if (r) a += rico(it.x, x, y1 + fz * 1.2, tr(m, fz, w)).svg;
  }
  return a;
}
/** Costas: nome, história, relações com foto e itens, em qualquer visual. */
export function costasG(
  s: S,
  m: Tm,
  o: {
    x: number;
    y: number;
    w: number;
    b: number;
    ix: number;
    iy: number;
    iw: number;
    ib: number;
    nf: readonly [string, number, number, string];
    cab: (
      n: string,
      x: number,
      y: number,
      q: number,
      w: number,
    ) => { s: string; h: number; w: number };
    pip: string;
    linha?: string;
  },
): { a: string; t: string } {
  let a = '',
    t = '';
  const n = nomeEm(s.nome || 'Sem nome', o.x, o.y + 62, 84, o.w * 0.72, o.nf, m.t);
  a += n.s;
  if (s.idade)
    a += txt(
      /\d$/.test(s.idade) ? `${s.idade} anos` : s.idade,
      o.x + n.w + 24,
      o.y + 60,
      m.tx,
      25,
      m.b,
      { w: m.bw },
    );
  t += Z('costas', o.x - 6, o.y - 10, o.w, 90);
  let y = o.y + 106;
  if (s.resumo) {
    const r = rico(`*${s.resumo.replace(/\*/g, '')}*`, o.x, y + 8, tr(m, 27, o.w));
    a += r.svg;
    y += r.h + 14;
  }
  const nr = s.rel.length,
    mR = (o.b - o.y) * 0.46,
    yR = o.b - (nr ? medeRel(nr, o.w, mR).h : 42) - 58,
    tem = !!(s.secT || s.secX),
    lin = tem ? s.secL.slice(0, 4).length : 0;
  let f = 30;
  const hS = (z: number) => (tem ? 62 + rico(s.secX, 0, 0, tr(m, z, o.w)).h + lin * 30 : 0);
  while (f > 10 && y + rico(s.hist || ' ', 0, 0, tr(m, f, o.w)).h + hS(f) > yR - 8) f -= 0.7;
  const h = rico(s.hist || ' ', o.x, y + f, tr(m, f, o.w));
  a += h.svg;
  t += Z('costas', o.x - 6, y - 10, o.w + 12, Math.max(90, h.h + 20));
  y += h.h + 22;
  if (tem) {
    const k = o.cab(s.secT || 'Segredo', o.x, y, 0.9, o.w);
    a += k.s;
    const r = rico(s.secX, o.x, y + k.h + f, tr(m, f, o.w));
    a += r.svg;
    let ly = y + k.h + r.h;
    for (let i = 0; i < lin; i++) {
      a +=
        `<path d="M${o.x} ${ly + 24}H${o.x + o.w}" stroke="${m.t}" stroke-opacity=".35"/>` +
        txt(s.secL[i], o.x + 4, ly + 18, m.tx, cabe(s.secL[i], m.tx, 20, o.w - 12), m.t);
      ly += 30;
    }
    t += Z('costas', o.x - 6, y, o.w + 12, ly - y);
  }
  {
    const k = o.cab('Relações', o.x, yR, 1, o.w);
    a += fx(k.s);
  }
  {
    const g = relG(
      s.rel,
      {
        ti: m.ti,
        tw: m.tw,
        c: m.c,
        t: m.t,
        k: m.k,
        pip: o.pip,
        R: (z, x) => ({ ...tr(m, z, x), lh: z * (m.esc ?? 1) * 1.17 }),
      },
      o.x,
      yR + 62,
      o.w,
      mR,
    );
    a += g.a;
    t += g.t;
  }
  if (!nr) {
    a += txt('Ninguém ainda.', o.x, yR + 84, m.tx, 21, m.t, { o: 0.6 });
    t += Z('rel', o.x, yR, o.w, 90);
  }
  {
    const k = o.cab('Itens', o.ix, o.iy, 1, o.iw);
    a +=
      fx(k.s) +
      ((z) =>
        saco(o.ix + o.iw - mede(z, m.tx, 21, m.bw) - 34, o.iy - 1, 25, m.c) +
        txt(z, o.ix + o.iw, o.iy + 19, m.tx, 21, m.t, { a: 'end', w: m.bw }))(
        `${carga(s)} de ${s.cap} espaços`,
      );
    a += itensG(s, m, o.ix, o.iy + 54, o.iw, o.ib);
    t += Z('itens', o.ix - 8, o.iy, o.iw + 16, o.ib - o.iy);
  }
  return { a, t };
}
/** Linha com as perícias treinadas da criatura. */
export const treinadas = (c: C) =>
  perDe(c)
    .filter((q) => q.d > 4)
    .map((q) => `*${q.n}* [${q.d}]`)
    .join(', ');
export const vidaTxt = (f: F, k: 'pv' | 'pd') =>
  `${nBar(f, k)} ${f[k] === (k === 'pv' ? f.pvM : f.pdM) ? f[k] : `${f[k]}/${k === 'pv' ? f.pvM : f.pdM}`}`;
