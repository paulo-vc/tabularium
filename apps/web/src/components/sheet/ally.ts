/** Quem anda com o personagem e o ajuda enquanto está junto. */
export interface Ally {
  id: string;
  name: string;
  text: string;
  /** O que ganha na ficha, pelo id. Vazio: só companhia. */
  gives: string;
  amount: number;
  near: boolean;
}
export const ALLIES_MAX = 12;
export const AMOUNT_MAX = 5;
export const NEW_ALLY = { name: '', text: '', gives: '', amount: 1, near: true } as const;

/** Os grupos do que um aliado pode dar. */
export type AllyGives = readonly (readonly [string, readonly (readonly [string, string])[]])[];
