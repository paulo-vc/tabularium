import type {
  DerivedValues,
  FieldValue,
  ListItem,
  ResourceValue,
  SheetValues,
} from '@tabula/domain';

export const ONE_PIECE_TEMPLATE_ID = 'one-piece-op-rpg-fan';

export const ABILITIES = [
  ['for', 'Força'],
  ['des', 'Destreza'],
  ['con', 'Constituição'],
  ['sab', 'Sabedoria'],
  ['esp', 'Espírito'],
] as const;

export const SKILLS = [
  ['acrobacia', 'Acrobacia'],
  ['atletismo', 'Atletismo'],
  ['atuacao', 'Atuação'],
  ['enganacao', 'Enganação'],
  ['furtividade', 'Furtividade'],
  ['historia', 'História'],
  ['intimidacao', 'Intimidação'],
  ['intuicao', 'Intuição'],
  ['investigacao', 'Investigação'],
  ['percepcao', 'Percepção'],
  ['persuasao', 'Persuasão'],
  ['prestidigitacao', 'Prestidigitação'],
  ['provocacao', 'Provocação'],
  ['sobrevivencia', 'Sobrevivência'],
] as const;

/** O efeito novo de cada nível de exaustão; os anteriores continuam valendo. */
export const EXHAUSTION = [
  'Sem efeito',
  'Desvantagem em testes',
  'Deslocamento pela metade',
  'Desvantagem em ataques e resistências',
  'PV máximo pela metade',
  'Deslocamento 0',
  'Desmaio',
] as const;

export const PROFESSION_RANKS = [
  ['Amador', 1],
  ['Profissional', 4],
  ['Especialista', 7],
  ['Mestre', 10],
  ['Grão-Mestre', 15],
] as const;

export type HakiId = 'haki_armamento' | 'haki_observacao' | 'haki_rei';

/** O que cada ponto de Haki libera, na ordem. */
export const HAKI: Record<HakiId, { name: string; traits: readonly string[] }> = {
  haki_armamento: {
    name: 'Armamento',
    traits: [
      'Ataque Verdadeiro',
      'Endurecimento Defensivo, 30 PV',
      'Endurecimento Ofensivo, +1d4',
      'Escudo de Vontade',
      'Fortalecimento',
      'Endurecimento Defensivo, 60 PV',
      'Emissão de Haki',
      'Endurecimento Ofensivo, +1d6',
      'Emissão Defensiva',
      'Destruição Interna',
    ],
  },
  haki_observacao: {
    name: 'Observação',
    traits: [
      'Perceber Presença',
      'Antecipação',
      'Previsão, +1',
      'Premonição, +1 na CR',
      'Percepção Sobrenatural',
      'Previsão, +2',
      'Premonição Sobrenatural',
      'Premonição, +2 na CR',
      'Previsão, +3',
      'Ver o Futuro',
    ],
  },
  haki_rei: {
    name: 'Rei',
    traits: [
      'Espírito Selvagem',
      'Autoridade do Rei',
      'Soberania do Rei',
      'Imposição do Rei',
      'Vontade do Rei',
      'Armamento do Rei',
    ],
  },
};

export const THEMES = [
  ['mar', 'Mar aberto', '#1f7386'],
  ['carmesim', 'Pôr do sol', '#cf5535'],
  ['marinha', 'Noite', '#1e335e'],
  ['nanquim', 'Tempestade', '#71818a'],
] as const;

// ---------- Leitura da ficha ----------

export type VitalId = 'pv' | 'pe' | 'pu';

export const textOf = (values: SheetValues, id: string): string => {
  const value = values[id];
  return typeof value === 'string' ? value : '';
};

export const numberOf = (values: SheetValues, id: string, fallback = 0): number => {
  const value = values[id];
  return typeof value === 'number' ? value : fallback;
};

export const listOf = (values: SheetValues, id: string): ListItem[] => {
  const value = values[id];
  return Array.isArray(value) ? (value as ListItem[]) : [];
};

export const computedOf = (derived: DerivedValues, id: string): number => {
  const result = derived.computed[id];
  return result?.ok ? result.value : 0;
};

export const itemText = (item: ListItem, id: string): string => {
  const value = item.values[id];
  return typeof value === 'string' ? value : '';
};

export const itemNumber = (item: ListItem, id: string, fallback = 0): number => {
  const value = item.values[id];
  return typeof value === 'number' ? value : fallback;
};

export const exhaustionOf = (values: SheetValues): number =>
  Math.max(0, Math.min(6, Math.trunc(numberOf(values, 'exaustao'))));

/** O recurso com o máximo que vale agora: no 4º nível de exaustão, o de PV cai à metade. */
export function resourceOf(
  values: SheetValues,
  derived: DerivedValues,
  id: VitalId | 'dados_vida',
  exhaustion = exhaustionOf(values),
): { value: ResourceValue; max: number } {
  const raw = values[id];
  const value: ResourceValue =
    raw && typeof raw === 'object' && 'current' in raw ? (raw as ResourceValue) : { current: 0 };
  const computed = derived.resourceMax[id];
  const full = id === 'pv' ? (value.max ?? 0) : computed?.ok ? computed.value : 0;
  return { value, max: id === 'pv' && exhaustion >= 4 ? Math.floor(full / 2) : full };
}

/** O deslocamento com a exaustão aplicada. */
export function speedOf(values: SheetValues): number {
  const speed = numberOf(values, 'deslocamento', 9);
  const exhaustion = exhaustionOf(values);
  return exhaustion >= 5 ? 0 : exhaustion >= 2 ? speed / 2 : speed;
}

// ---------- Descanso longo ----------

/** Quanta energia o descanso longo devolve: metade do nível, e metade disso com exaustão. */
export function energyFromLongRest(level: number, exhaustion: number): number {
  const half = Math.floor(level / 2);
  return exhaustion > 0 ? Math.floor(half / 2) : half;
}

/** O que muda na ficha ao fim de um descanso longo. */
export function longRest(values: SheetValues, derived: DerivedValues): [string, FieldValue][] {
  const exhaustion = exhaustionOf(values);
  const rested = Math.max(0, exhaustion - 1);
  const pv = resourceOf(values, derived, 'pv', rested);
  const pe = resourceOf(values, derived, 'pe');
  const pu = resourceOf(values, derived, 'pu');
  const dice = resourceOf(values, derived, 'dados_vida');
  const energy = energyFromLongRest(numberOf(values, 'nivel', 1), exhaustion);
  const refill = (current: number, max: number, amount: number) =>
    Math.max(current, Math.min(max, current + amount));
  const { temp: _temp, ...life } = pv.value;
  return [
    ['pv', { ...life, current: pv.max }],
    ['pe', { ...pe.value, current: refill(pe.value.current, pe.max, energy) }],
    ['pu', { ...pu.value, current: Math.max(pu.value.current, pu.max) }],
    [
      'dados_vida',
      {
        ...dice.value,
        current: refill(dice.value.current, dice.max, Math.max(1, Math.floor(dice.max / 2))),
      },
    ],
    ['exaustao', rested],
  ];
}
