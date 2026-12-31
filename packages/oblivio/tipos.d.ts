/* O que o app vê da ficha. */
import type { ReactNode } from 'react';
import type { PonteDaFicha, PonteDaMesa } from './src/ponte';
import type {
  Ameaca,
  CenaNoPalco,
  Criado,
  Ficha,
  Guardada,
  Jogada,
  Mesa,
  NaCena,
} from './src/tipos';

export type { PalcoDaFicha } from './src/ponte';
export type {
  CenaNoPalco,
  Criado,
  DaMesa,
  Ficha,
  Figurante,
  Jogada,
  Mesa,
  NaCena,
} from './src/tipos';
export interface Arquivo {
  fichas: Ficha[];
  criado: Criado;
  mesa: Mesa | null;
}
/** As contas da ficha que o app também mostra. */
export interface Contas {
  papel: { n: string };
  folego: number;
  dor: number;
  protecao: number;
  coragem: number;
  velocidade: number;
  /** Os Pontos de Estresse sofridos, e quanto o corpo todo aguenta. */
  pe: number;
  total: number;
}
export declare const NADA_CRIADO: Criado;
export declare function fichaNova(): Ficha;
export declare function FolhaDeOblivio(props: { ponte: PonteDaFicha }): ReactNode;
export declare function MesaDeOblivio(props: { ponte: PonteDaMesa }): ReactNode;
export declare function doTexto(escrito: string, retrato: string): Ficha | null;
export declare function emTexto(ficha: Ficha): string;
export declare function juntaCriado(meu: Criado, outro: Criado): Criado;
export declare function leArquivo(escrito: string): Arquivo | null;
export declare function leCriado(valor: unknown): Criado;
export declare function leMesa(valor: unknown): Mesa;
/** Quem está na cena, na ordem em que age. */
export declare function ordemDaMesa(mesa: Mesa): NaCena[];
/** A vez de alguém começa: os PA e a Proteção voltam. */
export declare function comecaVez(mesa: Mesa, id: string, cheia?: (pessoa: NaCena) => number): Mesa;
/** O fim e o começo do turno de uma Persona: as Mazelas, os PA, a luz e o escudo. */
export declare function acabaTurnoSozinho(ficha: Ficha): Ficha;
export declare function comecaTurno(ficha: Ficha): Ficha;
export declare function contas(ficha: Ficha): Contas;
/** A cena no palco, com os números de todos: a de quem joga tem de sair sem os das Ameaças. */
export declare function noPalco(
  mesa: Mesa,
  fichas: readonly Guardada[],
  criadas: readonly Ameaca[],
): CenaNoPalco;
/** O que alguém fez no palco com a Persona dele. */
export declare function jogaNoPalco(
  mesa: Mesa,
  ficha: string,
  jogada: Jogada,
  deQuemJoga?: readonly string[],
  f?: Ficha,
): Mesa;
/** O que a jogada muda nas fichas de quem ela atinge, menos na de quem usou. */
export declare function nasFichas(
  mesa: Mesa,
  jogada: Jogada,
  ficha: string,
  fichas: readonly DaMesa[],
  deQuemJoga?: readonly string[],
): DaMesa[];
