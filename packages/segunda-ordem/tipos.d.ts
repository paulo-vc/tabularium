import type { ReactNode } from 'react';

/** Personagem (`t: 'a'`) ou criatura (`t: 'c'`), no formato da própria ficha. */
export interface Ficha {
  t: 'a' | 'c';
  nome: string;
  pv: number;
  pvM: number;
  pd: number;
  pdM: number;
  imp: number;
  impM: number;
  pa: number;
  pav: boolean;
  img: { u: string; w: number; h: number };
}
export type Vida = Pick<Ficha, 'pv' | 'pvM' | 'pd' | 'pdM' | 'imp' | 'impM' | 'pa' | 'pav'>;

export interface Rolagem {
  titulo: string;
  dados: { faces: number; valor: number }[];
  soma: number;
}

/** O que o app entrega à ficha (ver `src/ponte.ts`). */
export interface Ponte {
  modo: 'ficha' | 'mestre';
  voltar?: ReactNode;
  ferramentas?: ReactNode;
  menu?: ReactNode;
  notas?: ReactNode;
  nome?: string;
  ficha?: Ficha | null;
  aoMudar?: (ficha: Ficha) => void;
  mesa?: { id: string; f: Ficha }[];
  aoMudarMesa?: (id: string, ficha: Ficha) => void;
  /** Só a rodada, para uma coluna estreita ao lado de outra tela. */
  curta?: boolean;
}

export function SegundaOrdem(props: { ponte: Ponte }): ReactNode;
export function ligaMesa(recebe: ((rolagem: Rolagem) => void) | null): void;
export function abaDoMestre(aba: string): void;
/** `antes` é o texto que estava guardado: dele voltam os nomes das artes que faltam aqui. */
export function emTexto(ficha: Ficha, antes?: string): string;
export function doTexto(texto: string, retrato: string, vida: Partial<Vida>): Ficha | null;
/** Troca os nomes de arte (`arte:nome`) pelas imagens do pacote. */
export function cheio(dados: unknown): unknown;
export function leFicha(dados: unknown): Ficha | null;
