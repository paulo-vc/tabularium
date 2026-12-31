/* O que o app vê da ficha. */
import type { ReactNode } from 'react';
import type { PonteDaFicha, PonteDoGuardiao } from './src/ponte';
import type { Criado, Epoca, Ficha, Mesa, NaCena } from './src/tipos';

export type { Criado, DaMesa, Ficha, Mesa } from './src/tipos';
export interface Guardada {
  ficha: Ficha;
  /** As criações que ela usa. */
  mesa: Criado;
}
export interface Arquivo {
  fichas: Guardada[];
  criado: Criado;
  guardiao: Mesa | null;
}
/** As contas da ficha que o app também mostra. */
export interface Contas {
  amb: Epoca;
  /** As perícias, pelo nome. */
  P: Partial<Record<string, { t: number }>>;
  pvM: number;
  sanM: number;
  pmM: number;
  mov: number;
  /** O dano extra e o Corpo. */
  dx: readonly [string, number];
}
export declare const NADA_CRIADO: Criado;
export declare function FolhaDeCthulhu(props: { ponte: PonteDaFicha }): ReactNode;
export declare function GuardiaoDeCthulhu(props: { ponte: PonteDoGuardiao }): ReactNode;
export declare function doTexto(escrito: string, retrato: string): Guardada | null;
export declare function emTexto(ficha: Ficha, criado: Criado): string;
export declare function juntaCriado(meu: Criado, outro: Criado): Criado;
export declare function leArquivo(escrito: string): Arquivo | null;
export declare function leCriado(valor: unknown): Criado;
export declare function leMesa(valor: unknown): Mesa;
/** Quem está na cena, na ordem em que age. */
export declare function ordemDaMesa(mesa: Mesa): NaCena[];
/** O nível do teste de iniciativa, de 0 a 4. */
export declare function nivelNaCena(pessoa: NaCena): number | null;
export declare const NOMES_DO_NIVEL: readonly string[];
export declare function deriva(ficha: Ficha, criado: Criado): Contas;
export declare function fichaNova(epoca?: string): Ficha;
