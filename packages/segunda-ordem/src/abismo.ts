/* Abismo: horror cósmico. Tentáculos em volta, um olho aberto no vazio atrás da pessoa e estrelas que não deviam estar ali. */
import { AT, type Ak } from './base';
import { atT, corF, nBar, nAt, perDe, type F, type S } from './tipos';
import { Z, arruma, esp, lum, mix, nfDe, retrato, type Folha, type Mk } from './folhas';
import { blocos, corre, costasG, nomeEm, type Tm } from './motor';
import { MF, cabe, dado, fx, mede, pip, rnd, txt } from './traco';
const W = 1600,
  H = 1008,
  MT = 'Metamorphous',
  GO = 'UnifrakturCook',
  n1 = (v: number) => v.toFixed(1);
interface Pa extends Tm {
  mo: string;
  es: string;
  claro: boolean;
}
const cor19 = (f: F): Pa => {
  const v = f.vis,
    l = v.claro,
    c = corF(f),
    k = v.fun || (l ? '#e6ebe6' : '#030607'),
    t = v.let || (l ? '#0f1a1a' : '#f4f8f5'),
    d = v.dad || (l ? mix(c, '#04201e', 0.5) : '#f4f8f5');
  return {
    c,
    k,
    t,
    d,
    n: lum(d) < 0.5 ? '#ffffff' : '#050808',
    b: l ? mix(c, '#04201e', 0.45) : mix(c, '#ffffff', 0.22),
    ti: MT,
    tw: 400,
    tx: 'Alegreya Sans',
    bw: 800,
    mo: v.mol || c,
    es: mix(c, k, 0.6),
    claro: l,
  };
};
const memo = new Map<string, string>(),
  guarda = (k: string, g: () => string) => {
    let v = memo.get(k);
    if (!v) {
      if (memo.size > 12) memo.clear();
      v = g();
      memo.set(k, v);
    }
    return v;
  };
/** Tentáculo: sai grosso, ondula, afina e enrola a ponta. Devolve o corpo e as ventosas. */
function tent(
  x: number,
  y: number,
  ang: number,
  L: number,
  w: number,
  cur: number,
  enr: number,
  s: number,
): [string, string] {
  const r = rnd(s * 71 + 13),
    n = 46,
    a: number[][] = [],
    b: number[][] = [];
  let g = ang,
    X = x,
    Y = y,
    v = '';
  const f = 1.6 + r() * 1.6,
    am = 0.03 + r() * 0.05,
    fa = r() * 6;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      z = w * Math.pow(1 - u, 0.85) + 0.7,
      nx = -Math.sin(g),
      ny = Math.cos(g);
    a.push([X + nx * z, Y + ny * z]);
    b.push([X - nx * z, Y - ny * z]);
    if (i % 2 && u < 0.86 && z > 2.2) {
      const q = z * 0.36,
        sx = cur > 0 ? 1 : -1;
      v += `M${n1(X + nx * z * 0.42 * sx - q)} ${n1(Y + ny * z * 0.42 * sx)}a${n1(q)} ${n1(q)} 0 1 0 ${n1(q * 2)} 0a${n1(q)} ${n1(q)} 0 1 0 ${n1(-q * 2)} 0z`;
    }
    g +=
      cur / n +
      Math.sin(u * 6.28 * f + fa) * am +
      (u > 0.55 ? ((enr * (u - 0.55) * 4.9) / n) * 2 : 0);
    const p = (L / n) * (1 - u * 0.35);
    X += Math.cos(g) * p;
    Y += Math.sin(g) * p;
  }
  return ['M' + [...a, ...b.reverse()].map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L') + 'z', v];
}
/** Um punhado de tentáculos num canto. sx e sy viram o canto. */
function canto(x: number, y: number, sx: number, sy: number, p: Pa, s: number) {
  let d = '',
    v = '';
  const l: [number, number, number, number, number, number, number][] = [
    [-18, 26, 0.04, 430, 17, 0.1, 4.6],
    [26, -18, 1.53, 400, 16, -0.1, -4.8],
    [-10, 70, 0.34, 250, 12, -0.5, -5.4],
    [74, -10, 1.2, 240, 11, 0.55, 5.6],
    [-8, -8, 0.78, 205, 14, 0.4, 5.8],
    [-14, 130, 0.9, 170, 9, 0.7, 5],
    [150, -14, 0.72, 160, 8, -0.7, -5],
  ];
  l.forEach(([a, b, g, L, w, c, e], i) => {
    const [q, z] = tent(a, b, g, L, w, c, e, s * 7 + i);
    d += q;
    v += z;
  });
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="${d}" fill="${mix(p.mo, p.k, p.claro ? 0.12 : 0.18)}"/><path d="${d}" fill="none" stroke="${mix(p.mo, p.claro ? '#000000' : '#ffffff', 0.3)}" stroke-width="1" opacity=".55"/><path d="${v}" fill="${p.k}" opacity=".62"/></g>`;
}
/** Olho no vazio, com anéis de órbita e risco de estrela. */
function olho(cx: number, cy: number, R: number, p: Pa) {
  const r = rnd(417),
    P = (a: number, q: number) => `${n1(cx + Math.cos(a) * q)} ${n1(cy + Math.sin(a) * q)}`;
  let ti = '',
    ra = '',
    ir = '';
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * 6.2832;
    ti += `M${P(a, R * (i % 15 ? 1.155 : 1.12))}L${P(a, R * 1.18)}`;
  }
  for (let i = 0; i < 64; i++) {
    const a = r() * 6.2832,
      o = R * (1.24 + r() * 0.1);
    ra += `M${P(a, o)}L${P(a, o + R * (0.06 + r() * 0.38))}`;
  }
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * 6.2832 + r() * 0.03;
    ir += `M${P(a, R * (0.3 + r() * 0.06))}L${P(a + (r() - 0.5) * 0.09, R * (0.62 + r() * 0.3))}`;
  }
  const luas = [0.4, 1.35, 2.2, 3.6, 4.4, 5.5]
    .map((a, i) => {
      const [x, y] = [cx + Math.cos(a) * R * 1.34, cy + Math.sin(a) * R * 1.34],
        q = 6 + (i % 3) * 4;
      return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${q}" fill="${p.k}" stroke="${p.mo}" stroke-width="1.600"/><path d="M${n1(x)} ${n1(y - q)}a${q} ${q} 0 0 1 0 ${q * 2}a${n1(q * 0.55)} ${q} 0 0 0 0 ${-q * 2}z" fill="${p.mo}"/>`;
    })
    .join('');
  return `<circle cx="${cx}" cy="${cy}" r="${R * 1.55}" fill="url(#abh)"/><g stroke="${p.mo}" fill="none"><circle cx="${cx}" cy="${cy}" r="${R * 1.34}" stroke-width="1" opacity=".5"/><circle cx="${cx}" cy="${cy}" r="${R * 1.2}" stroke-width="1.600" opacity=".7"/><circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="5" opacity=".75"/><path d="${ti}" stroke-width="1.200" opacity=".6"/><path d="${ra}" stroke-width="1.300" opacity=".4"/><path d="${ir}" stroke-width="1.700" opacity=".45"/></g><ellipse cx="${cx}" cy="${cy}" rx="${R * 0.13}" ry="${R * 0.62}" fill="${p.k}" stroke="${p.mo}" stroke-width="3"/>${luas}`;
}
/** Constelação que não existe: pontos ligados. */
const conste = (l: number[][], p: Pa) =>
  `<path d="${l.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')}" fill="none" stroke="${p.mo}" stroke-width="1" stroke-dasharray="3 5" opacity=".55"/>${l.map(([x, y], i) => `<path d="M${x} ${y - 5 - (i % 3) * 2}L${x + 1.6} ${y - 1.6}L${x + 5 + (i % 3) * 2} ${y}L${x + 1.6} ${y + 1.6}L${x} ${y + 5 + (i % 3) * 2}L${x - 1.6} ${y + 1.6}L${x - 5 - (i % 3) * 2} ${y}L${x - 1.6} ${y - 1.6}z" fill="${p.b}"/>`).join('')}`;
const fundo = (p: Pa, v: boolean, semM: boolean) =>
  guarda(`${v}${semM}${p.c}${p.k}${p.mo}${p.claro}`, () => {
    const r = rnd(83),
      cx = v ? 1290 : 800,
      cy = v ? 760 : 330,
      R = v ? 190 : 238;
    let es = '',
      eg = '';
    for (let i = 0; i < 420; i++) {
      const x = r() * W,
        y = r() * H,
        q = 0.5 + r() * r() * 1.5;
      es += `M${n1(x - q)} ${n1(y)}a${n1(q)} ${n1(q)} 0 1 0 ${n1(q * 2)} 0a${n1(q)} ${n1(q)} 0 1 0 ${n1(-q * 2)} 0z`;
    }
    for (let i = 0; i < 12; i++) {
      const x = 60 + r() * 1480,
        y = 40 + r() * 920,
        q = 5 + r() * 8;
      eg += `M${n1(x)} ${n1(y - q)}L${n1(x + 1.1)} ${n1(y - 1.1)}L${n1(x + q)} ${n1(y)}L${n1(x + 1.1)} ${n1(y + 1.1)}L${n1(x)} ${n1(y + q)}L${n1(x - 1.1)} ${n1(y + 1.1)}L${n1(x - q)} ${n1(y)}L${n1(x - 1.1)} ${n1(y - 1.1)}z`;
    }
    const nv = [
      [800, 420, 520, 0.42],
      [210, 900, 420, 0.3],
      [1430, 120, 420, 0.3],
      [1250, 980, 380, 0.2],
    ]
      .map(
        ([x, y, q, o]) =>
          `<ellipse cx="${x}" cy="${y}" rx="${q}" ry="${q * 0.72}" fill="url(#abn)" opacity="${p.claro ? o * 0.7 : o}"/>`,
      )
      .join('');
    const lado = (x: number, s: number) => {
        const q = rnd(s);
        let d = '';
        for (let i = 0; i < 9; i++) {
          const y = 330 + i * 40 + q() * 20;
          d += `M${x + (q() - 0.5) * 5} ${n1(y)}l${n1((q() - 0.5) * 3)} ${n1(18 + q() * 26)}`;
        }
        return `<path d="M${x} 330V676M${x + (x < 800 ? 11 : -11)} 372V640" stroke="${p.mo}" stroke-width="2.600" opacity=".75"/><path d="${d}" stroke="${p.mo}" stroke-width="5" opacity=".5"/>`;
      },
      topo = (y: number) =>
        `<path d="M460 ${y}H610M990 ${y}H1140M500 ${y + (y < 500 ? 11 : -11)}H574M1026 ${y + (y < 500 ? 11 : -11)}H1100" stroke="${p.mo}" stroke-width="2.600" opacity=".75"/>`;
    return `<defs><radialGradient id="abn"><stop stop-color="${mix(p.c, p.k, 0.25)}"/><stop offset=".55" stop-color="${p.c}" stop-opacity=".28"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></radialGradient><radialGradient id="abh"><stop offset=".25" stop-color="${p.k}" stop-opacity=".9"/><stop offset=".62" stop-color="${mix(p.c, p.k, 0.45)}" stop-opacity=".5"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></radialGradient><filter id="abj" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="3" seed="4" result="z"/><feDisplacementMap in="SourceGraphic" in2="z" scale="7" result="q"/><feTurbulence type="fractalNoise" baseFrequency=".05 .16" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 4.100" result="m"/><feComposite in="q" in2="m" operator="in"/></filter></defs><rect width="${W}" height="${H}" fill="${p.k}"/>${MF}${nv}<path d="${es}" fill="${p.claro ? p.c : '#dff5ee'}" opacity="${p.claro ? 0.4 : 0.5}"/><path d="${eg}" fill="${p.b}" opacity=".8"/>${olho(cx, cy, R, p)}${semM ? '' : `<g filter="url(#abj)">${canto(0, 0, 1, 1, p, 1)}${canto(W, 0, -1, 1, p, 2)}${canto(0, H, 1, -1, p, 3)}${canto(W, H, -1, -1, p, 4)}${lado(30, 7)}${lado(W - 30, 11)}${v ? '' : topo(26) + topo(H - 26)}</g>`}`;
  });
/** Escorridos embaixo das letras. */
const escorre = (x: number, y: number, w: number, s: number, c: string, h = 34) => {
  const r = rnd(s * 19 + 3);
  let d = '';
  for (let q = 6; q < w - 4; q += 7 + r() * 17) {
    const l = h * (0.2 + r() * r() * 0.9),
      e = 0.8 + r() * 1.7;
    d += `M${n1(x + q - e)} ${n1(y - 7)}L${n1(x + q - e * 0.5)} ${n1(y + l)}a${n1(e * 0.7)} ${n1(e * 0.9)} 0 0 0 ${n1(e * 1.2)} 0L${n1(x + q + e)} ${n1(y - 7)}z`;
  }
  return `<path d="${d}" fill="${c}" opacity=".8"/>`;
};
/** Risco que termina enrolado. */
const linha = (x: number, y: number, w: number, c: string, sx = 1) =>
  `<path d="M${x} ${y}h${sx * (w - 14)}q${sx * 15} -1 ${sx * 13} -11q${sx * -3} -8 ${sx * -10} -4q${sx * -5} 5 ${sx * 1} 7M${x} ${y}q${sx * -13} -2 ${sx * -11} -12q${sx * 3} -7 ${sx * 9} -3M${x + sx * w * 0.36} ${y}q${sx * 14} -11 ${sx * 32} -8q${sx * -12} 0 ${sx * -17} 8M${x + sx * w * 0.5} ${y}q${sx * 12} 10 ${sx * 30} 8q${sx * -11} -1 ${sx * -15} -8" fill="none" stroke="${c}" stroke-width="2.400" stroke-linecap="round"/>`;
const cab19 = (p: Pa) => (n: string, x: number, y: number, q: number, w: number) => {
  const f = cabe(n, MT, 25 * q, w - 34 * q),
    l = mede(n, MT, f) + 30 * q,
    h = 38 * q;
  return {
    h: h + 9 * q,
    w: l,
    s: `<path d="M${x} ${n1(y + h * 0.95)}q${n1(-2 * q)} ${n1(-20 * q)} ${n1(9 * q)} ${n1(-27 * q)}q${n1(9 * q)} ${n1(-3 * q)} ${n1(8 * q)} ${n1(5 * q)}q${n1(-3 * q)} ${n1(5 * q)} ${n1(-8 * q)} 0" fill="none" stroke="${p.mo}" stroke-width="${n1(2.6 * q)}" stroke-linecap="round"/>${txt(n, x + 25 * q, y + h * 0.6, MT, f, p.t, { st: 0.5 })}${linha(x, y + h, w * 0.94, p.mo)}`,
  };
};
export function folha19(s: S): Folha {
  const p = cor19(s),
    nf = nfDe(s, 'got');
  let a = '',
    t = '';
  const mk: Mk = [],
    oc = [s.voc, s.ocup].filter(Boolean).join(', ').toUpperCase(),
    la = s.pa ? 150 : 0,
    l2 = !!s.voc && !!s.ocup && cabe(oc, MT, 24, 452 - la) < 19,
    dy = l2 ? 54 : oc || s.pa ? 26 : 0,
    K = (k: string) => mk.push([k, a.length, t.length]);
  K('cab');
  const n = nomeEm(s.nome || 'Sem nome', 118, 172, 128, 452, nf, p.t);
  a += escorre(n.x, 172, n.w, s.nome.length + 5, p.t, Math.min(40, n.f * 0.34)) + n.s;
  t += Z('nome', 112, 70, n.w + 12, 116);
  {
    const pf = s.perf.toUpperCase(),
      f = cabe(pf, MT, 30, 320);
    a +=
      txt(pf, 118, 246, MT, f, p.t) +
      (l2
        ? [s.voc, s.ocup]
            .map((q, i) =>
              txt(
                q.toUpperCase(),
                118,
                295 + i * 28,
                MT,
                cabe(q.toUpperCase(), MT, 24, 452 - (i ? 0 : la)),
                p.b,
                { st: 0.4 },
              ),
            )
            .join('')
        : oc
          ? txt(oc, 118, 295, MT, cabe(oc, MT, 24, 452 - la), p.b, { st: 0.4 })
          : '') +
      (s.nv
        ? txt('NÍVEL', 540, 246, MT, 21, p.t, { a: 'end' }) +
          txt(String(s.nv), 549, 247, GO, 33, p.b, { w: 700 })
        : '') +
      linha(118, 263, 452, p.mo);
    t += Z('id', 112, 216, 462, 46 + dy);
  }
  K('bar');
  (['pv', 'pd'] as const).forEach((k, i) => {
    const M = k === 'pv' ? s.pvM : s.pdM,
      y = 312 + dy + i * 50;
    if (!M) return;
    const N = nBar(s, k),
      v = String(s[k]);
    a +=
      txt(N, 118, y + 9, MT, cabe(N, MT, 25, 52), p.b) +
      txt(v, 174, y + 12, GO, 40, p.t, { w: 700 });
    t += Z(k, 112, y - 25, 118, 50);
    const cs = M > 80 ? 0 : Math.max(8, Math.ceil(M / 2)),
      g = Math.min(21, 328 / Math.max(1, cs + 0.5));
    if (cs)
      for (let j = 0; j < M; j++) {
        const x = 242 + (j % cs) * g + (j >= cs ? g / 2 : 0),
          z = y - 8 + (j >= cs ? Math.max(11, g * 0.62) : 0);
        a += pip(s.vis.pip || 'l', x, z, g * 0.6, j < s[k], j < s[k] ? p.t : p.mo, 1.4);
        t += Z(`${k}:${j + 1}`, x - g / 2, j < cs ? y - 26 : y, g, 26);
      }
    else
      a += `<path d="M236 ${y - 9}h330v18h-330z" fill="none" stroke="${p.mo}" stroke-width="2"/><path d="M236 ${y - 9}h${n1((330 * s[k]) / M)}v18H236z" fill="${p.t}"/>`;
    if (s[k] !== M)
      a += txt(`de ${M}`, 574, y + 24, 'Alegreya Sans', 14, p.t, { a: 'end', o: 0.85 });
  });
  if (s.pa) a += txt(`Armadura ${s.pa}`, 570, 295, MT, 20, p.t, { a: 'end' });
  K('hab');
  {
    const h = corre(blocos(s), [{ x: 118, y: 410 + dy, w: 452, b: 936 }], p, cab19(p), {
      fs: 21,
      pip: s.vis.pip || 'l',
      mx: 1.12,
      gap: 17,
    });
    a += h.a;
    t += h.t || Z('hab', 112, 400 + dy, 462, 530 - dy);
  }
  K('atr');
  a += fx(
    `<g transform="rotate(-3 1112 168)">${escorre(1062, 178, 176, 9, p.b, 20)}${txt('Atributos', 1062, 178, GO, 46, p.b, { w: 700 })}</g>`,
  );
  (AT.map((q) => q[0]) as Ak[]).forEach((k, i) => {
    const y = 112 + i * 62,
      x = 1408 + [-26, 14, -10][i],
      N = nAt(s, k).toUpperCase();
    a +=
      txt(N, x, y + 11, MT, cabe(N, MT, 31, 168), p.t, { a: 'end', r: [2, 0, -2][i] }) +
      dado(atT(s, k), x + 45, y, 56, p.d, p.n);
    t += Z(`at:${k}`, x - 172, y - 30, 256, 60);
  });
  K('per');
  a += fx(txt('PERÍCIAS', 1062, 312, MT, 27, p.t) + linha(1240, 304, 236, p.mo));
  {
    const L = perDe(s),
      lh = Math.min(30.5, 600 / Math.max(1, L.length)) * esp(s),
      e = Math.min(1.12, lh / 26);
    L.forEach((q, i) => {
      const y = 350 + i * lh,
        on = q.d > 4,
        N = q.n.toUpperCase(),
        f = cabe(N, MT, 21 * e, 296),
        A = nAt(s, q.a).toUpperCase().slice(0, 3);
      a +=
        txt(N, 1340, y + 7 * e, MT, f, on ? p.t : mix(p.t, p.k, 0.2), {
          a: 'end',
          st: on ? 0.8 : 0,
        }) +
        dado(q.d, 1364, y, 27 * e, on ? p.d : mix(p.d, p.k, 0.24), p.n) +
        txt('+', 1390, y + 6 * e, MT, 19 * e, p.b, { a: 'middle' }) +
        dado(atT(s, q.a), 1415, y, 25 * e, mix(p.d, p.k, 0.24), p.n) +
        txt(A, 1435, y + 6.5 * e, MT, cabe(A, MT, 18 * e, 48), p.b);
      t += Z(`per:${q.k}`, 1040, y - lh / 2, 446, lh);
    });
  }
  const ar = arruma(s.vis, 19, mk, a, t),
    tl = s.img.u && s.img.w ? s.img.h / s.img.w : 2.4,
    al = Math.min(1010, 560 * tl),
    im = retrato(
      s.img,
      812,
      Math.max(30, H - al + 26),
      al,
      s.vis.rec || p.c,
      6,
      p.claro,
      W,
      H,
      s.vis.sem,
      p.c,
    );
  const pe = `<defs><filter id="abb" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="34"/></filter><radialGradient id="abo"><stop stop-color="${p.k}" stop-opacity=".95"/><stop offset=".5" stop-color="${p.k}" stop-opacity=".72"/><stop offset="1" stop-color="${p.k}" stop-opacity="0"/></radialGradient><linearGradient id="abe"><stop stop-color="${p.k}" stop-opacity=".86"/><stop offset=".72" stop-color="${p.k}" stop-opacity=".62"/><stop offset="1" stop-color="${p.k}" stop-opacity="0"/></linearGradient><linearGradient id="abd" x1="1" x2="0"><stop stop-color="${p.k}" stop-opacity=".86"/><stop offset=".72" stop-color="${p.k}" stop-opacity=".62"/><stop offset="1" stop-color="${p.k}" stop-opacity="0"/></linearGradient></defs>`;
  const tz = guarda(`tz${p.mo}${p.k}${p.claro}`, () => {
    const l = [
      [620, 1030, -1.35, 330, 17, 0.5, 5, 31],
      [700, 1040, -1.75, 230, 13, -0.5, -5, 32],
      [985, 1030, -1.75, 340, 18, -0.5, -5, 33],
      [910, 1040, -1.4, 220, 12, 0.6, 5, 34],
    ].map((q) => tent(...(q as [number, number, number, number, number, number, number, number])));
    return `<g opacity=".94"><path d="${l.map((q) => q[0]).join('')}" fill="${mix(p.mo, p.k, 0.5)}" stroke="${p.mo}" stroke-width="1.300"/><path d="${l.map((q) => q[1]).join('')}" fill="${p.k}" opacity=".55"/></g>`;
  });
  return {
    w: W,
    h: H,
    c: [
      fundo(p, false, s.vis.semM),
      pe +
        (s.vis.semM
          ? ''
          : fx(
              conste(
                [
                  [610, 90],
                  [646, 150],
                  [604, 214],
                  [662, 262],
                  [630, 330],
                ],
                p,
              ) +
                conste(
                  [
                    [960, 120],
                    [1004, 178],
                    [978, 250],
                    [1026, 300],
                  ],
                  p,
                ),
            )) +
        im +
        `<ellipse cx="808" cy="1010" rx="330" ry="150" fill="url(#abo)"/>` +
        (s.vis.semM ? '' : tz),
      `<g filter="url(#abb)"><rect x="96" y="80" width="500" height="850" fill="url(#abe)"/><rect x="1030" y="80" width="470" height="850" fill="url(#abd)"/></g>` +
        ar.a,
    ],
    toque: Z('img', 610, 40, 420, 900) + ar.t,
  };
}
export function verso19(s: S): Folha {
  const p = cor19(s),
    q = costasG(s, p, {
      x: 130,
      y: 96,
      w: 850,
      b: 920,
      ix: 1066,
      iy: 108,
      iw: 410,
      ib: 900,
      nf: nfDe(s, 'got'),
      cab: cab19(p),
      pip: s.vis.pip || 'l',
    });
  return {
    w: W,
    h: H,
    c: [
      fundo(p, true, s.vis.semM) +
        `<defs><filter id="abb" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="40"/></filter></defs><rect x="120" y="90" width="1360" height="830" fill="${p.k}" opacity=".62" filter="url(#abb)"/>`,
      q.a,
    ],
    toque: q.t,
  };
}
