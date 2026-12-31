import { createContext, useContext, type ReactNode } from 'react';
import type { Homebrew, Library } from './book';
import type { Character } from './character';
import type { Look } from './look';
import type { Sheet } from './rules';

export type Tab = 'ficha' | 'combate' | 'magias' | 'itens' | 'poderes' | 'historia' | 'codice';

export type TurnPart = 'acao' | 'bonus' | 'reacao';
export interface Question {
  title: string;
  message?: string;
  confirm: string;
  danger?: boolean;
}
export interface DndSheet {
  character: Character;
  sheet: Sheet;
  library: Library;
  homebrew: Homebrew;
  name: string;
  /** Sem ele (o Mestre vendo a ficha de um jogador), o nome e o retrato ficam só para ver. */
  rename?: ((name: string) => void) | undefined;
  /** O retrato, ou o desenho da classe. */
  portrait: ReactNode;
  portraitPicker: ReactNode;
  notes: ReactNode;
  look: Look;
  /**
   * Muda uma cópia do personagem e grava o que mudou. Mudanças seguidas com o mesmo nome se
   * desfazem de uma vez.
   */
  update: (
    label: string,
    /** `library` já tem o que acabou de ser criado. */
    change: (character: Character, library: Library) => Character | undefined,
  ) => void;
  setHomebrew: (change: (homebrew: Homebrew) => Homebrew) => void;
  open: (dialog: ReactNode) => void;
  /** Abre por cima da janela atual, que continua onde estava. */
  openOver: (dialog: ReactNode) => void;
  close: () => void;
  /** Abre onde se resolve algo: uma aba, uma parte do códice (`codice:magias`) ou uma escolha. */
  go: (target: string) => void;
  say: (text: string) => void;
  ask: (question: Question) => Promise<boolean>;
  newId: () => string;
  /** Rola a iniciativa; numa mesa ao vivo, ela entra na ordem do Mestre. */
  rollInitiative: () => void;
  /** Marca no turno o que foi gasto. Fora da própria vez, conta como a reação. */
  spend: (what: TurnPart) => void;
}
export const DndContext = createContext<DndSheet | null>(null);
export function useDnd(): DndSheet {
  const context = useContext(DndContext);
  if (!context) throw new Error('Fora da ficha de D&D');
  return context;
}

export interface DamageRoll {
  name?: string;
  expression: string;
  type?: string;
  /** Dados a mais no crítico. */
  extraDice?: number;
}
export interface Rolls {
  /** Desligado: a mesa usa dados de verdade, e os números não rolam. */
  on: boolean;
  check: (
    label: string,
    bonus: number,
    options?: {
      disadvantage?: boolean | undefined;
      /** Por que tem desvantagem, ou o que lembrar. */
      why?: string | undefined;
      damages?: DamageRoll[] | undefined;
      /** O menor d20 que é crítico. */
      crit?: number | undefined;
    },
  ) => void;
  roll: (
    label: string,
    expression: string,
    options?: {
      critical?: boolean;
      extraDice?: number | undefined;
      type?: string | undefined;
      then?: (total: number) => void;
    },
  ) => void;
}
export const RollsContext = createContext<Rolls>({
  on: false,
  check: () => undefined,
  roll: () => undefined,
});
export const useRolls = () => useContext(RollsContext);
