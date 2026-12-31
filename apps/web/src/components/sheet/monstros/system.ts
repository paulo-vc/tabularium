import type { Creature, SystemTemplate } from '@tabula/domain';
import type { ComponentType, ReactNode } from 'react';
import type { GlyphName } from './parts';
import type { People } from './person';
import type { Theme } from './themes';

/** O pedido ao gerador. O que vem vazio é sorteado. */
export interface Wish {
  id: string;
  level: number;
  kind: string;
  role: string;
  name: string;
}
export interface Role {
  id: string;
  name: string;
  text: string;
}
export interface Group {
  players: number;
  /** Só para sistemas em que o nível do grupo conta. */
  level: number;
}
export type Version = 'normal' | 'elite' | 'fraco';

export interface EditorProps {
  creature: Creature;
  /** Troca a criatura inteira. `key` igual à anterior junta as mudanças num Desfazer só. */
  onChange: (next: Creature, key: string) => void;
  /** Avisa que os números foram refeitos. */
  say: (text: string) => void;
  /** Mais botões ao lado de Refazer números. */
  extra: ReactNode;
}

export interface Noun {
  one: string;
  many: string;
}
export const MONSTER: Noun = { one: 'monstro', many: 'monstros' };

/** O que cada jogo diz à área de monstros. */
export interface MonsterSystem {
  id: string;
  label: string;
  themes: readonly Theme[];
  /** A letra dos títulos. */
  letter?: 'painel' | 'cartaz';
  /** Como o jogo chama quem o Mestre cria, onde não são monstros. */
  /** O desenho da galeria vazia. */
  empty?: GlyphName;
  noun?: Noun;
  credits: string;
  /** Como o gerador funciona, em uma ou duas frases. */
  about: string;
  levelLabel: string;
  levels: readonly (readonly [number, string])[];
  kinds: readonly (readonly [string, GlyphName])[];
  roles: readonly Role[];

  levelOf: (creature: Creature) => number;
  kindOf: (creature: Creature) => string;
  glyphOf?: (creature: Creature) => GlyphName | undefined;
  /** "Nível 3", na capa. */
  badge: (level: number) => string;
  /** "CA 19, 45 PV". */
  summary: (creature: Creature) => string;
  /** O que vem sob o nome na ficha: "Criatura 3" e as etiquetas. */
  heading: (creature: Creature) => { subtitle: string; tags: readonly string[] };
  Sheet: ComponentType<{ creature: Creature }>;
  Editor: ComponentType<EditorProps>;

  randomName: (kind: string) => string;
  generate: (wish: Wish) => Creature;
  blank: (wish: Wish) => Creature;
  /** Os NPCs, onde a área é de monstros. */
  people?: People;
  /** As versões mais forte e mais fraca, onde o jogo as tem. */
  adjust?: (creature: Creature, version: Version) => Creature;
  /** Um monstro de um arquivo da Eclipse; `null` se não é deste jogo. */
  fromEclipse?: (raw: unknown) => Creature | null;

  encounter: {
    /** O nível do grupo entra na conta. */
    level: boolean;
    grades: readonly string[];
    startGrade: string;
    /** Quanto a criatura pesa para este grupo. */
    weight: (level: number, group: Group) => number;
    /** `count` é quantas criaturas há, onde a multidão pesa. */
    describe: (total: number, group: Group, count: number) => { name: string; text: string };
    draw: (
      pool: readonly { level: number; kind: string; creature: Creature }[],
      grade: string,
      group: Group,
    ) => { creature: Creature; count: number }[];
  };
  /** O nível do grupo que está na mesa. */
  tableLevel: (sheets: readonly { values: Record<string, unknown> }[]) => number;
  /** Quantas cartas a criatura puxa, onde a iniciativa sai do baralho. */
  cards?: (creature: Creature) => number;
  /** A iniciativa que o app rola para a criatura. */
  initiativeDice: (creature: Creature) => string;
  template: SystemTemplate | undefined;
}
