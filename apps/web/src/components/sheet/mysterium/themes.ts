import type { CSSProperties } from 'react';

export type MysteriumThemeGroup = 'Elemento' | 'Cenário' | 'Básico';
export type MysteriumBandStyle =
  'auto' | 'skew' | 'reta' | 'ornada' | 'pincel' | 'etiqueta' | 'tech' | 'glitch';
export type MysteriumFrameStyle = 'dupla' | 'simples' | 'nenhuma';
export type MysteriumPortraitStyle = 'moldura' | 'livre';
export type MysteriumDieFinish = 'auto' | 'gema' | 'metal' | 'neon';
export type MysteriumFontTone = 'serifa' | 'condensada' | 'maquina';

export interface MysteriumThemeDef {
  id: string;
  group: MysteriumThemeGroup;
  name: string;
  accent: string;
  band: Exclude<MysteriumBandStyle, 'auto'>;
  finish: Exclude<MysteriumDieFinish, 'auto'>;
  font: MysteriumFontTone;
  element?: UmbralElementId;
}

export type UmbralElementId =
  'hemogeia' | 'talasso' | 'entropia' | 'abscondito' | 'cataclise' | 'vetor' | 'parallax';

export const UMBRAL_ELEMENTS: Record<UmbralElementId, { name: string; color: string }> = {
  hemogeia: { name: 'Hemogeia', color: '#d8232a' },
  talasso: { name: 'Talasso', color: '#24b8e0' },
  entropia: { name: 'Entropia', color: '#9e5bd6' },
  abscondito: { name: 'Abscôndito', color: '#f1c232' },
  cataclise: { name: 'Catáclise', color: '#ec4bc6' },
  vetor: { name: 'Vetor', color: '#39c56f' },
  parallax: { name: 'Parallax', color: '#84a04c' },
};

export const MYSTERIUM_THEMES: readonly MysteriumThemeDef[] = [
  {
    id: 'hemogeia',
    group: 'Elemento',
    name: 'Hemogeia',
    accent: '#d10f1f',
    band: 'skew',
    finish: 'gema',
    font: 'serifa',
    element: 'hemogeia',
  },
  {
    id: 'talasso',
    group: 'Elemento',
    name: 'Talasso',
    accent: '#24b8e0',
    band: 'reta',
    finish: 'gema',
    font: 'serifa',
    element: 'talasso',
  },
  {
    id: 'entropia',
    group: 'Elemento',
    name: 'Entropia',
    accent: '#9e5bd6',
    band: 'ornada',
    finish: 'gema',
    font: 'serifa',
    element: 'entropia',
  },
  {
    id: 'abscondito',
    group: 'Elemento',
    name: 'Abscôndito',
    accent: '#f1c232',
    band: 'ornada',
    finish: 'gema',
    font: 'serifa',
    element: 'abscondito',
  },
  {
    id: 'cataclise',
    group: 'Elemento',
    name: 'Catáclise',
    accent: '#ec4bc6',
    band: 'ornada',
    finish: 'gema',
    font: 'serifa',
    element: 'cataclise',
  },
  {
    id: 'vetor',
    group: 'Elemento',
    name: 'Vetor',
    accent: '#39c56f',
    band: 'tech',
    finish: 'neon',
    font: 'condensada',
    element: 'vetor',
  },
  {
    id: 'parallax',
    group: 'Elemento',
    name: 'Parallax',
    accent: '#84a04c',
    band: 'glitch',
    finish: 'neon',
    font: 'condensada',
    element: 'parallax',
  },
  {
    id: 'higan',
    group: 'Cenário',
    name: 'Higan (nipônico)',
    accent: '#e23b36',
    band: 'pincel',
    finish: 'gema',
    font: 'serifa',
  },
  {
    id: 'vigilia',
    group: 'Cenário',
    name: 'Espectral',
    accent: '#59c8be',
    band: 'ornada',
    finish: 'gema',
    font: 'serifa',
  },
  {
    id: 'abismo',
    group: 'Cenário',
    name: 'Abismo (Cthulhu)',
    accent: '#3fc9a6',
    band: 'ornada',
    finish: 'gema',
    font: 'serifa',
  },
  {
    id: 'arquivox',
    group: 'Cenário',
    name: 'Arquivo X',
    accent: '#8f9a52',
    band: 'etiqueta',
    finish: 'metal',
    font: 'maquina',
  },
  {
    id: 'executor',
    group: 'Básico',
    name: 'Executor',
    accent: '#e4342f',
    band: 'skew',
    finish: 'metal',
    font: 'condensada',
  },
  {
    id: 'analista',
    group: 'Básico',
    name: 'Analista',
    accent: '#2f7fd6',
    band: 'reta',
    finish: 'metal',
    font: 'serifa',
  },
  {
    id: 'vigilante',
    group: 'Básico',
    name: 'Vigilante',
    accent: '#3fb46a',
    band: 'tech',
    finish: 'metal',
    font: 'condensada',
  },
  {
    id: 'classico',
    group: 'Básico',
    name: 'Clássico (sépia)',
    accent: '#c9a86a',
    band: 'ornada',
    finish: 'metal',
    font: 'serifa',
  },
  {
    id: 'noir',
    group: 'Básico',
    name: 'Noir (cinza)',
    accent: '#aab0ba',
    band: 'reta',
    finish: 'metal',
    font: 'condensada',
  },
];

export const MYSTERIUM_SWATCHES = [
  '#e4342f',
  '#2f7fd6',
  '#3fb46a',
  '#b0121a',
  '#c9a86a',
  '#9e5bd6',
] as const;

export const MYSTERIUM_ATTRS = [
  { id: 'fisico', label: 'Físico' },
  { id: 'mente', label: 'Mente' },
  { id: 'emocao', label: 'Emoção' },
] as const;

export type MysteriumAttrId = (typeof MYSTERIUM_ATTRS)[number]['id'];

export const MYSTERIUM_SKILLS: Record<MysteriumAttrId, readonly { id: string; label: string }[]> = {
  fisico: [
    { id: 'acrobacia', label: 'Acrobacia' },
    { id: 'atletismo', label: 'Atletismo' },
    { id: 'crime', label: 'Crime' },
    { id: 'furtividade', label: 'Furtividade' },
    { id: 'luta', label: 'Luta' },
    { id: 'pontaria', label: 'Pontaria' },
    { id: 'vigor', label: 'Vigor' },
  ],
  mente: [
    { id: 'aptidao', label: 'Aptidão' },
    { id: 'ocultismo', label: 'Ocultismo' },
    { id: 'inspecionar', label: 'Inspecionar' },
    { id: 'medicina', label: 'Medicina' },
    { id: 'tecnologia', label: 'Tecnologia' },
    { id: 'percepcao', label: 'Percepção' },
    { id: 'sobrevivencia', label: 'Sobrevivência' },
  ],
  emocao: [
    { id: 'animais', label: 'Animais' },
    { id: 'disciplina', label: 'Disciplina' },
    { id: 'enganacao', label: 'Enganação' },
    { id: 'intimidar', label: 'Intimidar' },
    { id: 'intuicao', label: 'Intuição' },
    { id: 'persuasao', label: 'Persuasão' },
  ],
};

export const PROFILE_META: Record<
  string,
  { name: string; resource: string; maxBoxes: number; summary: string }
> = {
  executor: {
    name: 'Executor',
    resource: 'Ímpeto',
    maxBoxes: 3,
    summary: 'Acumula Ímpeto ao falhar; gaste para +1d6 ou +1 passo.',
  },
  analista: {
    name: 'Analista',
    resource: 'Avaliação',
    maxBoxes: 2,
    summary: 'Gaste 2 PD e 1 ação para gerar 2d4 bônus sobre um alvo ou cena.',
  },
  vigilante: {
    name: 'Vigilante',
    resource: 'Prontidão',
    maxBoxes: 3,
    summary: 'Gaste 2 PD para Agir na Brecha ou dar Segunda Chance.',
  },
};

export interface RelationTierMeta {
  value: string;
  grade: number;
  title: string;
  bonus: string;
  polarity: 'pos' | 'neg' | 'neu';
}

export const RELATION_TIERS: readonly RelationTierMeta[] = [
  {
    value: 'inimizade',
    grade: -3,
    title: 'Inimizade',
    bonus: '−1 passo ao cooperar',
    polarity: 'neg',
  },
  { value: 'rancor', grade: -2, title: 'Rancor', bonus: '−2 ao cooperar', polarity: 'neg' },
  {
    value: 'desconfianca',
    grade: -1,
    title: 'Desconfiança',
    bonus: '−1 ao cooperar',
    polarity: 'neg',
  },
  { value: 'neutro', grade: 0, title: 'Neutro', bonus: 'Sem modificador', polarity: 'neu' },
  { value: 'afinidade', grade: 1, title: 'Afinidade', bonus: '+1d6', polarity: 'pos' },
  { value: 'vinculo', grade: 2, title: 'Vínculo', bonus: '+1d8 · 2d4 PD', polarity: 'pos' },
  {
    value: 'devocao',
    grade: 3,
    title: 'Devoção',
    bonus: '+1d12 · 2d6 PD · ação extra',
    polarity: 'pos',
  },
];

export const RELATION_BY_VALUE = new Map(RELATION_TIERS.map((tier) => [tier.value, tier]));
export const RELATION_BY_GRADE = new Map(RELATION_TIERS.map((tier) => [tier.grade, tier]));

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_THEME: MysteriumThemeDef = {
  id: 'hemogeia',
  group: 'Elemento',
  name: 'Hemogeia',
  accent: '#d10f1f',
  band: 'skew',
  finish: 'gema',
  font: 'serifa',
  element: 'hemogeia',
};

export function themeById(id: string): MysteriumThemeDef {
  return MYSTERIUM_THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
}

export function resolveAccent(theme: MysteriumThemeDef, customColor: string): string {
  const trimmed = customColor.trim();
  return HEX_RE.test(trimmed) ? trimmed : theme.accent;
}

/** Contraste automático de texto sobre a cor escolhida (branco ou carvão). */
export function contrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.56 ? '#121110' : '#ffffff';
}

export function themeVars(accent: string, font: MysteriumFontTone): CSSProperties {
  const fontStack =
    font === 'serifa'
      ? "var(--font-livro, Georgia, 'Times New Roman', serif)"
      : font === 'maquina'
        ? 'var(--font-mono, monospace)'
        : 'var(--font-heading, sans-serif)';
  return {
    '--m-acc': accent,
    '--m-ink': contrastInk(accent),
    '--m-frame': `color-mix(in srgb, ${accent} 46%, #2a2724)`,
    '--m-frame2': `color-mix(in srgb, ${accent} 24%, transparent)`,
    '--m-glow': `color-mix(in srgb, ${accent} 16%, #141312)`,
    '--m-title-font': fontStack,
    '--sistema': accent,
    '--sistema-tinta': contrastInk(accent),
  } as CSSProperties;
}

export function isUmbralElement(value: string): value is UmbralElementId {
  return value in UMBRAL_ELEMENTS;
}
