/* Folhas só para criaturas: autópsia, câmera, bestiário e ritual. */
import { AT, type Ak } from './base';
import { seloF } from './selos';
import { atT, corE, corF, nAt, nomeEl, type C, type F, type S } from './tipos';
import { Z, lum, mix, nfDe, retrato, type Folha } from './folhas';
import { chao13, cor13, croma } from './novos';
import { blocos, corre, costasG, nomeEm, tr, treinadas, type Tm } from './motor';
import { MF, astro, cabe, dado, fx, mede, rico, rnd, txt } from './traco';
const n1 = (v: number) => v.toFixed(1),
  nas = (c: string) => (lum(c) < 0.45 ? '#ffffff' : '#120c08'),
  P = (l: number[][], z = true) =>
    l.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('') + (z ? 'z' : '');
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
const PVn = (f: F) => f.rot.pv || 'PV',
  PDn = (f: F) => f.rot.pd || 'PD',
  deM = (v: number, m: number) => (v === m ? `${m}` : `${v}/${m}`);
const trio = (
  c: C,
  x: number,
  y: number,
  w: number,
  m: Tm,
  o: { s?: number; fs?: number; cor?: string; peso?: number } = {},
) => {
  let a = '',
    t = '';
  AT.forEach(([k], i) => {
    const X = x + (w / 3) * i,
      s = o.s ?? 46,
      n = nAt(c, k),
      f = cabe(n, m.ti, o.fs ?? 27, w / 3 - s - 24, o.peso ?? m.tw);
    a +=
      dado(atT(c, k as Ak), X + s / 2 + 2, y, s, m.d, m.n) +
      txt(n, X + s + 12, y + f * 0.35, m.ti, f, o.cor ?? m.t, { w: o.peso ?? m.tw });
    t += Z(`at:${k}`, X, y - s / 2 - 5, w / 3 - 8, s + 10);
  });
  return { a, t };
};
/* ================= autópsia ================= */
const SE = 'Special Elite',
  O = 'Belleza';
interface Pp extends Tm {
  mo: string;
  tinta: string;
}
const cor8 = (f: F): Pp => {
  const v = f.vis,
    c = corF(f),
    k = v.fun || (v.claro ? '#f7f6ef' : '#d9d5c3'),
    cl = lum(k) > 0.42,
    t = v.let || (cl ? '#1b1d22' : '#e8e6da'),
    c2 = cl && lum(c) > 0.55 ? mix(c, '#000000', 0.55) : c,
    d = v.dad || c2;
  return {
    c: c2,
    k,
    t,
    d,
    n: nas(d),
    b: c2,
    ti: SE,
    tw: 400,
    tx: SE,
    bw: 400,
    esc: 0.92,
    mo: v.mol || t,
    tinta: cl ? '#2c3f6e' : '#9db4e8',
  };
};
const chao8 = (p: Pp, sem: boolean) =>
  guarda(`8|${p.k}|${p.c}|${p.t}|${p.mo}|${sem}`, () => {
    const W = 1600,
      H = 1193,
      r = rnd(613);
    let g = '',
      m = '',
      s = '',
      q = '';
    for (let i = 0; i < 1100; i++) g += `M${n1(r() * W)} ${n1(r() * H)}h${n1(r() * 4 + 0.5)}`;
    for (let i = 0; i < 18; i++)
      m += `<ellipse cx="${n1(r() * W)}" cy="${n1(r() * H)}" rx="${n1(60 + r() * 220)}" ry="${n1(40 + r() * 120)}" fill="url(#mz)" opacity="${(0.08 + r() * 0.14).toFixed(3)}"/>`;
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.283,
        b = 74 + (r() - 0.5) * 7,
        l = 0.05 + r() * 0.24;
      s += `M${n1(1460 + Math.cos(a) * b)} ${n1(150 + Math.sin(a) * b)}A${n1(b)} ${n1(b)} 0 0 1 ${n1(1460 + Math.cos(a + l) * b)} ${n1(150 + Math.sin(a + l) * b)}`;
    }
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.283,
        d = r() * r() * 210,
        z = 1 + r() * r() * 11;
      q += `M${n1(1130 + Math.cos(a) * d - z)} ${n1(1120 + Math.sin(a) * d * 0.5)}a${n1(z)} ${n1(z * 0.8)} 0 1 0 ${n1(z * 2)} 0a${n1(z)} ${n1(z * 0.8)} 0 1 0 ${n1(-z * 2)} 0z`;
    }
    return `<defs><radialGradient id="mz"><stop stop-color="#5a3208"/><stop offset="1" stop-color="#5a3208" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/>${m}<path d="${g}" stroke="${p.t}" stroke-opacity=".16" stroke-width="1.100"/><path d="${s}" fill="none" stroke="#6b3f16" stroke-opacity=".3" stroke-width="5"/><path d="${q}" fill="#7d1512" opacity=".5"/><path d="M0 398h${W}M0 796h${W}" stroke="${p.t}" stroke-opacity=".1" stroke-width="2"/>${MF}${sem ? '' : `<path d="M44 40H${W - 44}V${H - 40}H44zM50 46H${W - 50}V${H - 46}H50z" fill="none" stroke="${p.mo}" stroke-width="2"/>`}`;
  });
const cx8 = (p: Pp, x: number, y: number, w: number, h: number, n: string) =>
  `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="none" stroke="${p.mo}" stroke-width="1.800"/>` +
  fx(txt(n.toUpperCase(), x + 9, y + 18, O, 15, p.t, { o: 0.75, ls: 0.06, st: 0.3 }));
const cab8 = (p: Pp) => (n: string, x: number, y: number, q: number, w: number) => {
  const N = n.toUpperCase(),
    f = cabe(N, SE, 23 * q, w - 24, 400, 0.03),
    l = mede(N, SE, f, 400, 0.03);
  return {
    h: 32 * q,
    w: l + 20 * q,
    s:
      `<path d="M${n1(x)} ${n1(y)}h${n1(l + 18 * q)}v${n1(28 * q)}h${n1(-l - 18 * q)}z" fill="${p.t}"/>` +
      txt(N, x + 9 * q, y + 21 * q, SE, f, p.k, { ls: 0.03 }) +
      `<path d="M${n1(x + l + 18 * q)} ${n1(y + 27 * q)}H${n1(x + w)}" stroke="${p.t}" stroke-width="1.600"/>`,
  };
};
/** Contorno de corpo para marcar, com as linhas do exame. */
const boneco = (x: number, y: number, h: number, c: string) => {
  const e = h / 200,
    L = (l: number[][]) => l.map(([a, b]) => [x + a * e, y + b * e]),
    m = [
      [9, 28],
      [13, 33],
      [27, 38],
      [33, 52],
      [36, 78],
      [42, 104],
      [40, 112],
      [35, 108],
      [28, 82],
      [23, 60],
      [21, 84],
      [24, 108],
      [21, 146],
      [18, 186],
      [24, 197],
      [9, 197],
      [8, 184],
      [6, 146],
      [0, 114],
    ],
    e2 = m.map(([a, b]) => [-a, b]).reverse();
  return `<path d="M${n1(x)} ${n1(y)}a${n1(12 * e)} ${n1(15 * e)} 0 1 1 -.1 0z${P(L([...m, ...e2]))}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M${n1(x - 18 * e)} ${n1(y + 40 * e)}L${n1(x)} ${n1(y + 60 * e)}L${n1(x + 18 * e)} ${n1(y + 40 * e)}M${n1(x)} ${n1(y + 60 * e)}V${n1(y + 106 * e)}" stroke="${c}" stroke-width="1.800" stroke-dasharray="6 4" fill="none"/>`;
};
function folha8(c: C): Folha {
  const W = 1600,
    H = 1193,
    p = cor8(c),
    nf = nfDe(c, 'spe');
  let a = '',
    t = '';
  a += fx(
    txt('EXAME DE CRIATURA', 74, 92, SE, 38, p.t, { ls: 0.04 }) +
      txt('Não fotografar. Não levar para casa.', 76, 118, O, 20, p.t, { o: 0.75 }),
  );
  a += cx8(p, 72, 138, 640, 84, 'Nome');
  const n = nomeEm(c.nome || 'Sem nome', 88, 208, 54, 606, nf, p.tinta);
  a += n.s;
  t += Z('nome', 72, 138, 640, 84);
  a +=
    cx8(p, 72, 222, 320, 62, 'Categoria') +
    txt(c.cat || 'Criatura', 88, 272, SE, cabe(c.cat || 'Criatura', SE, 25, 290), p.tinta) +
    cx8(p, 392, 222, 320, 62, 'Elemento') +
    txt(nomeEl(c), 408, 272, SE, cabe(nomeEl(c), SE, 25, 290), p.tinta);
  t += Z('id', 72, 222, 640, 62);
  const pc = c.pdM ? 200 : 320;
  a += cx8(p, 72, 284, pc, 74, PVn(c)) + txt(deM(c.pv, c.pvM), 88, 346, SE, 42, p.c);
  t += Z('pv', 72, 284, pc, 74);
  if (c.pdM) {
    a += cx8(p, 272, 284, 200, 74, PDn(c)) + txt(deM(c.pd, c.pdM), 288, 346, SE, 42, p.c);
    t += Z('pd', 272, 284, 200, 74);
  }
  const rx = 72 + pc * (c.pdM ? 2 : 1);
  a +=
    cx8(p, rx, 284, 712 - rx, 74, 'Redução de dano') +
    txt(c.rd ? String(c.rd) : 'nenhuma', rx + 16, 346, SE, c.rd ? 42 : 26, p.c);
  t += Z('pv', rx, 284, 712 - rx, 74);
  a += cx8(p, 72, 358, 640, 76, '');
  const q = trio(c, 88, 397, 620, p, { s: 48, fs: 26 });
  a += q.a;
  t += q.t;
  const pr = rico(treinadas(c) || 'Nenhuma perícia treinada.', 88, 480, tr(p, 22, 608));
  a += cx8(p, 72, 434, 640, pr.h + 40, 'Perícias') + pr.svg;
  t += Z('pericias', 72, 434, 640, pr.h + 40);
  const y0 = 434 + pr.h + 40,
    fh = 1130 - y0 - 24,
    fx0 = 72,
    fw = 640;
  a += cx8(p, fx0, y0, fw, 1130 - y0, 'Registro');
  const px = 96,
    pw = 400,
    py = y0 + 34,
    ph = fh - 22,
    ci = `<defs><clipPath id="au"><path d="M${px + 12} ${py + 12}h${pw - 24}v${ph - 24}h${-pw + 24}z"/></clipPath></defs>`;
  let rg = '';
  for (let i = 0; i < 16; i++)
    rg += `M${px + 12} ${n1(py + 30 + i * ((ph - 44) / 16))}h${i % 4 ? 12 : 24}`;
  const foto = `<g transform="rotate(-1.600 ${px + pw / 2} ${py + ph / 2})"><path d="M${px + 6} ${py + 7}h${pw}v${ph}h${-pw}z" fill="#000" opacity=".25"/><path d="M${px} ${py}h${pw}v${ph}h${-pw}z" fill="#f6f3e8"/>${ci}<g clip-path="url(#au)"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${mix(p.c, '#15181c', 0.84)}"/><ellipse cx="${px + pw / 2}" cy="${py + ph * 0.45}" rx="${pw * 0.5}" ry="${ph * 0.5}" fill="#ffffff" opacity=".12"/>`,
    tall = c.img.w && c.img.h ? c.img.h / c.img.w : 2.2,
    ah = Math.min(ph - 30, (pw - 20) * tall),
    im = retrato(
      c.img,
      px + pw / 2,
      py + ph - ah - 8,
      ah,
      c.vis.rec || '#e8f0ff',
      6,
      false,
      W,
      H,
      c.vis.sem || !c.vis.rec,
      p.c,
    );
  a +=
    fx(
      boneco(610, y0 + 62, Math.min(330, fh - 90), p.t) +
        txt('marcar', 610, y0 + Math.min(330, fh - 90) + 84, SE, 17, p.t, { a: 'middle', o: 0.7 }),
    ) +
    `<path d="M${610 - 14} ${y0 + 118}l28 28m0 -28l-28 28" stroke="${p.c}" stroke-width="5" stroke-linecap="round"/>`;
  const sel = nomeEl(c).toUpperCase(),
    sw = mede(sel, SE, 38, 400, 0.08);
  a += fx(
    `<g transform="rotate(-7 1370 118)" opacity=".85"><path d="M${n1(1370 - sw / 2 - 22)} 78h${n1(sw + 44)}v66h${n1(-sw - 44)}z" fill="none" stroke="${p.c}" stroke-width="5"/><path d="M${n1(1370 - sw / 2 - 14)} 86h${n1(sw + 28)}v50h${n1(-sw - 28)}z" fill="none" stroke="${p.c}" stroke-width="1.600"/>${txt(sel, 1370, 125, SE, 38, p.c, { a: 'middle', ls: 0.08 })}</g>`,
  );
  a += `<path d="M738 60V1132" stroke="${p.mo}" stroke-width="1.800"/>`;
  const h = corre(blocos(c), [{ x: 766, y: 176, w: 772, b: 1124 }], p, cab8(p), {
    fs: 25,
    pip: 'q',
    gap: 20,
    mx: 1.3,
  });
  a += h.a;
  t += h.t;
  a += fx(txt('Observações', 766, 152, SE, 27, p.t));
  return {
    w: W,
    h: H,
    c: [
      chao8(p, c.vis.semM),
      foto +
        im +
        `</g><path d="${rg}" stroke="#fff" stroke-opacity=".7" stroke-width="2"/><path d="M${px + pw * 0.42} ${py - 12}h84v30h-84z" fill="#d8cfa4" opacity=".75"/></g>`,
      a,
    ],
    toque: Z('img', px, py, pw, ph) + t,
  };
}
/* ================= câmera ================= */
const VT = 'VT323';
const cor9 = (f: F) => {
  const p = cor13(f);
  return {
    ...p,
    c:
      f.vis.cor ||
      mix(
        corE((f as C).ele),
        '#5cff9a',
        (f as C).ele === 'Medo' || (f as C).ele === 'Morte' ? 0.75 : 0.15,
      ),
    k: f.vis.fun || (f.vis.claro ? '#cfd8d2' : '#030805'),
  };
};
function folha9(c: C): Folha {
  const W = 1600,
    H = 1193,
    p0 = cor9(c),
    p = { ...p0, d: c.vis.dad || p0.c, n: nas(c.vis.dad || p0.c), b: p0.c, mo: c.vis.mol || p0.t },
    nf = nfDe(c, 'vt');
  let a = '',
    t = '';
  const r = rnd(c.nome.length * 91 + 5),
    tall = c.img.w && c.img.h ? c.img.h / c.img.w : 2.2,
    al = Math.min(1150, 860 * tall),
    im = retrato(
      c.img,
      470,
      H - al - 10 + (tall < 1.3 ? -120 : 30),
      al,
      c.vis.rec || p.c,
      6,
      p.claro,
      W,
      H,
      c.vis.sem,
      p.c,
    );
  let ch = '',
    lx = '',
    ar = '';
  for (let i = 0; i < 1500; i++) ch += `M${n1(r() * W)} ${n1(r() * H)}h${n1(1 + r() * 5)}`;
  for (let y = 0; y < H; y += 4) lx += `M0 ${y}H${W}`;
  for (let i = 0; i < 26; i++) {
    const y = r() * H;
    ar += `M${n1(r() * 700)} ${n1(y)}h${n1(60 + r() * 420)}v${n1(1 + r() * 4)}h${n1(-60)}z`;
  }
  const q = (x: number, y: number, dx: number, dy: number) =>
    `M${x} ${y + dy * 84}V${y}H${x + dx * 84}`;
  a += c.vis.semM
    ? ''
    : `<path d="${q(44, 44, 1, 1)}${q(W - 44, 44, -1, 1)}${q(44, H - 44, 1, -1)}${q(W - 44, H - 44, -1, -1)}" fill="none" stroke="${p.mo}" stroke-width="5"/><path d="M452 596h36M470 578v36" stroke="${p.mo}" stroke-width="3" opacity=".8"/>`;
  a += fx(
    `<circle cx="92" cy="92" r="15" fill="#ff2a2a"/>` +
      txt('REC', 118, 108, VT, 50, p.t) +
      txt(
        `0${1 + (c.nome.length % 8)}:${String((c.pvM * 7) % 60).padStart(2, '0')}:${String((c.nome.length * 13) % 60).padStart(2, '0')}`,
        208,
        108,
        VT,
        50,
        p.t,
      ),
  );
  /* a bateria é o PV */ const bx = 74,
    by = 1064,
    bw = 330;
  a += `<path d="M${bx} ${by}h${bw}v54h${-bw}zM${bx + bw} ${by + 15}h12v24h-12" fill="none" stroke="${p.t}" stroke-width="4"/>`;
  const N = 14;
  for (let i = 0; i < N; i++)
    if (i < Math.ceil((c.pv / Math.max(1, c.pvM)) * N))
      a += `<path d="M${n1(bx + 8 + i * ((bw - 14) / N))} ${by + 8}h${n1((bw - 14) / N - 4)}v38h${n1(-(bw - 14) / N + 4)}z" fill="${c.pv * 4 <= c.pvM ? '#ff3a3a' : p.c}"/>`;
  a += txt(`${PVn(c)} ${deM(c.pv, c.pvM)}`, bx + bw + 28, by + 44, VT, 58, p.t);
  t += Z('pv', bx, by - 8, bw + 220, 70);
  const ex = [c.pdM ? `${PDn(c)} ${deM(c.pd, c.pdM)}` : '', c.rd ? `RD ${c.rd}` : '']
    .filter(Boolean)
    .join('  ');
  if (ex) {
    a += txt(ex, bx, by - 20, VT, 42, p.t);
    t += Z(c.pdM ? 'pd' : 'pv', bx, by - 54, 300, 44);
  }
  const X = 836,
    WW = 704;
  const NM = nf[0] === VT ? (c.nome || 'Sem nome').toUpperCase() : c.nome || 'Sem nome',
    n = nomeEm(NM, X, 140, 112, WW, nf, p.t);
  a += txt(NM, X - 5, 140, nf[0], n.f, p.c, { w: nf[1], sx: nf[2], ls: 0.01, o: 0.7 }) + n.s;
  t += Z('nome', X, 54, n.w, 96);
  const id = [c.cat, nomeEl(c)].filter(Boolean).join(' / ');
  a += txt(id, X, 182, VT, cabe(id, VT, 38, WW - 10), p.b);
  t += Z('id', X, 150, WW, 40);
  const g = trio(c, X, 230, WW, p, { s: 50, fs: 37 });
  a += g.a;
  t += g.t;
  const pr = rico(treinadas(c) || ' ', X, 292, tr(p, 24, WW));
  a += pr.svg;
  t += Z('pericias', X, 266, WW, pr.h + 8);
  const y0 = 292 + pr.h;
  a += `<path d="M${X} ${y0 - 10}h${WW}" stroke="${p.c}" stroke-width="2.500" stroke-dasharray="14 7"/>`;
  const cab = (z: string, x: number, y: number, k: number, w: number) => {
      const f = cabe(`[ ${z} ]`, VT, 36 * k, w);
      return {
        h: 36 * k,
        w: mede(`[ ${z} ]`, VT, f),
        s: txt(`[ ${z} ]`, x, y + 25 * k, VT, f, p.b),
      };
    },
    h = corre(blocos(c), [{ x: X, y: y0 + 10, w: WW, b: 1124 }], p, cab, {
      fs: 24,
      pip: 'q',
      gap: 15,
      mx: 1.4,
    });
  a += h.a;
  t += h.t;
  return {
    w: W,
    h: H,
    c: [
      chao13(p, W, H, 8) + `<path d="${ch}" stroke="${p.c}" stroke-opacity=".3" stroke-width="2"/>`,
      croma(im, p.c, '#ff3a6a', 11, W, H),
      `<defs><linearGradient id="cv"><stop stop-color="${p.k}" stop-opacity="0"/><stop offset=".3" stop-color="${p.k}" stop-opacity=".86"/><stop offset="1" stop-color="${p.k}" stop-opacity=".9"/></linearGradient><linearGradient id="cb" x2="0" y2="1"><stop stop-color="${p.k}" stop-opacity="0"/><stop offset="1" stop-color="${p.k}" stop-opacity=".9"/></linearGradient></defs><rect x="0" y="960" width="1600" height="233" fill="url(#cb)"/><rect x="700" width="900" height="${H}" fill="url(#cv)"/><path d="${ar}" fill="${p.c}" opacity=".2"/><path d="${lx}" stroke="${p.k}" stroke-opacity=".34" stroke-width="1.800"/>`,
      a,
    ],
    toque: Z('img', 100, 130, 680, 900) + t,
  };
}
/* ================= bestiário ================= */
const FE = 'IM Fell English',
  FS = 'IM Fell English SC',
  BW = 1240,
  BH = 1700;
const cor10 = (f: F): Pp => {
  const v = f.vis,
    c0 = corF(f),
    k = v.fun || (v.claro ? '#f6ecd2' : '#dcc698'),
    cl = lum(k) > 0.42,
    c = cl && lum(c0) > 0.45 ? mix(c0, '#1a0c02', 0.5) : c0,
    t = v.let || (cl ? '#2a1a0d' : '#eadfc4'),
    d = v.dad || c;
  return {
    c,
    k,
    t,
    d,
    n: nas(d),
    b: mix(c, t, 0.15),
    ti: FS,
    tw: 400,
    tx: FE,
    bw: 400,
    mo: v.mol || t,
    tinta: t,
  };
};
const chao10 = (p: Pp, sem: boolean) =>
  guarda(`10|${p.k}|${p.c}|${p.t}|${p.mo}|${sem}`, () => {
    const W = BW,
      H = BH,
      r = rnd(271);
    let g = '',
      m = '',
      f = '',
      bo = '';
    for (let i = 0; i < 40; i++) {
      const e = r() > 0.4,
        x = e ? (r() > 0.5 ? r() * 130 : W - r() * 130) : r() * W,
        y = e ? r() * H : r() > 0.5 ? r() * 130 : H - r() * 130;
      m += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(60 + r() * 170)}" ry="${n1(50 + r() * 170)}" fill="url(#mz)" opacity="${(0.14 + r() * 0.24).toFixed(3)}"/>`;
    }
    for (let i = 0; i < 900; i++) {
      const x = r() * W,
        y = r() * H,
        a = r() * 6.28,
        l = 3 + r() * 16;
      g += `M${n1(x)} ${n1(y)}q${n1(Math.cos(a) * l * 0.5 + 2)} ${n1(Math.sin(a) * l * 0.5)} ${n1(Math.cos(a) * l)} ${n1(Math.sin(a) * l)}`;
    }
    for (let i = 0; i < 90; i++) {
      const z = r() * r() * 5 + 0.8;
      f += `M${n1(r() * W)} ${n1(r() * H)}a${n1(z)} ${n1(z)} 0 1 0 .1 0z`;
    }
    /* ramo que sobe pela margem */ const vinha = (x: number, s: number) => {
      const q = rnd(s);
      let d = '',
        fo = '',
        ba = '';
      let y = H - 70,
        k = 1;
      d = `M${x} ${y}`;
      while (y > 110) {
        const h = 74;
        d += `q${26 * k} ${-h / 2} 0 ${-h}`;
        const mx = x + 13 * k,
          my = y - h / 2,
          e = 17 + q() * 6;
        fo += `M${n1(mx)} ${n1(my)}c${n1(e * k)} ${n1(-e * 1.1)} ${n1(e * 1.7 * k)} ${n1(-e * 0.4)} ${n1(e * 1.8 * k)} ${n1(e * 0.3)}c${n1(-e * 0.8 * k)} ${n1(e * 0.5)} ${n1(-e * 1.4 * k)} ${n1(e * 0.3)} ${n1(-e * 1.8 * k)} ${n1(-e * 0.3)}z`;
        if (q() > 0.45) ba += `M${n1(x - 9 * k)} ${n1(my + 6)}a5.500 5.500 0 1 0 .1 0z`;
        y -= h;
        k = -k;
      }
      return `<path d="${d}" fill="none" stroke="${p.mo}" stroke-width="3.500"/><path d="${fo}" fill="${mix(p.c, '#3c5a2a', 0.72)}" stroke="${p.mo}" stroke-width="1.600"/><path d="${ba}" fill="${p.c}" stroke="${p.mo}" stroke-width="1.400"/>`;
    };
    bo = sem
      ? ''
      : `<path d="M92 62H${W - 40}V${H - 62}H92zM100 70H${W - 48}V${H - 70}H100z" fill="none" stroke="${p.mo}" stroke-width="2"/>${vinha(50, 91)}`;
    return `<defs><radialGradient id="mz"><stop stop-color="#5a3208"/><stop offset="1" stop-color="#5a3208" stop-opacity="0"/></radialGradient><radialGradient id="pg" cx=".5" cy=".45" r=".75"><stop offset=".5" stop-color="${p.k}" stop-opacity="0"/><stop offset="1" stop-color="${mix(p.k, '#4a2806', 0.62)}" stop-opacity=".75"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/>${m}<rect width="${W}" height="${H}" fill="url(#pg)"/><path d="${g}" fill="none" stroke="#5a3208" stroke-opacity=".17" stroke-width="1.200"/><path d="${f}" fill="#4a2806" opacity=".35"/>${MF}${bo}`;
  });
const cab10 = (p: Pp) => (n: string, x: number, y: number, q: number, w: number) => {
  const f = cabe(n, FS, 33 * q, w);
  return { h: 36 * q, w: mede(n, FS, f), s: txt(n, x, y + 26 * q, FS, f, p.b) };
};
/** Paisagem riscada a bico de pena atrás da criatura. */
const pena = (x: number, y: number, w: number, h: number, c: string, s: number) => {
  const r = rnd(s * 7 + 2);
  let d = '';
  for (let i = 0; i < 5; i++) {
    const by = y + h * (0.42 + i * 0.12);
    let px = x,
      q = by;
    d += `M${n1(px)} ${n1(q)}`;
    while (px < x + w) {
      px += 18 + r() * 40;
      q = by + (r() - 0.5) * h * 0.12;
      d += `L${n1(px)} ${n1(q)}`;
    }
  }
  for (let i = 0; i < 260; i++) {
    const a = x + r() * w,
      b = y + h * (0.5 + r() * 0.5),
      l = 8 + r() * 26;
    d += `M${n1(a)} ${n1(b)}l${n1(-l * 0.5)} ${n1(l * 0.7)}`;
  }
  for (let i = 0; i < 9; i++) {
    const a = x + r() * w,
      b = y + h * (0.46 + r() * 0.16),
      z = 30 + r() * 60;
    d += `M${n1(a)} ${n1(b)}v${n1(-z)}`;
    for (let j = 0; j < 6; j++) {
      const yy = b - z * (0.35 + j * 0.11),
        l = (r() - 0.5) * z * 0.7;
      d += `M${n1(a)} ${n1(yy)}l${n1(l)} ${n1(-Math.abs(l) * 0.7)}`;
    }
  }
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.500" stroke-opacity=".42"/>`;
};
function folha10(c: C): Folha {
  const W = BW,
    H = BH,
    p = cor10(c),
    nf = nfDe(c, 'fell');
  let a = '',
    t = '';
  const X = 138,
    WW = 1016;
  const N = c.nome || 'Sem nome',
    n = nomeEm(N, X + WW / 2, 172, 104, WW - 40, nf, p.t, 'middle');
  a += n.s;
  t += Z('nome', n.x, 90, n.w, 100);
  const id = [c.cat, nomeEl(c)].filter(Boolean).join(', de ');
  a += txt(id, X + WW / 2, 214, FE, cabe(id, FE, 31, WW - 20), p.b, { a: 'middle' });
  t += Z('id', X + WW / 2 - 200, 186, 400, 40);
  a += `<path d="M${X + 60} 236H${X + WW / 2 - 40}M${X + WW / 2 + 40} 236H${X + WW - 60}" stroke="${p.t}" stroke-width="2"/><path d="${astro(X + WW / 2, 236, 15, 8, 0.4)}" fill="${p.c}"/>`;
  const IY = 262,
    IH = 636,
    tall = c.img.w && c.img.h ? c.img.h / c.img.w : 2.2,
    ah = Math.min(IH + 10, 820 * tall),
    g = `<defs><radialGradient id="pi" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="pm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><ellipse cx="${X + WW / 2}" cy="${IY + IH * 0.52}" rx="${WW * 0.54}" ry="${IH * 0.6}" fill="url(#pi)"/></mask><linearGradient id="pf" x2="0" y2="1"><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="pn" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect y="0" width="${W}" height="${IY + IH + 6}" fill="url(#pf)"/></mask><filter id="pq" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB"><feColorMatrix values=".62 .34 .1 0 .04 .3 .6 .1 0 .015 .22 .34 .3 0 0 0 0 0 1 0"/></filter></defs><g mask="url(#pm)">${pena(X, IY, WW, IH, p.t, c.nome.length)}</g>`;
  const im = retrato(
    c.img,
    X + WW / 2,
    IY + IH - ah + 6,
    ah,
    c.vis.rec || p.t,
    6,
    !!c.img.u,
    W,
    H,
    c.vis.sem || !c.vis.rec,
    p.c,
  );
  a +=
    `<circle cx="${X + 92}" cy="${IY + 112}" r="70" fill="${p.k}" fill-opacity=".7" stroke="${p.t}" stroke-width="2.500"/><circle cx="${X + 92}" cy="${IY + 112}" r="61" fill="none" stroke="${p.c}" stroke-width="2"/>` +
    txt(String(c.pv), X + 92, IY + 128, FS, 62, p.t, { a: 'middle' }) +
    txt(c.pv === c.pvM ? PVn(c) : `${PVn(c)} de ${c.pvM}`, X + 92, IY + 158, FS, 24, p.c, {
      a: 'middle',
    });
  t += Z('pv', X + 22, IY + 42, 140, 140);
  const ex = [c.pdM ? `${PDn(c)} ${deM(c.pd, c.pdM)}` : '', c.rd ? `Redução ${c.rd}` : ''].filter(
    Boolean,
  );
  ex.forEach((z, i) => {
    a += txt(z, X + 92, IY + 214 + i * 32, FS, 27, p.t, { a: 'middle' });
    t += Z(i || !c.pdM ? 'pv' : 'pd', X + 12, IY + 190 + i * 32, 160, 32);
  });
  AT.forEach(([k], i) => {
    const y = IY + 74 + i * 84,
      x = X + WW - 40,
      m = nAt(c, k);
    a +=
      dado(atT(c, k), x, y, 58, p.d, p.n) +
      txt(m, x - 42, y + 10, FS, cabe(m, FS, 31, 130), p.t, { a: 'end' });
    t += Z(`at:${k}`, x - 180, y - 36, 220, 72);
  });
  const pr = rico(treinadas(c) || ' ', X + 20, IY + IH + 46, tr(p, 25, WW - 40));
  a +=
    `<path d="M${X} ${IY + IH + 14}h${WW}" stroke="${p.t}" stroke-width="2"/>` +
    pr.svg +
    `<path d="M${X} ${n1(IY + IH + 30 + pr.h)}h${WW}" stroke="${p.t}" stroke-width="2"/>`;
  t += Z('pericias', X, IY + IH + 16, WW, pr.h + 14);
  const y0 = IY + IH + 48 + pr.h;
  const bl = blocos(c),
    h = corre(
      bl,
      [
        { x: X, y: y0, w: 490, b: 1608 },
        { x: X + 526, y: y0, w: 490, b: 1608 },
      ],
      p,
      cab10(p),
      { fs: 27, pip: 'l', gap: 16, eq: true, mx: 1.35 },
    );
  a +=
    `<path d="M${X + 508} ${n1(y0 + 4)}V1608" stroke="${p.t}" stroke-opacity=".5" stroke-width="1.500"/>` +
    h.a;
  t += h.t;
  return {
    w: W,
    h: H,
    c: [
      chao10(p, c.vis.semM) + g,
      `<g mask="url(#pn)">${c.vis.tom ? im : `<g filter="url(#pq)">${im}</g>`}</g>`,
      a,
    ],
    toque: Z('img', X + 180, IY, 620, IH) + t,
  };
}
/* ================= ritual ================= */
const CI = 'Cinzel',
  TX = 'Alegreya Sans';
const cor11 = (f: F): Pp => {
  const v = f.vis,
    c = corF(f),
    k = v.fun || (v.claro ? '#ece6dc' : mix('#050406', c, 0.05)),
    t = v.let || (v.claro ? '#1a1210' : '#f3ece4'),
    d = v.dad || c;
  return {
    c,
    k,
    t,
    d,
    n: nas(d),
    b: v.claro ? mix(c, '#000000', 0.35) : mix(c, '#ffffff', 0.4),
    ti: CI,
    tw: 400,
    tx: TX,
    bw: 800,
    mo: v.mol || c,
    tinta: c,
  };
};
/** Círculo de giz, diferente para cada elemento e cada nome. Os sinais são inventados. */
function circulo(cx: number, cy: number, R: number, ele: string, s: number, c: string) {
  const r = rnd(s * 131 + 17),
    A = (q: number, w: number, o = 1) =>
      `<circle cx="${cx}" cy="${cy}" r="${n1(q)}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
  let fim = '',
    o = A(R, 5) + A(R * 0.965, 1.8, 0.8) + A(R * 0.83, 1.8, 0.8) + A(R * 0.8, 4),
    d = '',
    gl = '';
  const N = 26;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 360,
      h = R * 0.05;
    let g = '';
    const m = 2 + Math.floor(r() * 3);
    g += `M0 ${n1(-h)}V${n1(h)}`;
    for (let j = 0; j < m; j++) {
      const y = (r() * 2 - 1) * h,
        x = (r() > 0.5 ? 1 : -1) * h * (0.4 + r() * 0.5);
      g +=
        r() > 0.5
          ? `M0 ${n1(y)}L${n1(x)} ${n1(y + (r() - 0.5) * h)}`
          : `M0 ${n1(y)}q${n1(x)} ${n1(-h * 0.5)} ${n1(x)} ${n1(h * 0.35)}`;
    }
    gl += `<path transform="rotate(${n1(a)} ${cx} ${cy}) translate(${cx} ${n1(cy - R * 0.898)})" d="${g}"/>`;
  }
  fim = seloF(ele, cx, cy, R * 1.5, c, 1.7);
  return `${o}<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round">${gl}</g>${fim}`;
}
const chao11 = (p: Pp, ele: string, s: number, cy: number, R: number, sem: boolean) =>
  guarda(`11|${p.k}|${p.c}|${p.mo}|${p.t}|${ele}|${s}|${cy}|${R}|${sem}`, () => {
    const W = BW,
      H = BH,
      r = rnd(s * 3 + 77);
    let g = '',
      l = '',
      cera = '';
    for (let i = 0; i < 700; i++) {
      const a = r() * 6.283,
        q = R * (0.75 + r() * 0.4),
        z = 1 + r() * 4;
      g += `M${n1(W / 2 + Math.cos(a) * q)} ${n1(cy + Math.sin(a) * q)}h${n1(z)}`;
    }
    for (let i = 0; i < 40; i++) {
      let x = r() * W,
        y = r() * H;
      l += `M${n1(x)} ${n1(y)}`;
      for (let j = 0; j < 5; j++) {
        x += (r() - 0.5) * 90;
        y += (r() - 0.4) * 60;
        l += `L${n1(x)} ${n1(y)}`;
      }
    }
    for (let i = 0; i < 7; i++) {
      const a = -1.5708 + ((i + 0.5) / 7) * 6.2832,
        x = W / 2 + Math.cos(a) * R * 1.09,
        y = cy + Math.sin(a) * R * 1.09,
        h = 26 + r() * 30;
      if (x < 66 || x > W - 66 || (x < 320 && y < 400) || (x > W - 230 && y < 330)) continue;
      cera += `<circle cx="${n1(x)}" cy="${n1(y - h - 12)}" r="60" fill="url(#rl)"/><path d="M${n1(x - 11)} ${n1(y)}v${n1(-h)}q4 -4 7 1t8 -2 7 1v${n1(h)}q-11 6 -22 0z" fill="${mix(p.t, p.c, 0.2)}"/><path d="M${n1(x - 11)} ${n1(y - h * 0.4)}q-7 ${n1(h * 0.2)} -4 ${n1(h * 0.45)}h6z" fill="${mix(p.t, p.c, 0.3)}"/><path d="M${n1(x)} ${n1(y - h - 26)}q9 14 0 22q-9 -8 0 -22z" fill="#ffd28a"/>`;
    }
    const m = 34;
    return `<defs><radialGradient id="rg" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${cy}" r="${R * 1.5}"><stop stop-color="${mix(p.k, p.c, 0.5)}"/><stop offset=".55" stop-color="${mix(p.k, p.c, 0.2)}"/><stop offset="1" stop-color="${p.k}"/></radialGradient><radialGradient id="rl"><stop stop-color="#ffb85a" stop-opacity=".55"/><stop offset="1" stop-color="#ffb85a" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${p.k}"/><rect width="${W}" height="${H}" fill="url(#rg)"/><path d="${l}" fill="none" stroke="${mix(p.k, p.t, 0.25)}" stroke-opacity=".3" stroke-width="1.600"/>${MF}${circulo(W / 2, cy, R, ele, s, p.c)}<path d="${g}" stroke="${p.k}" stroke-width="2.500"/>${cera}${
      sem
        ? ''
        : `<path d="M${m} ${m}H${W - m}V${H - m}H${m}zM${m + 10} ${m + 10}H${W - m - 10}V${H - m - 10}H${m + 10}z" fill="none" stroke="${p.mo}" stroke-width="2"/>` +
          [
            [m, m],
            [W - m, m],
            [m, H - m],
            [W - m, H - m],
          ]
            .map(
              ([x, y]) =>
                `<path d="M${x} ${y - 24}l24 24l-24 24l-24 -24z" fill="${p.k}" stroke="${p.mo}" stroke-width="2"/><path d="M${x} ${y - 11}l11 11l-11 11l-11 -11z" fill="${p.mo}"/>`,
            )
            .join('')
    }`;
  });
const cab11 = (p: Pp) => (n: string, x: number, y: number, q: number, w: number) => {
  const N = n.toUpperCase(),
    f = cabe(N, CI, 27 * q, w - 24 * q);
  return {
    h: 37 * q,
    w: mede(N, CI, f) + 24 * q,
    s:
      `<path d="M${n1(x + 7 * q)} ${n1(y + 6 * q)}l${n1(8 * q)} ${n1(9 * q)}l${n1(-8 * q)} ${n1(9 * q)}l${n1(-8 * q)} ${n1(-9 * q)}z" fill="${p.c}"/>` +
      txt(N, x + 24 * q, y + 24 * q, CI, f, p.b, { st: 0.7 }),
  };
};
function folha11(c: C): Folha {
  const W = BW,
    H = BH,
    p = cor11(c),
    nf = nfDe(c, 'cin'),
    R = 376,
    CY = 470,
    s = c.nome.length + (c.nome.charCodeAt(0) || 3);
  let a = '',
    t = '';
  const tall = c.img.w && c.img.h ? c.img.h / c.img.w : 2.2,
    ah = Math.min(780, 720 * tall),
    im = retrato(
      c.img,
      W / 2,
      872 - ah,
      ah,
      c.vis.rec || (lum(p.k) > 0.5 ? p.c : '#0b0507'),
      6,
      c.vis.claro && !!c.img.u,
      W,
      H,
      c.vis.sem,
      p.c,
    );
  const N = nf[0] === CI ? (c.nome || 'Sem nome').toUpperCase() : c.nome || 'Sem nome',
    n = nomeEm(N, W / 2, 958, 82, 1040, nf, p.t, 'middle');
  a += n.s;
  t += Z('nome', n.x, 886, n.w, 84);
  const id = [c.cat, nomeEl(c)].filter(Boolean).join('  ·  ');
  a += txt(id, W / 2, 996, TX, cabe(id, TX, 27, 1000, 800), p.b, { a: 'middle', w: 800 });
  t += Z('id', W / 2 - 220, 970, 440, 34);
  AT.forEach(([k], i) => {
    const x = 104 + i * 0,
      y = 108 + i * 104;
    a +=
      `<circle cx="${x}" cy="${y}" r="42" fill="${p.k}" stroke="${p.c}" stroke-width="3"/>` +
      dado(atT(c, k), x, y, 48, p.d, p.n) +
      txt(nAt(c, k), x + 54, y + 9, CI, 24, p.t, { st: 0.5 });
    t += Z(`at:${k}`, x - 44, y - 46, 200, 92);
  });
  a +=
    `<circle cx="${W - 128}" cy="136" r="74" fill="${p.k}" stroke="${p.c}" stroke-width="4"/>` +
    txt(String(c.pv), W - 128, 154, CI, 60, p.t, { a: 'middle', st: 1 }) +
    txt(c.pv === c.pvM ? PVn(c) : `${PVn(c)} de ${c.pvM}`, W - 128, 184, TX, 21, p.b, {
      a: 'middle',
      w: 800,
    });
  t += Z('pv', W - 204, 60, 152, 152);
  [c.pdM ? `${PDn(c)} ${deM(c.pd, c.pdM)}` : '', c.rd ? `Redução ${c.rd}` : '']
    .filter(Boolean)
    .forEach((z, i) => {
      a += txt(z, W - 128, 244 + i * 32, TX, 26, p.t, { a: 'middle', w: 800 });
      t += Z(i || !c.pdM ? 'pv' : 'pd', W - 210, 218 + i * 32, 160, 32);
    });
  const pr = rico(treinadas(c) || ' ', 92, 1044, tr(p, 23, 1056));
  a += pr.svg + `<path d="M92 ${n1(1030 + pr.h)}H${W - 92}" stroke="${p.c}" stroke-width="2.500"/>`;
  t += Z('pericias', 88, 1018, 1064, pr.h + 8);
  const y0 = 1046 + pr.h,
    h = corre(
      blocos(c),
      [
        { x: 92, y: y0, w: 512, b: 1626 },
        { x: 640, y: y0, w: 512, b: 1626 },
      ],
      p,
      cab11(p),
      { fs: 24.5, pip: 'l', gap: 16, eq: true, mx: 1.4 },
    );
  a += h.a;
  t += h.t;
  return {
    w: W,
    h: H,
    c: [
      chao11(p, c.ele, s, CY, R, c.vis.semM),
      im,
      `<defs><linearGradient id="rb" x2="0" y2="1"><stop stop-color="${p.k}" stop-opacity="0"/><stop offset="1" stop-color="${p.k}"/></linearGradient></defs><rect y="760" width="${W}" height="126" fill="url(#rb)"/><rect y="885" width="${W}" height="${H - 885 - 46}" x="0" fill="${p.k}" opacity=".0"/>`,
      a,
    ],
    toque: Z('img', 260, 120, 720, 740) + t,
  };
}
export const FM: Record<number, (c: C) => Folha> = {
  8: folha8,
  9: folha9,
  10: folha10,
  11: folha11,
};
/** Costas das criaturas, com o papel da frente. */
export function versoM(s: S, l: number): Folha {
  const c = { ...s, t: 'a' } as S;
  if (l === 10 || l === 11) {
    const p = l === 10 ? cor10(c) : cor11(c),
      q = costasG(c, p, {
        x: l === 10 ? 138 : 92,
        y: 92,
        w: l === 10 ? 1016 : 1056,
        b: 1080,
        ix: l === 10 ? 138 : 92,
        iy: 1124,
        iw: l === 10 ? 1016 : 1056,
        ib: 1616,
        nf: nfDe(c, l === 10 ? 'fell' : 'cin'),
        cab: l === 10 ? cab10(p) : cab11(p),
        pip: 'l',
      });
    return {
      w: BW,
      h: BH,
      c: [
        l === 10
          ? chao10(p, c.vis.semM)
          : chao11(p, c.ocup, 9, 850, 520, c.vis.semM) +
            `<rect width="${BW}" height="${BH}" fill="${p.k}" opacity=".72"/>`,
        q.a,
      ],
      toque: q.t,
    };
  }
  const p = l === 8 ? cor8(c) : { ...cor13(c), mo: cor13(c).t },
    q = costasG(c, p, {
      x: 84,
      y: 92,
      w: 900,
      b: 1120,
      ix: 1040,
      iy: 100,
      iw: 488,
      ib: 1110,
      nf: nfDe(c, l === 8 ? 'spe' : 'vt'),
      cab:
        l === 8
          ? cab8(p as Pp)
          : (n, x, y, z, w) => {
              const f = cabe(`[ ${n} ]`, VT, 36 * z, w);
              return {
                h: 38 * z,
                w: mede(`[ ${n} ]`, VT, f),
                s: txt(`[ ${n} ]`, x, y + 26 * z, VT, f, p.b),
              };
            },
      pip: 'q',
    });
  return {
    w: 1600,
    h: 1193,
    c: [
      l === 8 ? chao8(p as Pp, c.vis.semM) : chao13(p as ReturnType<typeof cor13>, 1600, 1193, 8),
      q.a,
    ],
    toque: q.t,
  };
}
