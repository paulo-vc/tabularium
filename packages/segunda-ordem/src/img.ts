/* Imagem da pessoa: abrir, tirar o fundo e exportar a folha em PNG. */
import { FONTES, type Folha } from './folhas';
const abre = (u: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('Não consegui abrir essa imagem.'));
    i.src = u;
  });
const url = (c: HTMLCanvasElement, op: boolean) => {
  let u = c.toDataURL('image/webp', 0.86);
  if (!u.startsWith('data:image/webp'))
    u = op ? c.toDataURL('image/jpeg', 0.85) : c.toDataURL('image/png');
  return u;
};
export interface Pronta {
  u: string;
  op: boolean;
  w: number;
  h: number;
}
/** Reduz, corta a sobra transparente e diz se a imagem tem fundo. */
export async function preparaImg(f: Blob | string): Promise<Pronta> {
  const src = typeof f === 'string' ? f : URL.createObjectURL(f);
  try {
    const im = await abre(src),
      q = Math.min(1, 1000 / im.height, 1000 / im.width),
      W = Math.max(1, Math.round(im.width * q)),
      H = Math.max(1, Math.round(im.height * q)),
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data;
    let x0 = W,
      y0 = H,
      x1 = -1,
      y1 = -1,
      vaz = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (d[(y * W + x) * 4 + 3] > 24) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        } else vaz++;
      }
    const op = vaz < W * H * 0.03;
    if (op || x1 < 0) return { u: url(c, true), op: true, w: W, h: H };
    const w = x1 - x0 + 1,
      h = y1 - y0 + 1,
      k = document.createElement('canvas');
    k.width = w;
    k.height = h;
    k.getContext('2d')!.drawImage(c, x0, y0, w, h, 0, 0, w, h);
    return { u: url(k, false), op: false, w, h };
  } finally {
    if (typeof f !== 'string') URL.revokeObjectURL(src);
  }
}
/** Folha que a pessoa tem em imagem, para usar de fundo. */
export async function preparaFundo(f: Blob, mx = 0): Promise<string> {
  const src = URL.createObjectURL(f);
  try {
    const im = await abre(src),
      q = Math.min(1, (mx || 1800) / im.width, (mx || 2400) / im.height),
      c = document.createElement('canvas');
    c.width = Math.round(im.width * q);
    c.height = Math.round(im.height * q);
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
    return url(c, true);
  } finally {
    URL.revokeObjectURL(src);
  }
}
/** Apaga o fundo a partir das bordas. tol: 5 a 100. */
export async function tiraFundo(u: string, tol: number): Promise<Pronta> {
  const im = await abre(u),
    W = im.width,
    H = im.height,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, W, H),
    d = D.data,
    vis = new Uint8Array(W * H),
    fila = new Int32Array(W * H),
    cor = new Int32Array(W * H);
  let a = 0,
    b = 0;
  const poe = (p: number, s: number) => {
    if (!vis[p]) {
      vis[p] = 1;
      cor[p] = s;
      fila[b++] = p;
    }
  };
  for (let x = 0; x < W; x++) {
    poe(x, x);
  }
  for (let y = 0; y < H * 0.92; y++) {
    poe(y * W, y * W);
    poe(y * W + W - 1, y * W + W - 1);
  }
  const T = tol * tol * 3,
    V = T * 0.12 + 60,
    dif = (p: number, q: number) => {
      const i = p * 4,
        j = q * 4;
      return (d[i] - d[j]) ** 2 + (d[i + 1] - d[j + 1]) ** 2 + (d[i + 2] - d[j + 2]) ** 2;
    };
  while (a < b) {
    const p = fila[a++],
      x = p % W,
      s = cor[p];
    for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W])
      if (q >= 0 && q < W * H && !vis[q] && dif(q, s) < T && dif(q, p) < V) poe(q, s);
  }
  const m = document.createElement('canvas');
  m.width = W;
  m.height = H;
  const mg = m.getContext('2d')!,
    M = mg.createImageData(W, H);
  for (let i = 0; i < W * H; i++) M.data[i * 4 + 3] = vis[i] ? 0 : 255;
  mg.putImageData(M, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  g.filter = 'blur(0.8px)';
  g.drawImage(m, 0, 0);
  return preparaImg(c.toDataURL('image/png'));
}
let css = '';
function fontes(): string {
  if (css) return css;
  const nm = new Set(FONTES.map((f) => f[0]));
  css = [...document.styleSheets]
    .flatMap((s) => {
      try {
        return [...s.cssRules];
      } catch {
        return [];
      }
    })
    .filter(
      (r) =>
        r instanceof CSSFontFaceRule &&
        nm.has(r.style.getPropertyValue('font-family').replace(/["']/g, '')),
    )
    .map((r) => r.cssText.replace(/unicode-range:[^;}]+;?/, ''))
    .join('');
  return css;
}
export const svgDe = (f: Folha, comFonte = true) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${f.w} ${f.h}" width="${f.w}" height="${f.h}">${comFonte ? `<style>${fontes()}</style>` : ''}${f.c.join('')}</svg>`;
/** A folha igual à da tela, em imagem grande. Aceita mais de uma, uma embaixo da outra ou lado a lado. */
export async function pngDe(l: Folha[], larg = 2200, lado = false, jpg = false): Promise<Blob> {
  const hs = l.map((f) => Math.round((larg * f.h) / f.w)),
    c = document.createElement('canvas');
  c.width = lado ? larg * l.length : larg;
  c.height = lado ? Math.max(...hs) : hs.reduce((a, b) => a + b, 0);
  const g = c.getContext('2d')!;
  if (jpg) {
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
  }
  let x = 0,
    y = 0;
  for (let i = 0; i < l.length; i++) {
    const s = svgDe(l[i]).replace(
        /width="[\d.]+" height="[\d.]+">/,
        `width="${larg}" height="${hs[i]}">`,
      ),
      u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`,
      im = await abre(u);
    g.drawImage(im, x, y, larg, hs[i]);
    await new Promise((r) => setTimeout(r, 160));
    if (!jpg) g.clearRect(x, y, larg, hs[i]);
    g.drawImage(im, x, y, larg, hs[i]);
    if (lado) x += larg;
    else y += hs[i];
  }
  return new Promise((ok, no) =>
    c.toBlob(
      (b) => (b ? ok(b) : no(new Error('Não consegui gerar a imagem.'))),
      jpg ? 'image/jpeg' : 'image/png',
      0.92,
    ),
  );
}
