import type { PrimitiveValue, SheetValues } from '@tabula/domain';
import { useEffect, useState } from 'react';
import { creationsOf, type ArmorData, type FeatKind } from './rules';

/**
 * O livro da ficha: nomes e números, um por linha ("nome|em inglês|nível|…"). É grande, então só
 * é baixado quando uma lista abre.
 */
interface Entry {
  name: string;
  /** O nome em inglês: a busca também o encontra. */
  en: string;
  level: number;
  /** Criado pela pessoa. */
  own?: true;
}
export interface FeatEntry extends Entry {
  kind: FeatKind;
  actions: string;
  traits: string[];
  needs: string;
  /** O que faz, num talento criado. */
  text?: string;
}
export interface SpellEntry extends Entry {
  actions: string;
  traditions: string;
  focus: boolean;
  traits: string[];
  range: string;
  area: string;
  target: string;
  defense: string;
  duration: string;
  text: string;
}
export interface WeaponEntry extends Entry {
  category: 'desarmado' | 'simples' | 'marcial' | 'avancada';
  die: string;
  damage: string;
  range: string;
  traits: string[];
  bulk: number;
  price: string;
}
export interface ArmorEntry extends Entry, Omit<ArmorData, 'name'> {
  bulk: number;
  price: string;
}
export interface GearEntry extends Entry {
  kind: string;
  bulk: number;
  price: string;
  /** O que faz, num item criado. */
  text?: string;
}
export interface Book {
  talentos: FeatEntry;
  magias: SpellEntry;
  armas: WeaponEntry;
  armaduras: ArmorEntry;
  itens: GearEntry;
}

const rows = (file: { default: unknown }) =>
  (file.default as string[]).map((line) => {
    const cells = line.split('|');
    return (index: number) => cells[index] ?? '';
  });
const words = (text: string) => (text ? text.split(', ') : []);

const LOADERS: { [K in keyof Book]: () => Promise<Book[K][]> } = {
  talentos: async () =>
    rows(await import('./livro/talentos.json')).map((at) => ({
      name: at(0),
      en: at(1),
      level: Number(at(2)),
      kind: at(3) as FeatKind,
      actions: at(4),
      traits: words(at(5)),
      needs: at(6),
    })),
  magias: async () =>
    rows(await import('./livro/magias.json')).map((at) => ({
      name: at(0),
      en: at(1),
      level: Number(at(2)),
      actions: at(3),
      traditions: at(4),
      focus: at(5) === 'f',
      traits: words(at(6)),
      range: at(7),
      area: at(8),
      target: at(9),
      defense: at(10),
      duration: at(11),
      text: at(12).replaceAll(' ¶ ', '\n'),
    })),
  armas: async () =>
    rows(await import('./livro/armas.json')).map((at) => ({
      name: at(0),
      en: at(1),
      level: 0,
      category: at(2) as WeaponEntry['category'],
      die: at(3),
      damage: at(4),
      range: at(5),
      traits: words(at(6)),
      bulk: Number(at(7)),
      price: at(8),
    })),
  armaduras: async () =>
    rows(await import('./livro/armaduras.json')).map((at) => ({
      name: at(0),
      en: at(1),
      level: 0,
      type: at(2) as ArmorEntry['type'],
      bonus: Number(at(3)),
      cap: at(4) === '' ? null : Number(at(4)),
      check: Math.abs(Number(at(5))),
      speed: Number(at(6)),
      strength: Number(at(7)),
      hardness: Number(at(8)),
      hp: Number(at(9)),
      bulk: Number(at(10)),
      price: at(11),
    })),
  itens: async () =>
    rows(await import('./livro/itens.json')).map((at) => ({
      name: at(0),
      en: at(1),
      level: Number(at(2)),
      kind: at(3),
      bulk: Number(at(4)),
      price: at(5),
    })),
};
const loaded: { [K in keyof Book]?: Promise<Book[K][]> } = {};
export function loadBook<K extends keyof Book>(list: K): Promise<Book[K][]> {
  const cache = loaded as Record<K, Promise<Book[K][]> | undefined>;
  return (cache[list] ??= LOADERS[list]().catch((error: unknown) => {
    // Sem rede na primeira vez: a próxima abertura tenta de novo.
    cache[list] = undefined;
    throw error;
  }));
}
/** A lista, `null` enquanto chega, ou "erro". */
export function useBook<K extends keyof Book>(list: K): Book[K][] | null | 'erro' {
  const [entries, setEntries] = useState<Book[K][] | null | 'erro'>(null);
  useEffect(() => {
    let alive = true;
    loadBook(list).then(
      (all) => alive && setEntries(all),
      () => alive && setEntries('erro'),
    );
    return () => {
      alive = false;
    };
  }, [list]);
  return entries;
}

type OwnList = 'talentos' | 'magias' | 'armas' | 'itens';
/** Com o que preencher uma criação que veio de outra versão. */
export const BLANK_ENTRIES: { [K in OwnList]: Book[K] } = {
  talentos: {
    name: '',
    en: '',
    level: 1,
    kind: 'classe',
    actions: '',
    traits: [],
    needs: '',
    text: '',
    own: true,
  },
  magias: {
    name: '',
    en: '',
    level: 0,
    actions: '2',
    traditions: '',
    focus: false,
    traits: [],
    range: '',
    area: '',
    target: '',
    defense: '',
    duration: '',
    text: '',
    own: true,
  },
  armas: {
    name: '',
    en: '',
    level: 0,
    category: 'simples',
    die: '1d6',
    damage: 'cortante',
    range: '',
    traits: [],
    bulk: 1,
    price: '',
    own: true,
  },
  itens: { name: '', en: '', level: 0, kind: 'equipamento', bulk: 0, price: '', own: true },
};
/** O que a pessoa criou para uma lista do livro. */
export const ownEntries = <K extends OwnList>(values: SheetValues, list: K): Book[K][] =>
  creationsOf(values)[list].map((one) => ({
    ...(BLANK_ENTRIES[list] as Book[K]),
    ...(one as Partial<Book[K]>),
  }));

export const TRADITION_LETTERS: Record<string, string> = {
  arcana: 'a',
  divina: 'd',
  ocultista: 'o',
  primal: 'p',
};

/** "2" → "2 ações", "r" → "reação". Tempos por extenso ("10 minutos") ficam como estão. */
export function actionText(actions: string): string {
  if (actions === '1') return '1 ação';
  if (/^\d(-\d)?$/.test(actions)) return `${actions.replace('-', ' a ')} ações`;
  if (actions === 'r') return 'reação';
  if (actions === 'l') return 'ação livre';
  return actions;
}

// ---------- Do livro para a ficha ----------

type Values = Record<string, PrimitiveValue>;
export const featItem = (feat: FeatEntry, level: number, kind: FeatKind): Values => ({
  nome: feat.name,
  tipo: kind,
  nivel: level,
  acoes: actionText(feat.actions),
  descricao: [feat.needs && `Pré-requisitos: ${feat.needs}.`, feat.text].filter(Boolean).join('\n'),
});
const spellDamage = (text: string) => /\d+d\d+(?:\s?\+\s?\d+)?/.exec(text)?.[0] ?? '';
export const spellItem = (spell: SpellEntry, prepared: boolean): Values => ({
  nome: spell.name,
  nivel: spell.level,
  preparada: prepared,
  acoes: actionText(spell.actions),
  alcance: spell.range,
  area: spell.area,
  alvo: spell.target,
  defesa: spell.defense,
  duracao: spell.duration,
  dano: spellDamage(spell.text),
  tracos: spell.traits.join(', '),
  foco: spell.focus,
  usada: false,
  descricao: spell.text,
});
export function weaponItem(weapon: WeaponEntry, strength: number, dexterity: number): Values {
  const has = (trait: string) => weapon.traits.some((entry) => entry.startsWith(trait));
  const ranged = weapon.range !== '';
  const light = has('acuidade') && dexterity > strength;
  return {
    nome: weapon.name,
    auto: true,
    categoria: weapon.category,
    atributo: ranged || light ? 'des' : 'for',
    soma_for: !ranged || has('arremesso') ? 'inteira' : has('propulsivo') ? 'metade' : 'nao',
    dado: weapon.die,
    tipo: weapon.damage,
    tracos: weapon.traits.join(', '),
    alcance: weapon.range,
    potencia: 0,
    golpeadora: 0,
  };
}
export const FIST: Values = {
  nome: 'Soco',
  auto: true,
  categoria: 'desarmado',
  atributo: 'for',
  soma_for: 'inteira',
  dado: '1d4',
  tipo: 'esmagamento',
  tracos: 'ágil, acuidade, não letal, desarmado',
  alcance: '',
  potencia: 0,
  golpeadora: 0,
};
export const gearItem = (gear: { name: string; bulk: number; text?: string }): Values => ({
  nome: gear.name,
  qtd: 1,
  volume: gear.bulk,
  investido: false,
  ...(gear.text && { descricao: gear.text }),
});
