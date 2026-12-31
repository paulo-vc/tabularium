/* O bloco de relações, igual em todas as folhas: retrato grande, grau e o que a pessoa sente. */
import { relN } from './base';
import { Z, mix } from './folhas';
import type { Rl } from './tipos';
import { cabe, fx, mede, pip, rico, txt, type Tr } from './traco';
const n1 = (v: number) => v.toFixed(1);
/** Retrato com moldura dupla. Quem é inimigo sai riscado. */
export const retrato2 = (q: Rl, x: number, y: number, s: number, c: string, k: string) => {
  const b = s * 0.05,
    i = s - b * 2,
    id = `rl${q.id}`,
    e = Math.max(1.2, s * 0.028);
  return (
    `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${mix(c, k, 0.62)}"/><stop offset="1" stop-color="${mix(c, k, 0.88)}"/></linearGradient><linearGradient id="${id}v" x2="0" y2="1"><stop offset=".55" stop-color="${k}" stop-opacity="0"/><stop offset="1" stop-color="${k}" stop-opacity=".6"/></linearGradient></defs><rect x="${n1(x)}" y="${n1(y)}" width="${n1(s)}" height="${n1(s)}" fill="${k}" stroke="${c}" stroke-width="${n1(e)}"/><rect x="${n1(x + b)}" y="${n1(y + b)}" width="${n1(i)}" height="${n1(i)}" fill="url(#${id})"/>` +
    (q.u
      ? `<image href="${q.u}" x="${n1(x + b)}" y="${n1(y + b)}" width="${n1(i)}" height="${n1(i)}" preserveAspectRatio="xMidYMid slice"${q.g < 0 ? ' opacity=".62"' : ''}/><rect x="${n1(x + b)}" y="${n1(y + b)}" width="${n1(i)}" height="${n1(i)}" fill="url(#${id}v)"/>`
      : txt((q.n || '?')[0].toUpperCase(), x + s / 2, y + s * 0.69, 'Gupter', s * 0.55, c, {
          a: 'middle',
          w: 700,
          o: 0.85,
        })) +
    (q.g < 0
      ? fx(
          `<path d="M${n1(x + s * 0.1)} ${n1(y + s * 0.2)}L${n1(x + s * 0.62)} ${n1(y + s * 0.5)}L${n1(x + s * 0.93)} ${n1(y + s * 0.82)}L${n1(x + s * 0.56)} ${n1(y + s * 0.57)}zM${n1(x + s * 0.9)} ${n1(y + s * 0.12)}L${n1(x + s * 0.5)} ${n1(y + s * 0.56)}L${n1(x + s * 0.09)} ${n1(y + s * 0.88)}L${n1(x + s * 0.44)} ${n1(y + s * 0.47)}z" fill="${c}" stroke="${k}" stroke-width="${n1(s * 0.015)}"/>`,
        )
      : '') +
    `<path d="M${n1(x + s * 0.24)} ${n1(y + s)}l${n1(s * 0.26)} ${n1(s * 0.07)}l${n1(s * 0.26)} ${n1(-s * 0.07)}z" fill="${c}"/>`
  );
};
/** Marca do grau: cheia se gosta, um X se não gosta. */
const grau = (k: string, x: number, y: number, s: number, j: number, g: number, c: string) =>
  g < 0
    ? j < -g
      ? `<path d="M${n1(x - s * 0.4)} ${n1(y - s * 0.4)}l${n1(s * 0.8)} ${n1(s * 0.8)}M${n1(x + s * 0.4)} ${n1(y - s * 0.4)}l${n1(-s * 0.8)} ${n1(s * 0.8)}" stroke="${c}" stroke-width="${n1(s * 0.2)}" fill="none"/>`
      : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(s * 0.1)}" fill="${c}" opacity=".6"/>`
    : pip(k, x, y, s, j < g, c, s * 0.1);
export interface Er {
  ti: string;
  tw: number;
  up?: boolean;
  c: string;
  t: string;
  k: string;
  pip: string;
  R: (fs: number, max: number) => Tr;
}
/** Colunas, altura da linha e altura total. u: tamanho da folha, 1 para as de 1600 a 2000. */
export const medeRel = (n: number, w: number, max: number, u = 1) => {
  const co = n > 2 && w > 700 * u ? 2 : 1,
    li = Math.ceil(Math.max(1, n) / co),
    rh = Math.min((co > 1 || n < 3 ? 100 : 84) * u, max / li);
  return { co, li, rh, h: li * rh };
};
export function relG(
  l0: Rl[],
  e: Er,
  x: number,
  y: number,
  w: number,
  max: number,
  u = 1,
): { a: string; t: string } {
  const { co, rh } = medeRel(l0.length, w, max, u),
    l = [...l0.filter((q) => !q.cq), ...l0.filter((q) => q.cq)],
    g = 26 * u,
    cw = (w - g * (co - 1)) / co,
    s = rh * 0.86;
  let a = '',
    t = '';
  l.forEach((q, i) => {
    const X = x + (i % co) * (cw + g),
      Y = y + Math.floor(i / co) * rh,
      tx = X + s + 13 * u,
      tl = cw - s - 13 * u,
      ps = Math.min(17 * u, rh * 0.21),
      N = e.up ? q.n.toUpperCase() : q.n,
      fn = cabe(N, e.ti, Math.min(27 * u, rh * 0.32), tl - ps * 4.6, e.tw),
      ny = Y + s * 0.27;
    a += retrato2(q, X, Y, s, e.c, e.k) + txt(N, tx, ny, e.ti, fn, e.t, { w: e.tw });
    const px = tx + mede(N, e.ti, fn, e.tw) + ps * 1.25;
    for (let j = 0; j < 3; j++)
      a += grau(e.pip, px + j * ps * 1.35, ny - fn * 0.33, ps, j, q.g, e.c);
    const k = `*${relN(q.g)}${q.cq ? ', conquistado' : ''}.* ${q.x}`,
      hh = Y + s - ny - 5 * u;
    let f = Math.min(21 * u, rh * 0.25);
    while (f > 6 * u && rico(k, 0, 0, e.R(f, tl)).n * e.R(f, tl).lh > hh) f -= 0.5 * u;
    a += rico(k, tx, ny + 5 * u + f * 0.98, e.R(f, tl)).svg;
    t += Z(`rel:${q.id}`, X - 3 * u, Y - 2 * u, cw + 6 * u, rh);
  });
  return { a, t };
}
