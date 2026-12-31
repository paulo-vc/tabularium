import type { SheetValues } from '@tabula/domain';
import type { CSSProperties } from 'react';
import { textOf } from './template-id';

const files = import.meta.glob<string>('./arte/*.webp', { eager: true, import: 'default' });
/** O endereço de um desenho da ficha, ou vazio se ele não existe. */
export const art = (name: string) => files[`./arte/${name}.webp`] ?? '';

/** Os temas: nome, destaque, sangue, papel e as letras do título. O fundo é o desenho do tema. */
export const THEMES = [
  ['redencao', 'Redenção Vermelha', '#b3201a', '#a5150f', '#ffffff', 'gasta'],
  ['cowboy', 'Poeira e Couro', '#8a4a1c', '#7a3a10', '#ffe3bd', 'cartaz'],
  ['povos', 'Povos da Terra', '#a3341a', '#8f2a14', '#ffe9c8', 'gasta'],
  ['coiote', 'Noite do Coiote', '#31557f', '#244a78', '#d3dcea', 'gasta'],
  ['cova', 'Cova Rasa', '#4d5f4c', '#3f5a3f', '#d7dccd', 'gasta'],
  ['sertao', 'Sol do Sertão', '#c2501a', '#b5401a', '#fff0cf', 'gasta'],
] as const;
export const OWN_THEME = 'proprio';
export const LETTERS = [
  ['gasta', 'Gasta', 'Bahiana'],
  ['cartaz', 'Cartaz', 'Smokum'],
  ['reta', 'Reta', 'League Gothic'],
] as const;

const isColor = (text: string) => /^#[0-9a-f]{6}$/i.test(text);
/** Quanto a cor brilha, de 0 a 255. */
const brightness = (color: string) =>
  [0.299, 0.587, 0.114].reduce(
    (sum, weight, at) => sum + weight * parseInt(color.slice(1 + at * 2, 3 + at * 2), 16),
    0,
  );

export interface ThemeChoice {
  id: string;
  accent: string;
  paper: string;
  /** De qual tema vem o fundo. */
  background: string;
  letters: string;
}
export function themeOf(values: SheetValues): ThemeChoice {
  const id = textOf(values, 'tema');
  const [first] = THEMES;
  const own = id === OWN_THEME;
  const [base, , accent, , paper, letters] = THEMES.find(([one]) => one === id) ?? first;
  if (!own) return { id: base, accent, paper, background: base, letters };
  const color = textOf(values, 'tema_cor');
  const paperColor = textOf(values, 'tema_papel');
  const background = textOf(values, 'tema_fundo');
  const chosen = textOf(values, 'tema_letra');
  return {
    id,
    accent: isColor(color) ? color : accent,
    paper: isColor(paperColor) ? paperColor : paper,
    background: THEMES.some(([one]) => one === background) ? background : base,
    letters: LETTERS.some(([one]) => one === chosen) ? chosen : letters,
  };
}

/** Atributos que a folha, o cartão e as janelas dela recebem para ter a mesma cara. */
export interface Look {
  'data-tema': string;
  'data-letra': string;
  style: CSSProperties;
}
export function lookOf(values: SheetValues): Look {
  const { id, accent, paper, background, letters } = themeOf(values);
  const blood = THEMES.find(([one]) => one === id)?.[3];
  return {
    'data-tema': background,
    'data-letra': letters,
    style: {
      '--ac': accent,
      '--gota': blood ?? `color-mix(in srgb, ${accent} 90%, #000)`,
      '--av': `color-mix(in srgb, ${accent} ${brightness(accent) > 90 ? 62 : 82}%, #000)`,
      '--avp': `color-mix(in srgb, ${accent} 60%, #ffcfae)`,
      // Destaque claro pede letra escura por cima.
      '--sobre': brightness(accent) > 150 ? '#17100b' : '#fbf0d8',
      '--tint': paper,
      '--tx': `'${LETTERS.find(([one]) => one === letters)?.[2] ?? 'Bahiana'}'`,
    } as CSSProperties,
  };
}
