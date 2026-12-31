import type { DerivedValues, FieldValue, ListItem, SheetValues } from '@tabula/domain';
import classesFile from './classes.json';
import originsFile from './origens.json';

/** O mesmo id do Pathfinder 2e (fã) do catálogo: as fichas que já existem abrem nesta folha. */
export const PATHFINDER_TEMPLATE_ID = 'lendas-d20-orc';

export type Changes = Record<string, FieldValue>;
export type AttributeId = 'for' | 'des' | 'con' | 'int' | 'sab' | 'car';
export type Rank = 0 | 1 | 2 | 3 | 4;
export type ProficiencyId =
  | 'percepcao'
  | 'fortitude'
  | 'reflexos'
  | 'vontade'
  | 'simples'
  | 'marcial'
  | 'avancada'
  | 'desarmado'
  | 'sem'
  | 'leve'
  | 'media'
  | 'pesada'
  | 'magia'
  | 'classe';
export type FeatKind = 'ancestralidade' | 'classe' | 'pericia' | 'geral';

export interface ClassData {
  id: string;
  nome: string;
  en: string;
  traco: string;
  chave: AttributeId[];
  pv: number;
  /** Perícias livres no 1º nível, antes de somar a Inteligência. */
  pericias: number;
  treinadas: string[];
  /** [nível, grau] de cada proficiência. */
  prof: Partial<Record<ProficiencyId, [number, Rank][]>>;
  /** Níveis da especialização em armas e da maior. */
  especializacao: [number, number];
  talentos: number[];
  talentosPericia: number[];
  aumentos: number[];
  /** Nível, nome e, numa classe criada, o que faz. */
  ganhos: [number, string, string?][];
  magia?: {
    atributo: AttributeId;
    espacos: number;
    tradicao?: string;
    extra?: number;
    /** Só guarda os dois graus mais altos. */
    dois?: boolean;
    espontanea: boolean;
  };
  subclasse?: { rotulo: string; opcoes: string[] };
  /** De uma classe criada: a frase, o emblema de qual classe usa, e que é da pessoa. */
  texto?: string;
  emblema?: string;
  own?: true;
}
export interface AncestryData {
  id: string;
  nome: string;
  traco: string;
  pv: number;
  tamanho: string;
  deslocamento: number;
  aumentos: AttributeId[];
  livres: number;
  falha: AttributeId[];
  idiomas: string;
  sentidos: string;
  herancas: string[];
  texto?: string;
  own?: true;
}
export interface BackgroundData {
  nome: string;
  en: string;
  atributos: AttributeId[];
  pericia: string;
  saber: string;
  talento: string;
  texto?: string;
  own?: true;
}

export const CLASSES = classesFile.classes as unknown as readonly ClassData[];
export const ANCESTRIES = originsFile.ancestralidades as unknown as readonly AncestryData[];
export const BACKGROUNDS = originsFile.formacoes as unknown as readonly BackgroundData[];
export const VERSATILE_HERITAGES: readonly string[] = originsFile.versateis;

export const ATTRIBUTES: readonly { id: AttributeId; name: string; short: string }[] = [
  { id: 'for', name: 'Força', short: 'FOR' },
  { id: 'des', name: 'Destreza', short: 'DES' },
  { id: 'con', name: 'Constituição', short: 'CON' },
  { id: 'int', name: 'Inteligência', short: 'INT' },
  { id: 'sab', name: 'Sabedoria', short: 'SAB' },
  { id: 'car', name: 'Carisma', short: 'CAR' },
];
export const attributeName = (id: AttributeId) =>
  ATTRIBUTES.find((attribute) => attribute.id === id)?.name ?? id;

export const SKILLS: readonly { id: string; name: string; attribute: AttributeId }[] = [
  { id: 'acrobatismo', name: 'Acrobatismo', attribute: 'des' },
  { id: 'arcanismo', name: 'Arcanismo', attribute: 'int' },
  { id: 'atletismo', name: 'Atletismo', attribute: 'for' },
  { id: 'diplomacia', name: 'Diplomacia', attribute: 'car' },
  { id: 'enganacao', name: 'Enganação', attribute: 'car' },
  { id: 'furtividade', name: 'Furtividade', attribute: 'des' },
  { id: 'intimidacao', name: 'Intimidação', attribute: 'car' },
  { id: 'ladinagem', name: 'Ladinagem', attribute: 'des' },
  { id: 'manufatura', name: 'Manufatura', attribute: 'int' },
  { id: 'medicina', name: 'Medicina', attribute: 'sab' },
  { id: 'natureza', name: 'Natureza', attribute: 'sab' },
  { id: 'ocultismo', name: 'Ocultismo', attribute: 'int' },
  { id: 'performance', name: 'Performance', attribute: 'car' },
  { id: 'religiao', name: 'Religião', attribute: 'sab' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attribute: 'sab' },
  { id: 'sociedade', name: 'Sociedade', attribute: 'int' },
];
export const skillName = (id: string) => SKILLS.find((skill) => skill.id === id)?.name ?? id;

export const RANKS = ['destreinado', 'treinado', 'especialista', 'mestre', 'lendario'] as const;
export const RANK_NAMES = [
  'Destreinado',
  'Treinado',
  'Especialista',
  'Mestre',
  'Lendário',
] as const;

/** Condições com valor: cada ponto conta. O que elas descontam está nas fórmulas do sistema. */
export const VALUED_CONDITIONS: readonly { id: string; name: string; text: string }[] = [
  {
    id: 'amedrontado',
    name: 'Amedrontado',
    text: 'Penalidade em todos os testes e CDs. Cai 1 no fim do seu turno.',
  },
  {
    id: 'enjoado',
    name: 'Enjoado',
    text: 'Penalidade em todos os testes e CDs. Não consegue comer nem beber. Uma ação para vomitar pode reduzir.',
  },
  {
    id: 'desajeitado',
    name: 'Desajeitado',
    text: 'Penalidade no que usa Destreza, CA e Reflexos inclusive.',
  },
  {
    id: 'enfraquecido',
    name: 'Enfraquecido',
    text: 'Penalidade no que usa Força, dano corpo a corpo inclusive.',
  },
  {
    id: 'drenado',
    name: 'Drenado',
    text: 'Penalidade em Fortitude e menos PV máximos (valor × nível). Cai 1 por descanso.',
  },
  {
    id: 'estupefato',
    name: 'Estupefato',
    text: 'Penalidade no que usa Inteligência, Sabedoria e Carisma. Conjurar pede teste simples CD 5 + valor.',
  },
  { id: 'atordoado', name: 'Atordoado', text: 'Perde essa quantidade de ações no próximo turno.' },
  { id: 'lento', name: 'Lento', text: 'Começa cada turno com menos ações.' },
  { id: 'condenado', name: 'Condenado', text: 'Morre com menos Moribundo. Cai 1 por descanso.' },
];
export const CONDITIONS: readonly { id: string; name: string; text: string }[] = [
  {
    id: 'agarrado',
    name: 'Agarrado',
    text: 'Desprevenido e Imobilizado. Manipular pede teste simples CD 5.',
  },
  { id: 'caido', name: 'Caído', text: 'Desprevenido, −2 em ataques. Levantar custa uma ação.' },
  { id: 'cego', name: 'Cego', text: 'Não enxerga. Todo terreno é difícil.' },
  {
    id: 'confuso',
    name: 'Confuso',
    text: 'Desprevenido, ataca alvos ao acaso. Sofrer dano dá chance de parar (CD 11).',
  },
  { id: 'contido', name: 'Contido', text: 'Desprevenido e Imobilizado. Só pode tentar Escapar.' },
  { id: 'controlado', name: 'Controlado', text: 'Outra criatura decide suas ações.' },
  { id: 'desprevenido', name: 'Desprevenido', text: '−2 na CA.' },
  { id: 'escondido', name: 'Escondido', text: 'Sabem onde você está, mas não veem.' },
  { id: 'fascinado', name: 'Fascinado', text: '−2 em Percepção e perícias.' },
  { id: 'fatigado', name: 'Fatigado', text: '−1 na CA e nas salvaguardas. Passa com descanso.' },
  { id: 'fugindo', name: 'Fugindo', text: 'Gasta as ações para se afastar.' },
  { id: 'imobilizado', name: 'Imobilizado', text: 'Não usa ações de movimento.' },
  {
    id: 'inconsciente',
    name: 'Inconsciente',
    text: 'Desacordado: −4 na CA, Percepção e Reflexos.',
  },
  { id: 'invisivel', name: 'Invisível', text: 'Ninguém o vê.' },
  { id: 'ocultado', name: 'Ocultado', text: 'Quem o ataca faz teste simples CD 5.' },
  { id: 'ofuscado', name: 'Ofuscado', text: 'Tudo fica ocultado para você.' },
  { id: 'paralisado', name: 'Paralisado', text: 'Desprevenido e sem poder agir.' },
  { id: 'petrificado', name: 'Petrificado', text: 'Virou pedra.' },
  { id: 'rapido', name: 'Rápido', text: 'Uma ação a mais por turno.' },
  { id: 'surdo', name: 'Surdo', text: 'Não ouve. −2 na iniciativa.' },
];

// ---------- Ler a ficha ----------

export const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
export const numberOf = (values: SheetValues, id: string): number => {
  const value = values[id];
  return typeof value === 'number' ? value : 0;
};
export const textOf = (values: SheetValues, id: string): string => {
  const value = values[id];
  return typeof value === 'string' ? value : '';
};
export const listOf = (values: SheetValues, id: string): readonly ListItem[] => {
  const value = values[id];
  return Array.isArray(value) ? value.filter((item) => typeof item === 'object') : [];
};
export const currentOf = (values: SheetValues, id: string): number => {
  const value = values[id];
  return value && typeof value === 'object' && 'current' in value ? Number(value.current) : 0;
};
export const computedOf = (derived: DerivedValues, id: string): number => {
  const value = derived.computed[id];
  return value?.ok ? value.value : 0;
};
export const maxOf = (derived: DerivedValues, id: string): number => {
  const value = derived.resourceMax[id];
  return value?.ok ? value.value : 0;
};
export const itemText = (item: ListItem, id: string): string => {
  const value = item.values[id];
  return typeof value === 'string' ? value : '';
};
export const itemNumber = (item: ListItem, id: string): number => {
  const value = item.values[id];
  return typeof value === 'number' ? value : 0;
};
export const itemFlag = (item: ListItem, id: string): boolean => item.values[id] === true;

export const rankOf = (values: SheetValues, id: string): Rank =>
  Math.max(0, RANKS.indexOf(textOf(values, `prof_${id}`) as (typeof RANKS)[number])) as Rank;
export const proficiency = (rank: Rank, level: number) => (rank > 0 ? rank * 2 + level : 0);
export const levelOf = (values: SheetValues) => Math.max(1, numberOf(values, 'nivel') || 1);
export const selectedOf = (values: SheetValues, id: string): string[] => {
  const value = values[id];
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : [];
};

// ---------- O que a pessoa criou ----------

/** Fica na ficha, em JSON, dividido entre estes campos. */
export const CREATION_FIELDS = [
  'criacoes',
  'criacoes_2',
  'criacoes_3',
  'criacoes_4',
  'criacoes_5',
  'criacoes_6',
] as const;
const FIELD_SIZE = 10_000;
export interface Creations {
  ancestralidades: AncestryData[];
  antecedentes: BackgroundData[];
  classes: ClassData[];
  /** Do mesmo formato das listas do livro (`catalog.ts`). */
  talentos: unknown[];
  magias: unknown[];
  armas: unknown[];
  itens: unknown[];
}
export type CreationKind = keyof Creations;

export const BLANK_ANCESTRY: AncestryData = {
  id: '',
  nome: '',
  texto: '',
  traco: '',
  pv: 8,
  tamanho: 'medio',
  deslocamento: 7.5,
  aumentos: [],
  livres: 2,
  falha: [],
  idiomas: 'Comum',
  sentidos: 'Visão normal',
  herancas: [],
  own: true,
};
export const BLANK_BACKGROUND: BackgroundData = {
  nome: '',
  en: '',
  texto: '',
  atributos: [],
  pericia: 'atletismo',
  saber: '',
  talento: '',
  own: true,
};
const named = (list: unknown, key: string): Record<string, unknown>[] =>
  Array.isArray(list)
    ? list.filter(
        (one: unknown): one is Record<string, unknown> =>
          !!one &&
          typeof one === 'object' &&
          typeof (one as Record<string, unknown>)[key] === 'string',
      )
    : [];
function parseCreations(text: string): Creations {
  let saved: Record<string, unknown> = {};
  try {
    saved = (JSON.parse(text) ?? {}) as Record<string, unknown>;
  } catch {
    // Em branco ou estragado: começa vazio.
  }
  const full = <T>(key: string, blank: T) =>
    named(saved[key], 'nome').map((one) => ({ ...blank, ...one })) as T[];
  return {
    ancestralidades: full('ancestralidades', BLANK_ANCESTRY),
    antecedentes: full('antecedentes', BLANK_BACKGROUND),
    classes: full('classes', CLASSES[0] as ClassData),
    talentos: named(saved.talentos, 'name'),
    magias: named(saved.magias, 'name'),
    armas: named(saved.armas, 'name'),
    itens: named(saved.itens, 'name'),
  };
}
let lastRead: { text: string; creations: Creations } | undefined;
export function creationsOf(values: SheetValues): Creations {
  const text = CREATION_FIELDS.map((id) => textOf(values, id)).join('');
  if (lastRead?.text !== text) lastRead = { text, creations: parseCreations(text) };
  return lastRead.creations;
}
/** Os campos com as criações, ou `null` quando não cabem mais. */
export function writeCreations(creations: Creations): Changes | null {
  const text = JSON.stringify(creations);
  if (text.length > FIELD_SIZE * CREATION_FIELDS.length) return null;
  return Object.fromEntries(
    CREATION_FIELDS.map((id, index) => [
      id,
      text.slice(index * FIELD_SIZE, (index + 1) * FIELD_SIZE),
    ]),
  );
}

export const classOf = (values: SheetValues): ClassData | undefined => {
  const name = textOf(values, 'classe');
  return byName(creationsOf(values).classes, name) ?? findClass(name);
};
export const ancestryOf = (values: SheetValues): AncestryData | undefined => {
  const name = textOf(values, 'ancestralidade');
  return byName(creationsOf(values).ancestralidades, name) ?? findAncestry(name);
};
export const backgroundOf = (values: SheetValues): BackgroundData | undefined => {
  const name = textOf(values, 'formacao');
  return byName(creationsOf(values).antecedentes, name) ?? findBackground(name);
};
function byName<T extends { nome: string }>(list: readonly T[], name: string): T | undefined {
  const wanted = plain(name);
  return wanted ? list.find((entry) => plain(entry.nome) === wanted) : undefined;
}
export const findClass = (name: string) => {
  const wanted = plain(name);
  return wanted
    ? CLASSES.find((entry) => plain(entry.nome) === wanted || plain(entry.en) === wanted)
    : undefined;
};
export const findAncestry = (name: string) => {
  const wanted = plain(name);
  return wanted ? ANCESTRIES.find((entry) => plain(entry.nome) === wanted) : undefined;
};
export const findBackground = (name: string) => {
  const wanted = plain(name);
  return wanted
    ? BACKGROUNDS.find((entry) => plain(entry.nome) === wanted || plain(entry.en) === wanted)
    : undefined;
};

/** Ficha recém-criada: sem classe nem ancestralidade, e com os atributos zerados. */
export const isBlank = (values: SheetValues) =>
  !textOf(values, 'classe').trim() &&
  !textOf(values, 'ancestralidade').trim() &&
  ATTRIBUTES.every(({ id }) => numberOf(values, id) === 0);

// ---------- Condições ----------

/** O valor de uma condição. Marcada na lista antiga, sem número, vale 1. */
export const conditionValue = (values: SheetValues, id: string) =>
  Math.max(numberOf(values, id), selectedOf(values, 'condicoes').includes(id) ? 1 : 0);
export const hasCondition = (values: SheetValues, id: string) =>
  selectedOf(values, 'condicoes').includes(id);
export function setValued(values: SheetValues, id: string, value: number): Changes {
  const marked = selectedOf(values, 'condicoes');
  return {
    [id]: Math.max(0, Math.min(4, value)),
    ...(marked.includes(id) && { condicoes: marked.filter((entry) => entry !== id) }),
  };
}
export function toggleCondition(values: SheetValues, id: string): Changes {
  const marked = selectedOf(values, 'condicoes');
  return {
    condicoes: marked.includes(id) ? marked.filter((entry) => entry !== id) : [...marked, id],
  };
}

// ---------- Vida ----------

/** Dano: primeiro nos PV temporários. Chegar a 0 deixa Moribundo 1 + Ferido (2 com crítico). */
export function takeDamage(
  values: SheetValues,
  derived: DerivedValues,
  amount: number,
  critical = false,
): Changes {
  const damage = Math.max(0, Math.floor(amount));
  const temporary = numberOf(values, 'pv_temp');
  const absorbed = Math.min(temporary, damage);
  const before = currentOf(values, 'pv');
  const left = Math.max(0, before - (damage - absorbed));
  const changes: Changes = {};
  if (absorbed > 0) changes.pv_temp = temporary - absorbed;
  if (left !== before) changes.pv = { current: left };
  if (left === 0 && damage > absorbed) {
    const already = currentOf(values, 'moribundo');
    const worse = critical ? 2 : 1;
    // O sistema já conta Ferido no limite de Moribundo, em vez de somar ao cair.
    changes.moribundo = { current: Math.min(maxOf(derived, 'moribundo'), already + worse) };
  }
  return changes;
}
/** Cura: sai de Moribundo e fica Ferido (ou aumenta). */
export function heal(values: SheetValues, derived: DerivedValues, amount: number): Changes {
  const cured = Math.max(0, Math.floor(amount));
  if (cured === 0) return {};
  const changes: Changes = {
    pv: { current: Math.min(maxOf(derived, 'pv'), currentOf(values, 'pv') + cured) },
  };
  if (currentOf(values, 'moribundo') > 0) {
    changes.moribundo = { current: 0 };
    changes.ferido = Math.min(3, numberOf(values, 'ferido') + 1);
  }
  return changes;
}
/** Teste de recuperação: teste simples contra 10 + Moribundo. */
export function recovery(values: SheetValues, derived: DerivedValues, die: number): Changes {
  const dying = currentOf(values, 'moribundo');
  const total = die - (10 + dying);
  const critical = die === 20 || total >= 10 ? 1 : die === 1 || total <= -10 ? -1 : 0;
  const step = critical === 1 ? -2 : critical === -1 ? 2 : total >= 0 ? -1 : 1;
  const next = Math.max(0, Math.min(maxOf(derived, 'moribundo'), dying + step));
  return {
    moribundo: { current: next },
    ...(next === 0 && { ferido: Math.min(3, numberOf(values, 'ferido') + 1) }),
  };
}
/** Uma noite de descanso: PV (Constituição × nível), magias, foco e o que passa dormindo. */
export function rest(values: SheetValues, derived: DerivedValues): Changes {
  const level = levelOf(values);
  const drained = numberOf(values, 'drenado');
  const max = maxOf(derived, 'pv') + (drained > 0 ? level : 0);
  const changes: Changes = {
    pv: {
      current: Math.min(
        max,
        currentOf(values, 'pv') + Math.max(1, numberOf(values, 'con')) * level,
      ),
    },
    pv_temp: 0,
    moribundo: { current: 0 },
    ferido: 0,
    foco: { current: focusMax(values) },
    condicoes: selectedOf(values, 'condicoes').filter((id) => id !== 'fatigado'),
    ...refillSlots(values),
  };
  if (drained > 0) changes.drenado = drained - 1;
  const doomed = numberOf(values, 'condenado');
  if (doomed > 0) changes.condenado = doomed - 1;
  return changes;
}
/** Um ponto de foco por magia de foco, até 3. */
export const focusMax = (values: SheetValues) =>
  Math.min(
    3,
    listOf(values, 'magias').filter(
      (spell) => itemFlag(spell, 'foco') && itemNumber(spell, 'nivel') > 0,
    ).length,
  );

// ---------- Magias ----------

export const SPELL_RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export function classSlots(entry: ClassData | undefined, level: number): number[] {
  const magic = entry?.magia;
  return SPELL_RANKS.map((rank) => {
    if (!magic) return 0;
    if (magic.dois) {
      const top = Math.min(9, Math.ceil(level / 2));
      if (rank > top || (level >= 5 && rank < top - 1)) return 0;
      return level < 5 && rank === top && level === 2 * top - 1 ? 1 : 2;
    }
    if (rank === 10) return level >= 19 ? 1 : 0;
    const opens = 2 * rank - 1;
    if (level < opens) return 0;
    return (level === opens ? magic.espacos - 1 : magic.espacos) + (magic.extra ?? 0);
  });
}
export const cantripRank = (level: number) => Math.ceil(level / 2);
export const slotsOf = (values: SheetValues) =>
  SPELL_RANKS.map((rank) => ({
    rank,
    max: numberOf(values, `espacos_max_${rank}`),
    left: currentOf(values, `espacos_${rank}`),
  }));
export function refillSlots(values: SheetValues): Changes {
  const changes: Changes = {};
  for (const { rank, max, left } of slotsOf(values)) {
    if (left !== max) changes[`espacos_${rank}`] = { current: max };
  }
  const spells = listOf(values, 'magias');
  if (spells.some((spell) => itemFlag(spell, 'usada'))) {
    changes.magias = spells.map((spell) =>
      itemFlag(spell, 'usada') ? { ...spell, values: { ...spell.values, usada: false } } : spell,
    );
  }
  return changes;
}
/** O dano com os dados a mais de "Elevada (+1): Mais 2d6", uma vez por passo acima do grau. */
export function heightened(damage: string, text: string, steps: number): string {
  const rule = /Elevada \(\+(\d)\): Mais (\d+)d(\d+)/.exec(text);
  const dice = /^(\d*)d(\d+)(.*)$/.exec(damage.trim());
  if (!rule || !dice || rule[3] !== dice[2]) return damage;
  const extra = Math.floor(Math.max(0, steps) / Number(rule[1])) * Number(rule[2]);
  return `${(Number(dice[1]) || 1) + extra}d${dice[2]}${dice[3]}`;
}
/** Conjurar: truque não gasta; foco gasta um ponto; o resto, um espaço do grau. */
export function castSpell(values: SheetValues, spell: ListItem, rank: number): Changes | null {
  if (itemNumber(spell, 'nivel') === 0) return {};
  if (itemFlag(spell, 'foco')) {
    const points = currentOf(values, 'foco');
    return points > 0 ? { foco: { current: points - 1 } } : null;
  }
  const left = currentOf(values, `espacos_${rank}`);
  if (left <= 0) return null;
  const changes: Changes = { [`espacos_${rank}`]: { current: left - 1 } };
  if (values.espontanea !== true) {
    changes.magias = listOf(values, 'magias').map((entry) =>
      entry.id === spell.id ? { ...entry, values: { ...entry.values, usada: true } } : entry,
    );
  }
  return changes;
}

// ---------- Ataques ----------

const WEAPON_PROFICIENCY: Record<string, ProficiencyId> = {
  desarmado: 'desarmado',
  simples: 'simples',
  marcial: 'marcial',
  avancada: 'avancada',
};
const signed = (value: number) => (value === 0 ? '' : value > 0 ? `+${value}` : String(value));

/** O bônus e o dano de um golpe, antes das condições: é o que fica gravado na ficha. */
export function strike(values: SheetValues, item: ListItem): { bonus: number; damage: string } {
  if (!itemFlag(item, 'auto')) {
    return { bonus: itemNumber(item, 'bonus'), damage: itemText(item, 'dano') };
  }
  const level = levelOf(values);
  const rank = rankOf(values, WEAPON_PROFICIENCY[itemText(item, 'categoria')] ?? 'simples');
  const strength = numberOf(values, 'for');
  const attribute = numberOf(values, itemText(item, 'atributo') === 'des' ? 'des' : 'for');
  const [expert, greater] = classOf(values)?.especializacao ?? [99, 99];
  const training = rank >= 2 && level >= expert ? rank * (level >= greater ? 2 : 1) : 0;
  const share = itemText(item, 'soma_for');
  const muscle =
    share === 'nao' ? 0 : share === 'metade' && strength > 0 ? Math.floor(strength / 2) : strength;
  const die = /^(\d*)(d\d+)$/i.exec(itemText(item, 'dado').trim());
  const dice = die
    ? `${(Number(die[1]) || 1) + itemNumber(item, 'golpeadora')}${(die[2] ?? '').toLowerCase()}`
    : itemText(item, 'dado').trim() || '1';
  return {
    bonus: attribute + proficiency(rank, level) + itemNumber(item, 'potencia'),
    damage: `${dice}${signed(muscle + training)}`,
  };
}
export const isAgile = (item: ListItem) => /(^|[\s,])[áa]gil/i.test(itemText(item, 'tracos'));
/** Penalidade do 2º e do 3º ataque no turno. */
export const multipleAttack = (item: ListItem, made: number) =>
  -Math.min(2, made) * (isAgile(item) ? 4 : 5);
/** O que as condições tiram do golpe agora. */
export function strikePenalty(values: SheetValues, derived: DerivedValues, item: ListItem): number {
  const id = itemText(item, 'atributo') === 'des' ? 'pen_des' : 'pen_for';
  return -computedOf(derived, id) - (hasCondition(values, 'caido') ? 2 : 0);
}
export function strikeDamage(values: SheetValues, item: ListItem): string {
  const { damage } = strike(values, item);
  const weak = itemText(item, 'soma_for') === 'nao' ? 0 : conditionValue(values, 'enfraquecido');
  return weak > 0 ? `${damage}-${weak}` : damage;
}
/** Crítico: o dobro de tudo, e os dados de mortal e fatal. */
export function criticalDamage(damage: string, traits: string, striking = 0): string {
  const fatal = /fatal d(\d+)/i.exec(traits)?.[1];
  const deadly = /mortal d(\d+)/i.exec(traits)?.[1];
  const base = fatal ? damage.replace(/d\d+/, `d${fatal}`) : damage;
  const doubled = base.replace(
    /(\d*)d(\d+)|\d+/g,
    (match, count: string | undefined, faces: string | undefined) =>
      faces ? `${(Number(count) || 1) * 2}d${faces}` : String(Number(match) * 2),
  );
  const extra = [fatal && `1d${fatal}`, deadly && `${Math.max(1, striking)}d${deadly}`].filter(
    Boolean,
  );
  return [doubled, ...extra].join('+');
}
export const loreBonus = (values: SheetValues, item: ListItem) => {
  const rank = Math.max(0, RANKS.indexOf(itemText(item, 'grau') as (typeof RANKS)[number])) as Rank;
  return numberOf(values, 'int') + proficiency(rank, levelOf(values));
};
/**
 * Grava de novo o que a ficha conta sozinha: os golpes marcados assim, e os saberes que estavam
 * com o número da regra (um número escrito à mão fica).
 */
export function withStrikes(values: SheetValues, changes: Changes): Changes {
  const next = { ...values, ...changes } as SheetValues;
  const list = listOf(next, 'ataques');
  const updated = list.map((item) => {
    if (!itemFlag(item, 'auto')) return item;
    const { bonus, damage } = strike(next, item);
    if (item.values.bonus === bonus && item.values.dano === damage) return item;
    return { ...item, values: { ...item.values, bonus, dano: damage } };
  });
  const lores = listOf(next, 'saberes');
  const known = lores.map((item) =>
    'saberes' in changes || itemNumber(item, 'bonus') !== loreBonus(values, item)
      ? item
      : { ...item, values: { ...item.values, bonus: loreBonus(next, item) } },
  );
  return {
    ...changes,
    ...(updated.some((item, index) => item !== list[index]) && { ataques: updated }),
    ...(known.some((item, index) => item.values.bonus !== lores[index]?.values.bonus) && {
      saberes: known,
    }),
  };
}

// ---------- Classe, nível e atributos ----------

export function rankAt(entry: ClassData, id: ProficiencyId, level: number): Rank {
  let rank: Rank = 0;
  for (const [from, value] of entry.prof[id] ?? []) if (from <= level) rank = value;
  return rank;
}
const PROFICIENCIES: readonly ProficiencyId[] = [
  'percepcao',
  'fortitude',
  'reflexos',
  'vontade',
  'simples',
  'marcial',
  'avancada',
  'desarmado',
  'sem',
  'leve',
  'media',
  'pesada',
  'magia',
  'classe',
];
export const PROFICIENCY_NAMES: Record<ProficiencyId, string> = {
  percepcao: 'Percepção',
  fortitude: 'Fortitude',
  reflexos: 'Reflexos',
  vontade: 'Vontade',
  simples: 'Armas simples',
  marcial: 'Armas marciais',
  avancada: 'Armas avançadas',
  desarmado: 'Ataques desarmados',
  sem: 'Sem armadura',
  leve: 'Armadura leve',
  media: 'Armadura média',
  pesada: 'Armadura pesada',
  magia: 'Magia',
  classe: 'CD de classe',
};
const armorType = (values: SheetValues): ProficiencyId => {
  const type = textOf(values, 'armadura_tipo');
  return type === 'leve' || type === 'media' || type === 'pesada' ? type : 'sem';
};

/**
 * As proficiências da classe neste nível. Ao subir (`replace` falso), nunca tira um grau que a
 * pessoa ganhou por talento.
 */
export function classProficiencies(
  values: SheetValues,
  entry: ClassData,
  level: number,
  replace: boolean,
): Changes {
  const changes: Changes = {};
  for (const id of PROFICIENCIES) {
    const rank = rankAt(entry, id, level);
    const now = rankOf(values, id);
    const next = replace ? rank : (Math.max(rank, now) as Rank);
    if (next !== now || replace) changes[`prof_${id}`] = RANKS[next];
  }
  const worn = armorType({ ...values, ...changes } as SheetValues);
  changes.prof_armadura = RANKS[rankOf({ ...values, ...changes } as SheetValues, worn)];
  return changes;
}
function slotChanges(values: SheetValues, entry: ClassData, level: number): Changes {
  if (!entry.magia) return {};
  const changes: Changes = {};
  classSlots(entry, level).forEach((max, index) => {
    const rank = index + 1;
    const before = numberOf(values, `espacos_max_${rank}`);
    if (before === max) return;
    changes[`espacos_max_${rank}`] = max;
    changes[`espacos_${rank}`] = {
      current: Math.max(0, Math.min(max, currentOf(values, `espacos_${rank}`) + max - before)),
    };
  });
  return changes;
}

/** Escolher a classe: PV, atributo-chave, proficiências, perícias da classe e magia. */
export function chooseClass(values: SheetValues, entry: ClassData, key?: AttributeId): Changes {
  const level = levelOf(values);
  const old = classOf(values);
  const changes: Changes = {
    classe: entry.nome,
    pv_classe: entry.pv,
    atributo_chave: key ?? entry.chave[0] ?? 'for',
    ...classProficiencies(values, entry, level, true),
    ...slotChanges(values, entry, level),
  };
  if (old?.id !== entry.id) changes.subclasse = '';
  for (const id of entry.treinadas) {
    if (rankOf(values, id) === 0) changes[`prof_${id}`] = 'treinado';
  }
  if (entry.magia) {
    changes.atributo_magia = entry.magia.atributo;
    changes.espontanea = entry.magia.espontanea;
    if (entry.magia.tradicao) changes.tradicao = entry.magia.tradicao;
  }
  return changes;
}
export function chooseAncestry(entry: AncestryData): Changes {
  return {
    ancestralidade: entry.nome,
    heranca: '',
    pv_ancestralidade: entry.pv,
    tamanho: entry.tamanho,
    deslocamento: entry.deslocamento,
    idiomas: entry.idiomas,
    tracos: [entry.nome, entry.sentidos].filter((part) => part !== 'Visão normal').join(', '),
  };
}

/** Um aumento vale +1 até +4; daí em diante vale meio, e o segundo completa. */
export function boost(values: SheetValues, ids: readonly AttributeId[]): Changes {
  const changes: Changes = {};
  let halves = selectedOf(values, 'meios_aumentos');
  for (const id of ids) {
    const now = numberOf(values, id);
    if (now >= 4 && !halves.includes(id)) halves = [...halves, id];
    else {
      changes[id] = now + 1;
      halves = halves.filter((half) => half !== id);
    }
  }
  return { ...changes, meios_aumentos: halves };
}
export interface Boosts {
  ancestralidade: AttributeId[];
  formacao: AttributeId[];
  classe: AttributeId | null;
  livres: AttributeId[];
}
/** Os atributos do 1º nível, somando cada origem. */
export function firstAttributes(
  ancestry: AncestryData | undefined,
  picks: Boosts,
): Record<AttributeId, number> {
  const all = [
    ...(ancestry?.aumentos ?? []),
    ...picks.ancestralidade,
    ...picks.formacao,
    ...(picks.classe ? [picks.classe] : []),
    ...picks.livres,
  ];
  const total = {} as Record<AttributeId, number>;
  for (const { id } of ATTRIBUTES) {
    total[id] =
      all.filter((picked) => picked === id).length - (ancestry?.falha.includes(id) ? 1 : 0);
  }
  return total;
}
export const BOOST_LEVELS: readonly number[] = [5, 10, 15, 20];

/** Quantas perícias a pessoa escolhe no 1º nível, fora as que a classe já dá. */
export const freeSkills = (entry: ClassData | undefined, intelligence: number) =>
  Math.max(0, (entry?.pericias ?? 0) + intelligence);
export const skillCap = (level: number): Rank => (level >= 15 ? 4 : level >= 7 ? 3 : 2);

export interface LevelGains {
  level: number;
  features: string[];
  feats: FeatKind[];
  boosts: boolean;
  skill: boolean;
  proficiencies: string[];
  slots: boolean;
}
const spread = (from: number, step: number) => (level: number) =>
  level >= from && (level - from) % step === 0;
const ancestryFeat = spread(1, 4);
const generalFeat = spread(3, 4);

export function levelGains(entry: ClassData | undefined, level: number): LevelGains {
  const feats: FeatKind[] = [];
  if (ancestryFeat(level)) feats.push('ancestralidade');
  if (entry ? entry.talentos.includes(level) : level % 2 === 0) feats.push('classe');
  if (generalFeat(level)) feats.push('geral');
  if (entry ? entry.talentosPericia.includes(level) : level % 2 === 0) feats.push('pericia');
  return {
    level,
    features: (entry?.ganhos ?? []).filter(([from]) => from === level).map(([, name]) => name),
    feats,
    boosts: BOOST_LEVELS.includes(level),
    skill: entry ? entry.aumentos.includes(level) : level >= 3 && level % 2 === 1,
    proficiencies: entry
      ? PROFICIENCIES.flatMap((id) => {
          const gained = entry.prof[id]?.find(([from]) => from === level && level > 1);
          return gained ? [`${PROFICIENCY_NAMES[id]}: ${RANK_NAMES[gained[1]]}`] : [];
        })
      : [],
    slots:
      !!entry?.magia &&
      level > 1 &&
      classSlots(entry, level).some((max, index) => max !== classSlots(entry, level - 1)[index]),
  };
}
/** O que uma habilidade de uma classe criada faz. As do livro trazem só o nome. */
export const featureText = (entry: ClassData | undefined, level: number, name: string) =>
  entry?.ganhos.find(([at, title]) => at === level && title === name)?.[2] ?? '';
/** Os talentos daquele nível que ainda faltam na ficha. */
export function missingFeats(values: SheetValues, level: number): FeatKind[] {
  const owned = listOf(values, 'talentos').filter((feat) => itemNumber(feat, 'nivel') === level);
  const pool = owned.map((feat) => itemText(feat, 'tipo'));
  return levelGains(classOf(values), level).feats.filter((kind) => {
    const index = pool.indexOf(kind);
    if (index < 0) return true;
    pool.splice(index, 1);
    return false;
  });
}
export const allMissingFeats = (values: SheetValues) =>
  Array.from({ length: levelOf(values) }, (_, index) => index + 1).flatMap((level) =>
    missingFeats(values, level).map((kind) => ({ level, kind })),
  );

/**
 * Mudar de nível, para cima ou para baixo: as proficiências e os espaços da classe acompanham, e um
 * grau ganho por talento fica.
 */
export function levelChanges(values: SheetValues, level: number): Changes {
  const now = levelOf(values);
  const entry = classOf(values);
  const changes: Changes = { nivel: level };
  if (level > now && numberOf(values, 'px') >= 1000) changes.px = numberOf(values, 'px') - 1000;
  if (entry) {
    for (const id of PROFICIENCIES) {
      const rank = rankOf(values, id);
      const next = rankAt(entry, id, level);
      if (rank === rankAt(entry, id, now) || next > rank) changes[`prof_${id}`] = RANKS[next];
    }
    const worn = armorType(values);
    changes.prof_armadura = RANKS[rankOf({ ...values, ...changes } as SheetValues, worn)];
    Object.assign(changes, slotChanges(values, entry, level));
  }
  return changes;
}

// ---------- Armadura ----------

export interface ArmorData {
  name: string;
  type: 'sem' | 'leve' | 'media' | 'pesada' | 'escudo';
  bonus: number;
  /** Limite de Destreza. */
  cap: number | null;
  /** Força que tira as penalidades. */
  strength: number;
  check: number;
  speed: number;
  hardness: number;
  hp: number;
}
export function wearArmor(values: SheetValues, armor: ArmorData): Changes {
  if (armor.type === 'escudo') {
    return {
      escudo_ca: armor.bonus,
      escudo_dureza: armor.hardness,
      escudo_pv: { current: armor.hp, max: armor.hp },
    };
  }
  const strong = armor.strength > 0 && numberOf(values, 'for') >= armor.strength;
  return {
    pen_armadura: strong ? 0 : armor.check,
    pen_deslocamento: Math.max(0, armor.speed - (strong ? 1.5 : 0)),
    armadura: armor.name,
    armadura_tipo: armor.type,
    bonus_armadura: armor.bonus,
    limite_des: armor.cap ?? 10,
    prof_armadura: RANKS[rankOf(values, armor.type)],
  };
}
