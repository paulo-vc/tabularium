import type { DuelAction, DuelSide, DuelView, Portrait } from '@tabula/domain';
import { createContext, useContext, type ReactNode } from 'react';
import type { Homebrew, Library } from './book';
import type { DuelState } from './duel';
import type { Look } from './look';
import type { Character, Check, Sheet } from './rules';

export type Tab = 'ficha' | 'montaria' | 'catalogo' | 'duelo' | 'bando' | 'historia' | 'criacoes';
export type TurnPart = 'acao' | 'movimento';

export interface Question {
  title: string;
  message?: string;
  confirm: string;
}
/** O turno, na mesa ou só nesta tela. */
export interface Turn {
  spent: readonly number[];
  toggle: (slot: number) => void;
  /** O que a mesa diz do combate, ou vazio fora dele. */
  says: string;
  /** Falta puxar a carta para entrar na ordem. */
  waiting: boolean;
  /** Termina a vez, na mesa; fora dela, começa outra. */
  next?: { label: string; go: () => void } | undefined;
}
export interface LiveDuelPlace {
  view: DuelView | null;
  /** O lado desta ficha, ou `null` para quem assiste. */
  mine: DuelSide | null;
  act: (action: DuelAction) => void;
  /** O tiro deste duelo já foi riscado na ficha. */
  settled: boolean;
  settle: () => void;
}
export interface SacramentoContext {
  character: Character;
  sheet: Sheet;
  library: Library;
  homebrew: Homebrew;
  name: string;
  /** Sem ele (o Mestre vendo a ficha de um jogador), o nome e o retrato ficam só para ver. */
  rename?: ((name: string) => void) | undefined;
  portrait: Portrait | undefined;
  portraitPicker: ReactNode;
  notes: ReactNode;
  look: Look;
  /** Muda uma cópia do personagem e grava o que mudou. */
  update: (
    label: string,
    /** `library` já tem o que acabou de ser criado. */
    change: (character: Character, library: Library) => void,
  ) => void;
  setHomebrew: (change: (homebrew: Homebrew) => Homebrew) => void;
  open: (dialog: ReactNode) => void;
  /** Abre por cima da janela atual, que continua onde estava. */
  openOver: (dialog: ReactNode) => void;
  close: () => void;
  go: (tab: Tab) => void;
  say: (text: string) => void;
  ask: (question: Question) => Promise<boolean>;
  newId: () => string;
  turn: Turn;
  spend: (what: TurnPart, count?: number) => void;
  /** A carta (ou o último lugar) entra na ordem do Mestre, se há combate. */
  /** Leva a carta para a ordem da mesa; `spent`, gasta por um bônus. */
  sendCard: (card: string, spent?: boolean) => void;
  /** As cartas que os outros já têm. */
  taken: readonly string[];
  /** A carta que a mesa tem desta ficha difere da que está na mão. */
  canSend: boolean;
  duel: DuelState | null;
  setDuel: (duel: DuelState | null) => void;
  /** O duelo da mesa ao vivo, com o Mestre ou outro jogador. */
  live: LiveDuelPlace | null;
  /** A campanha desta ficha, dona do bando. */
  campaignId: string | undefined;
}
export const SacContext = createContext<SacramentoContext | null>(null);
export function useSac(): SacramentoContext {
  const context = useContext(SacContext);
  if (!context) throw new Error('Fora da ficha de Sacramento');
  return context;
}

export interface Rolls {
  /** Desligado: a mesa usa dados de verdade, e os números não rolam. */
  on: boolean;
  /** `damage` aparece junto de um ataque: "1 Vida". */
  check: (check: Check, damage?: string) => void;
  roll: (label: string, expression: string, then: (total: number) => string) => void;
}
export const RollsContext = createContext<Rolls>({
  on: false,
  check: () => undefined,
  roll: () => undefined,
});
export const useRolls = () => useContext(RollsContext);
