import type { SheetValues } from '@tabula/domain';
import type { CSSProperties } from 'react';
import { textOf } from './rules';

/** As cores e as letras da folha, como na ficha Eclipse. */
export interface Theme {
  id: string;
  name: string;
  bg: string;
  panel: string;
  panel2: string;
  field: string;
  rule: string;
  ink: string;
  dim: string;
  accent: string;
  onAccent: string;
  side: string;
  sideAccent: string;
  /** A barra de vida. */
  hp: string;
  font: FontId;
  /** O arredondado dos cantos, em pixels. */
  radius: number;
}
export const FONTS = [
  ['alegreya', 'Alegreya (livro)', "'Alegreya', serif"],
  ['cinzel', 'Cinzel (inscrição)', "'Cinzel', serif"],
  ['barlow', 'Barlow (condensada)', "'Barlow Condensed', sans-serif"],
  ['fell', 'IM Fell (manuscrito)', "'IM Fell English', serif"],
] as const;
export type FontId = (typeof FONTS)[number][0];
export const RADII = [
  [2, 'Reto'],
  [6, 'Suave'],
  [12, 'Arredondado'],
] as const;
export const CUSTOM = 'personalizado';
export const THEME_COLORS = [
  ['bg', 'Fundo'],
  ['panel', 'Painel'],
  ['panel2', 'Cabeçalho'],
  ['field', 'Campo'],
  ['rule', 'Filete'],
  ['ink', 'Texto'],
  ['dim', 'Texto secundário'],
  ['accent', 'Destaque'],
  ['onAccent', 'Texto do destaque'],
  ['side', 'Coluna da vida'],
  ['sideAccent', 'Destaque da coluna'],
  ['hp', 'Barra de vida'],
] as const satisfies readonly (readonly [keyof Theme, string])[];

const theme = (id: string, name: string, colors: string, font: FontId, radius: number): Theme => {
  const at = colors.split(' ');
  const color = (index: number) => at[index] ?? '#000000';
  return {
    id,
    name,
    bg: color(0),
    panel: color(1),
    panel2: color(2),
    field: color(3),
    rule: color(4),
    ink: color(5),
    dim: color(6),
    accent: color(7),
    onAccent: color(8),
    side: color(9),
    sideAccent: color(10),
    hp: '#4f9e68',
    font,
    radius,
  };
};
const GUILD = theme(
  'guilda',
  'Guilda',
  '#101613 #18201c #212b26 #121915 #38453d #ddd7c6 #9fa694 #d2ab5c #1a1408 #0e3326 #d2ab5c',
  'alegreya',
  6,
);
export const THEMES: readonly Theme[] = [
  GUILD,
  theme(
    'guilda-dia',
    'Guilda de dia',
    '#a89e87 #cfc6b0 #bfb59d #dad2be #9c9077 #1b1e18 #4b4e40 #144c37 #f8f4e6 #0f3a2b #dcb866',
    'alegreya',
    6,
  ),
  theme(
    'eclipse',
    'Eclipse',
    '#0e1218 #151c25 #1b232e #10161e #2a3441 #e7e3da #8b96a5 #e0a641 #17110a #2f2e29 #e0a641',
    'cinzel',
    2,
  ),
  theme(
    'lua',
    'Lua',
    '#0b1120 #121b30 #182342 #0d1526 #26365c #dde6f5 #8496b5 #a9c8f0 #0a1020 #263149 #a9c8f0',
    'cinzel',
    2,
  ),
  theme(
    'sol',
    'Sol',
    '#1a1206 #251905 #312008 #1d1405 #4a340c #f6ead4 #b39a6b #f5a524 #1a1206 #402b09 #f5a524',
    'cinzel',
    2,
  ),
  theme(
    'abismo',
    'Abismo',
    '#0a0612 #130c22 #1a1230 #0e0819 #2e2050 #e6dcf7 #8f7cb0 #b57bf0 #0a0612 #281a3d #b57bf0',
    'barlow',
    2,
  ),
  theme(
    'sangue',
    'Sangue',
    '#120809 #1b0e10 #241417 #150a0c #3d1f23 #f2dede #a67f83 #e04a4a #120809 #351618 #e04a4a',
    'cinzel',
    2,
  ),
  theme(
    'floresta',
    'Floresta',
    '#08120e #0f1d17 #142620 #0b1813 #24453a #e0ece5 #82a395 #5fc98d #06120c #193326 #5fc98d',
    'cinzel',
    2,
  ),
  theme(
    'gelo',
    'Gelo',
    '#a5a7aa #cccccc #b8bec4 #c6c8ca #909ba5 #0f1820 #384652 #145079 #f2f6fa #132837 #95a8a9',
    'cinzel',
    6,
  ),
  theme(
    'magma',
    'Magma',
    '#150b06 #1f1008 #29160c #190d07 #452213 #f7e3d5 #ad8471 #ff7a2f #150b06 #3c1e0d #ff7a2f',
    'cinzel',
    2,
  ),
  theme(
    'espirito',
    'Espírito',
    '#041413 #0a201d #0f2a26 #071916 #1d4741 #dcf2ee #7fa8a2 #4fd8c4 #041413 #133833 #4fd8c4',
    'cinzel',
    2,
  ),
  theme(
    'pergaminho',
    'Pergaminho',
    '#a39d92 #c6c1b6 #bbb3a3 #c9c5bb #918771 #1d1711 #4c4235 #652218 #fdf6e8 #321712 #ba937d',
    'cinzel',
    6,
  ),
  theme(
    'real',
    'Real',
    '#100a18 #1a1026 #221633 #140c1d #3a2450 #f0e2f5 #a389b5 #e5a3d0 #100a18 #34233c #e5a3d0',
    'cinzel',
    2,
  ),
  theme(
    'vazio',
    'Vazio',
    '#000000 #0a0a0a #141414 #050505 #2e2e2e #f2f2f2 #8a8a8a #ffffff #000000 #2a2a2a #ffffff',
    'barlow',
    2,
  ),
];
/** Os temas que a folha já teve: uma ficha guardada com eles abre no parecido. */
const OLD: Record<string, string> = {
  forja: 'magma',
  mare: 'lua',
  cripta: 'abismo',
  areia: 'sol',
  noite: 'vazio',
};

// ---------- Oficina de cores ----------

export const GROUNDS = [
  ['Neutro', 0, 0],
  ['Verde', 150, 18],
  ['Azul', 215, 26],
  ['Roxo', 268, 28],
  ['Vinho', 345, 26],
  ['Marrom', 28, 24],
  ['Petróleo', 185, 30],
] as const;
export const ACCENTS = [
  ['#d2ab5c', 'Ouro'],
  ['#f2c94c', 'Amarelo'],
  ['#ff8a3d', 'Laranja'],
  ['#e35d5d', 'Vermelho'],
  ['#ef7fb1', 'Rosa'],
  ['#b98cf2', 'Violeta'],
  ['#7f9cf5', 'Anil'],
  ['#6fc3f7', 'Celeste'],
  ['#4fd8c4', 'Turquesa'],
  ['#74cf8a', 'Jade'],
  ['#b7d36b', 'Oliva'],
  ['#e8e3d6', 'Prata'],
] as const;
export const SIDES = [
  ['Igual ao fundo', ''],
  ['Verde', '#0e3326'],
  ['Azul', '#14284a'],
  ['Roxo', '#2b1b48'],
  ['Vinho', '#431722'],
  ['Couro', '#3a2716'],
  ['Preto', '#0b0b0d'],
] as const;
export const LIFE_COLORS = [
  ['#4f9e68', 'Verde'],
  ['#c0453f', 'Vermelho'],
  ['#3f87b8', 'Azul'],
  ['#8a62c9', 'Roxo'],
  ['#c98a2f', 'Âmbar'],
  ['#c25a92', 'Rosa'],
] as const;

/** O que a oficina guarda para montar a paleta de novo. */
export interface Workshop {
  hue: number;
  sat: number;
  tone: number;
  accent: string;
  side: string;
}
const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const hexOf = (parts: readonly number[]) =>
  `#${parts.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`;
const hsl = (hue: number, sat: number, light: number) => {
  const l = Math.max(0, Math.min(100, light)) / 100;
  const a = (sat / 100) * Math.min(l, 1 - l);
  return hexOf(
    [0, 8, 4].map((shift) => {
      const k = (shift + hue / 30) % 12;
      return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    }),
  );
};
const luminance = (hex: string) =>
  channels(hex).reduce((sum, part, index) => {
    const v = part / 255;
    const linear = v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return sum + linear * ([0.2126, 0.7152, 0.0722][index] ?? 0);
  }, 0);
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Puxa a cor para o claro ou o escuro até ler bem sobre o fundo. */
const readable = (color: string, on: string) => {
  const target = channels(luminance(on) > 0.3 ? '#000000' : '#ffffff');
  let now = color;
  for (let step = 0; step < 12 && contrast(now, on) < 4.5; step += 1) {
    now = hexOf(channels(now).map((part, index) => part * 0.88 + (target[index] ?? 0) * 0.12));
  }
  return now;
};
export function paletteOf({ hue, sat, tone, accent, side }: Workshop): Partial<Theme> {
  const panel = hsl(hue, sat, tone + 3);
  const panel2 = hsl(hue, sat, tone + 7);
  const column = side || hsl(hue, Math.min(60, sat + 6), tone + 6);
  const bright = readable(accent, panel);
  return {
    bg: hsl(hue, sat, tone),
    panel,
    panel2,
    field: hsl(hue, sat, tone + 1),
    rule: hsl(hue, sat * 0.8, tone + 18),
    ink: hsl(hue, 18, 88),
    dim: readable(hsl(hue, 12, 64), panel2),
    accent: bright,
    onAccent: contrast('#14100a', bright) > 4.5 ? '#14100a' : '#ffffff',
    side: column,
    sideAccent: readable(accent, column),
  };
}

// ---------- O tema guardado na ficha ----------

const isHex = (text: unknown): text is string =>
  typeof text === 'string' && /^#[0-9a-f]{6}$/i.test(text);

/** O tema personalizado fica em `cor`: só o que é válido volta dele. */
export function customTheme(values: SheetValues, base = GUILD): Theme {
  const custom: Theme = { ...base, id: CUSTOM, name: 'Personalizado' };
  let saved: Partial<Record<keyof Theme, unknown>>;
  try {
    saved = (JSON.parse(textOf(values, 'cor')) ?? {}) as typeof saved;
  } catch {
    return custom;
  }
  for (const [color] of THEME_COLORS) {
    const value = saved[color];
    if (isHex(value)) custom[color] = value;
  }
  const font = FONTS.find(([id]) => id === saved.font);
  if (font) custom.font = font[0];
  custom.radius = RADII.find(([size]) => size === saved.radius)?.[0] ?? custom.radius;
  return custom;
}
export function themeOf(values: SheetValues): Theme {
  const id = textOf(values, 'tema');
  if (id === CUSTOM) return customTheme(values);
  const found = THEMES.find((one) => one.id === (OLD[id] ?? id)) ?? GUILD;
  const metal = textOf(values, 'cor');
  // Uma ficha de antes guarda aqui só a cor dos ornamentos.
  return isHex(metal) ? { ...found, accent: metal, sideAccent: metal } : found;
}

/** Atributos que a folha, o cartão e as janelas dela recebem para ter a mesma cara. */
export interface Look {
  'data-tema': string;
  'data-claro': boolean;
  style: CSSProperties;
}
export const isLight = (one: Theme) => luminance(one.panel) > 0.3;
export function styleOf(one: Theme): CSSProperties {
  return {
    '--bg': one.bg,
    '--panel': one.panel,
    '--panel2': one.panel2,
    '--field': one.field,
    '--rule': one.rule,
    '--ink': one.ink,
    '--ink-dim': one.dim,
    '--accent': one.accent,
    '--accent-ink': one.onAccent,
    '--side': one.side,
    '--side-accent': one.sideAccent,
    '--hp': one.hp,
    '--r': `${one.radius}px`,
    '--font-display': FONTS.find(([id]) => id === one.font)?.[2],
    colorScheme: isLight(one) ? 'light' : 'dark',
  } as CSSProperties;
}
export function lookOf(values: SheetValues): Look {
  const one = themeOf(values);
  return { 'data-tema': one.id, 'data-claro': isLight(one), style: styleOf(one) };
}

/** O que a oficina tinha escolhido, para os controles abrirem no lugar. */
export function workshopOf(values: SheetValues): Workshop {
  const start: Workshop = { hue: 150, sat: 18, tone: 7, accent: '#d2ab5c', side: '' };
  try {
    const saved = (JSON.parse(textOf(values, 'cor')) as { w?: Partial<Workshop> } | null)?.w;
    const number = (value: unknown, max: number, or: number) =>
      typeof value === 'number' ? Math.max(0, Math.min(max, value)) : or;
    return {
      hue: number(saved?.hue, 360, start.hue),
      sat: number(saved?.sat, 100, start.sat),
      tone: number(saved?.tone, 30, start.tone),
      accent: isHex(saved?.accent) ? saved.accent : start.accent,
      side: isHex(saved?.side) ? saved.side : start.side,
    };
  } catch {
    return start;
  }
}
/** O tema personalizado como ele fica guardado na ficha. */
export function saveTheme(one: Theme, w: Workshop): string {
  const { id: _id, name: _name, ...rest } = one;
  return JSON.stringify({ ...rest, w });
}
export const hasCustom = (values: SheetValues) => textOf(values, 'cor').startsWith('{');
