import type { SheetValues } from '@tabula/domain';
import type { CSSProperties } from 'react';
import { numberOf, textOf } from './template-id';

/** Os temas da folha: um matiz e a força dele. O resto da paleta sai da conta. */
export const THEMES = [
  ['sangue', 'Sangue', 354, 67],
  ['brasa', 'Brasa', 18, 70],
  ['ouro', 'Ouro velho', 42, 62],
  ['pergaminho', 'Pergaminho', 32, 26],
  ['veneno', 'Veneno', 82, 48],
  ['mata', 'Mata', 143, 48],
  ['pantano', 'Pântano', 165, 24],
  ['abismo', 'Abismo', 184, 60],
  ['gelo', 'Gelo', 199, 52],
  ['noite', 'Noite', 211, 58],
  ['luar', 'Luar', 229, 30],
  ['feitico', 'Feitiço', 263, 50],
  ['fada', 'Corte das fadas', 300, 42],
  ['vinho', 'Vinho', 334, 52],
  ['ferro', 'Ferro', 215, 7],
  ['osso', 'Osso', 40, 9],
] as const;
export const OWN_THEME = 'sua';

/** O tom do livro, feito à mão. */
const BLOOD = {
  '--bg': '#0b0405',
  '--bg2': '#1d070a',
  '--pan': '#13080a',
  '--pan2': '#1c0c0f',
  '--ln': '#5e2028',
  '--ln2': '#8d2f39',
  '--ink': '#eee2de',
  '--dim': '#b89f9b',
  '--ac': '#e0525a',
  '--on': '#a3202b',
  '--onk': '#fff1ef',
};

const luminance = (hue: number, saturation: number, light: number) => {
  const a = (saturation / 100) * Math.min(light, 1 - light);
  const channel = (shift: number) => {
    const k = (shift + hue / 30) % 12;
    const value = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
};
/** A claridade em que a cor brilha o pedido: o texto fica legível em qualquer matiz. */
function lightFor(hue: number, saturation: number, wanted: number) {
  let [low, high] = [0, 1];
  for (let step = 0; step < 22; step += 1) {
    const middle = (low + high) / 2;
    if (luminance(hue, saturation, middle) < wanted) low = middle;
    else high = middle;
  }
  return ((low + high) / 2) * 100;
}
export function paletteOf(hue: number, strength: number) {
  const at = (saturation: number, light: number) =>
    `hsl(${hue} ${Math.round(saturation)}% ${light.toFixed(1)}%)`;
  const bright = (saturation: number, wanted: number) =>
    at(saturation, lightFor(hue, saturation, wanted));
  return {
    '--bg': at(strength * 0.55, 3),
    '--bg2': at(strength * 0.8, 8),
    '--pan': at(strength * 0.5, 5.6),
    '--pan2': at(strength * 0.5, 8.8),
    '--ln': bright(strength * 0.8, 0.034),
    '--ln2': bright(strength * 0.8, 0.085),
    '--ink': at(Math.min(strength * 0.4, 25), 90),
    '--dim': bright(strength * 0.28, 0.37),
    '--ac': bright(Math.min(90, strength * 1.25), 0.29),
    '--on': bright(strength, 0.072),
    '--onk': at(Math.min(strength, 60), 97),
  };
}

/** Atributos que a folha, o cartão e as janelas dela recebem para ter a mesma cara. */
export interface Look {
  'data-tema': string;
  style: CSSProperties;
}
export const themeId = (values: SheetValues) => {
  const id = textOf(values, 'tema');
  return id === OWN_THEME || THEMES.some(([one]) => one === id) ? id : 'sangue';
};
export function lookOf(values: SheetValues): Look {
  const id = themeId(values);
  const [, , hue, strength] = THEMES.find(([one]) => one === id) ?? [
    '',
    '',
    numberOf(values, 'tema_cor', 354),
    numberOf(values, 'tema_forca', 60),
  ];
  return {
    'data-tema': id,
    style: (id === 'sangue' ? BLOOD : paletteOf(hue, strength)) as CSSProperties,
  };
}
