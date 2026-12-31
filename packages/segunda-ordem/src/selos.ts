/* Um selo para cada elemento, desenhado aqui. */
const P = (n: number, r: number, g = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i / n) * 360 + g - 90) * (Math.PI / 180);
      return [(Math.cos(a) * r).toFixed(1), (Math.sin(a) * r).toFixed(1)];
    }),
  pol = (l: string[][], z = true) => 'M' + l.map((q) => q.join(' ')).join('L') + (z ? 'z' : ''),
  cir = (r: number, x = 0, y = 0) =>
    `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
const raios = (n: number, a: number, b: number, g = 0) => {
  const u = P(n, a, g),
    v = P(n, b, g);
  return u.map((q, i) => `M${q.join(' ')}L${v[i].join(' ')}`).join('');
};
const S: Record<string, string> = {
  Sangue:
    cir(44) +
    pol(P(3, 36)) +
    'M0 -24C16 -4 18 6 18 12A18 18 0 0 1 -18 12C-18 6 -16 -4 0 -24zM-8 14Q0 22 8 14' +
    raios(3, 40, 47, 60),
  Morte:
    cir(44) +
    'M0 0C6 -4 12 2 8 9C2 18 -14 14 -15 0C-16 -18 8 -26 21 -12C36 4 24 32 0 32C-26 32 -38 6 -30 -16' +
    raios(12, 38, 44),
  Conhecimento:
    cir(44) +
    pol(P(4, 40)) +
    pol(P(4, 40, 45)) +
    'M-22 0Q0 -20 22 0Q0 20 -22 0z' +
    cir(6) +
    raios(8, 24, 29),
  Energia: cir(44) + pol(P(6, 38)) + 'M6 -28L-14 4H2L-6 28L16 -4H0z' + raios(6, 38, 47, 0),
  Medo:
    cir(44) +
    cir(30) +
    'M-30 0H-12M30 0H12M0 -30V-12M0 30V12' +
    cir(11) +
    cir(3) +
    raios(16, 33, 41),
  Coração:
    cir(44) +
    'M0 28C-34 6 -30 -22 -12 -22C-4 -22 0 -14 0 -10C0 -14 4 -22 12 -22C30 -22 34 6 0 28zM0 -10V-36M-8 -30L0 -38L8 -30' +
    raios(8, 40, 47, 22),
  Onda:
    cir(44) +
    'M-36 6C-28 -14 -14 -18 -6 -6C0 4 12 2 12 -8C12 -16 2 -18 0 -12M12 -8C22 -14 32 -6 35 4M-34 18Q-22 8 -11 18T11 18T34 18M-26 30Q-16 22 -6 30T14 30T27 28',
  Espiral:
    cir(44) +
    'M0 0C4 -4 10 0 8 6C4 14 -10 12 -12 0C-14 -16 6 -24 18 -14C34 0 24 26 0 28C-24 30 -38 8 -32 -12C-28 -26 -14 -36 2 -37' +
    raios(5, 40, 48, 20),
  Olho:
    cir(44) +
    'M-34 0Q0 -30 34 0Q0 30 -34 0z' +
    cir(12) +
    cir(4) +
    'M0 -20V-38M-15 -16L-24 -32M15 -16L24 -32M0 20V38',
  Estilhaço:
    cir(44) +
    'M0 0L-6 -38L10 -34zM0 0L26 -30L34 -14zM0 0L38 4L30 22zM0 0L14 36L-6 38zM0 0L-26 28L-36 12zM0 0L-37 -8L-24 -30z',
  Circuito:
    cir(44) +
    'M-14 -14H14V14H-14zM-7 -7H7V7H-7zM0 -14V-38M0 14V38M-14 0H-38M14 0H38M-14 -8H-24V-28M14 -8H24V-28M-14 8H-24V28M14 8H24V28' +
    cir(3, -24, -31) +
    cir(3, 24, -31) +
    cir(3, -24, 31) +
    cir(3, 24, 31),
  Falha:
    'M-34 -34H20V-18H34V8H22V34H-22V22H-34V-6H-24V-20H-34zM-20 -12H8M-8 -4H24M-26 4H2M-12 12H18M-18 20H6M-4 -26H14',
  Estrela: cir(44) + pol(Array.from({ length: 10 }, (_, k) => P(10, k % 2 ? 16 : 38)[k])) + cir(6),
  Lua:
    cir(44) +
    'M14 -30A32 32 0 1 0 30 14A26 26 0 0 1 14 -30zM20 -12l3 7l7 1l-5 5l1 7l-6 -4l-6 4l1 -7l-5 -5l7 -1z',
  Sol: cir(18) + raios(12, 24, 40) + raios(12, 26, 32, 15) + cir(9),
  Chama:
    cir(44) +
    'M0 34C-22 32 -26 10 -12 -6C-10 4 -4 4 -4 -4C-4 -18 4 -26 6 -36C10 -20 26 -8 22 14C20 26 12 34 0 34zM0 34C-10 30 -8 18 0 10C8 18 10 30 0 34z',
  Raiz:
    cir(44) +
    'M0 38V-10M0 8C-10 4 -16 -4 -18 -16M0 -2C10 -6 16 -14 18 -26M0 22C10 20 18 16 24 8M0 26C-12 24 -20 20 -27 12M0 -10C-4 -20 -4 -28 0 -37M-18 -16l-8 -2M-18 -16l2 -9M18 -26l8 0M18 -26l-3 -8',
  Ampulheta:
    cir(44) +
    'M-20 -32H20M-20 32H20M-16 -32C-16 -10 0 -8 0 0C0 8 -16 10 -16 32M16 -32C16 -10 0 -8 0 0C0 8 16 10 16 32M-9 -18H9M0 4V20M-10 30Q0 18 10 30',
  Serpente:
    cir(44) +
    'M8 -34C-14 -36 -18 -14 0 -8C20 -2 18 14 0 14C-16 14 -14 0 -4 2M8 -34C18 -34 22 -26 14 -22L4 -24M0 14C16 18 18 30 4 36M22 -28l6 -2M22 -28l5 3',
  Coroa:
    cir(44) +
    'M-30 18L-34 -16L-16 0L0 -28L16 0L34 -16L30 18zM-30 26H30' +
    cir(4, 0, 8) +
    cir(3, -17, 10) +
    cir(3, 17, 10),
  Chave:
    cir(44) +
    cir(12, 0, -18) +
    cir(5, 0, -18) +
    'M0 -6V36M0 34H12V26M0 24H9V18M-20 -18H-34M20 -18H34',
  Mão:
    cir(44) +
    'M-16 34V10L-26 -4C-28 -10 -21 -13 -17 -8L-12 0V-26C-12 -33 -4 -33 -4 -26V-6V-32C-4 -39 5 -39 5 -32V-6V-26C5 -33 13 -33 13 -26V-2V-16C13 -22 20 -22 20 -16V12L14 34z' +
    cir(5, 3, 13),
  Flor:
    cir(9) +
    P(6, 24)
      .map(([a, b]) => cir(14, Number(a), Number(b)))
      .join('') +
    cir(44),
  Cristal:
    cir(44) + 'M0 -38L20 -12L12 32H-12L-20 -12zM-20 -12H20M0 -38L-8 -12L-4 32M0 -38L8 -12L4 32',
  Porta:
    cir(44) +
    'M-18 34V-14A18 18 0 0 1 18 -14V34zM-10 34V-12A10 10 0 0 1 10 -12V34M-28 34H28' +
    cir(2, 5, 12),
  Osso:
    cir(44) +
    'M-20 -14C-30 -14 -32 -28 -20 -28C-18 -38 -4 -34 -8 -24L18 4C28 0 34 14 24 16C24 28 10 28 10 18L-16 -8',
  Vazio: cir(44) + cir(36) + 'M-26 26L26 -26' + cir(14),
};
import { acha } from './dados-elem';
/** Todos os símbolos daqui, para escolher. */
export const SIMBS = Object.keys(S);
export const selo = (e: string) => S[e] ?? S[acha(e)?.s ?? ''] ?? S.Estrela;
/** A imagem do elemento, quando a pessoa pôs uma. */
export const selImg = (e: string) => {
  const s = acha(e)?.s ?? '';
  return s.startsWith('data:') ? s : '';
};
/** O símbolo do elemento dentro de uma folha. */
export const seloF = (e: string, cx: number, cy: number, s: number, c: string, w = 3, o = 1) => {
  const u = selImg(e);
  return u
    ? `<image href="${u}" x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" opacity="${o}"/>`
    : `<path transform="translate(${cx} ${cy}) scale(${(s / 100).toFixed(3)})" d="${selo(e)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
};
