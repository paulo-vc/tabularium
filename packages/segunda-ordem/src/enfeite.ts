/* O que a pessoa soma por cima do modelo: textura, moldura e degradê. */
import { corF, type F } from './tipos';
import { mix, type Folha } from './folhas';
import { lirio, raiz } from './higan';
import { rnd } from './traco';
function textura(k: string, W: number, H: number, c: string, claro: boolean) {
  const r = rnd(911),
    t = claro ? '#000000' : '#ffffff',
    q = W / 1600,
    N = (v: number) => v.toFixed(1);
  let d = '';
  if (k === 'grao') {
    for (let i = 0; i < 1500; i++) d += `M${N(r() * W)} ${N(r() * H)}h${N((r() * 2.2 + 0.5) * q)}`;
    return `<path d="${d}" stroke="${t}" stroke-opacity=".2" stroke-width="${N(1.4 * q)}"/>`;
  }
  if (k === 'risco') {
    for (let i = 0; i < 240; i++) {
      const x = r() * W,
        y = r() * H,
        l = (20 + r() * r() * 260) * q,
        a = r() * 0.5 - 0.9;
      d += `M${N(x)} ${N(y)}l${N(Math.cos(a) * l)} ${N(Math.sin(a) * l)}`;
    }
    return `<path d="${d}" stroke="${t}" stroke-opacity=".12" stroke-width="${N(1.3 * q)}"/>`;
  }
  if (k === 'chuva') {
    for (let i = 0; i < 260; i++) {
      const l = (40 + r() * 130) * q;
      d += `M${N(r() * W * 1.1)} ${N(r() * H)}l${N(-l * 0.16)} ${N(l)}`;
    }
    return `<path d="${d}" stroke="${t}" stroke-opacity=".15" stroke-width="${N(1.5 * q)}"/>`;
  }
  if (k === 'nevoa') {
    let e = '';
    for (let i = 0; i < 16; i++)
      e += `<ellipse cx="${N(r() * W)}" cy="${N(H * (0.3 + r() * 0.75))}" rx="${N((240 + r() * 420) * q)}" ry="${N((50 + r() * 110) * q)}" fill="url(#enn)" opacity="${(0.14 + r() * 0.3).toFixed(2)}"/>`;
    return `<defs><radialGradient id="enn"><stop stop-color="${mix(c, t, 0.62)}"/><stop offset="1" stop-color="${mix(c, t, 0.62)}" stop-opacity="0"/></radialGradient></defs>${e}`;
  }
  if (k === 'cinza') {
    for (let i = 0; i < 300; i++) {
      const s = (r() * r() * 7 + 1) * q;
      d += `M${N(r() * W)} ${N(r() * H)}l${N(s)} ${N(s * 0.4)}l${N(-s * 0.5)} ${N(s * 0.7)}z`;
    }
    return `<path d="${d}" fill="${mix(c, t, 0.4)}" opacity=".42"/>`;
  }
  if (k === 'linha') {
    for (let y = 0; y < H; y += 6 * q) d += `M0 ${N(y)}H${W}`;
    return `<path d="${d}" stroke="${claro ? '#000' : mix(c, '#ffffff', 0.3)}" stroke-opacity=".09" stroke-width="${N(2.4 * q)}"/>`;
  }
  if (k === 'grade') {
    for (let x = 0; x < W; x += 44 * q) d += `M${N(x)} 0V${H}`;
    for (let y = 0; y < H; y += 44 * q) d += `M0 ${N(y)}H${W}`;
    return `<path d="${d}" stroke="${c}" stroke-opacity=".16" stroke-width="${N(1.2 * q)}"/>`;
  }
  if (k === 'flor') {
    const p = { claro, k: claro ? '#ffffff' : '#0b0708' };
    return [
      [0.03, 0.95, 90, 3],
      [0.11, 1.0, 74, 8],
      [0.2, 1.02, 60, 5],
      [0.8, 1.02, 62, 9],
      [0.9, 0.99, 82, 12],
      [0.975, 0.95, 96, 4],
    ]
      .map(([x, y, s, n]) => lirio(x * W, y * H, s * q * 1.15, n, c, p, H * 1.05 - y * H))
      .join('');
  }
  return '';
}
function moldura(k: string, W: number, H: number, c: string) {
  const q = W / 1600,
    m = 34 * q,
    w = (v: number) => (v * q).toFixed(1),
    R = (d: number, e: number, x = '') =>
      `<rect x="${m + d * q}" y="${m + d * q}" width="${W - 2 * (m + d * q)}" height="${H - 2 * (m + d * q)}" fill="none" stroke="${c}" stroke-width="${w(e)}"${x}/>`;
  if (k === 'fina') return R(0, 2.4);
  if (k === 'dupla') return R(0, 5) + R(12, 1.8);
  if (k === 'pontos') return R(4, 5, ` stroke-dasharray="0 ${w(15)}" stroke-linecap="round"`);
  const a = m,
    b = W - m,
    d = H - m,
    L = 150 * q;
  if (k === 'canto')
    return `<path d="M${a} ${a + L}V${a}H${a + L}M${b - L} ${a}H${b}V${a + L}M${b} ${d - L}V${d}H${b - L}M${a + L} ${d}H${a}V${d - L}" fill="none" stroke="${c}" stroke-width="${w(6)}"/>`;
  const e = 46 * q;
  if (k === 'corte')
    return `<path d="M${a + e} ${a}H${b - e}L${b} ${a + e}V${d - e}L${b - e} ${d}H${a + e}L${a} ${d - e}V${a + e}z" fill="none" stroke="${c}" stroke-width="${w(4)}"/>`;
  if (k === 'raiz')
    return `<path d="${raiz(-6, -6, 0.42, 470 * q, 9 * q, 3)}${raiz(-6, 70 * q, 1.35, 560 * q, 8 * q, 7)}${raiz(W + 6, -6, 2.5, 430 * q, 9 * q, 31)}${raiz(W + 6, 50 * q, 1.75, 520 * q, 7 * q, 8)}${raiz(-6, H + 6, -0.5, 560 * q, 10 * q, 12)}${raiz(W + 6, H + 6, -2.6, 560 * q, 10 * q, 25)}" fill="${c}"/>`;
  return '';
}
export function enfeita(f: F, q: Folha): Folha {
  const v = f.vis;
  if (!v.tex && !v.brd && !v.fu2) return q;
  const c = corF(f),
    ex =
      (v.fu2
        ? `<defs><linearGradient id="enf" x2=".35" y2="1"><stop stop-color="${v.fu2}" stop-opacity="0"/><stop offset="1" stop-color="${v.fu2}" stop-opacity=".9"/></linearGradient></defs><rect width="${q.w}" height="${q.h}" fill="url(#enf)"/>`
        : '') +
      (v.tex ? textura(v.tex, q.w, q.h, c, v.claro) : '') +
      (v.brd ? moldura(v.brd, q.w, q.h, v.mol || c) : '');
  return { ...q, c: [q.c[0] + ex, ...q.c.slice(1)] };
}
