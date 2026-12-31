/* O que o app entrega à ficha e à mesa de Quem Narra. */
import type { ReactNode } from 'react';
import type { CenaNoPalco, Criado, DaMesa, Ficha, Jogada, Mesa, Rolagem } from './tipos';

/** O palco que Quem Narra mostra. */
export interface PalcoDaFicha {
  cena: CenaNoPalco;
  /** Qual ficha é a desta pessoa. */
  eu: string;
  joga: (jogada: Jogada) => void;
  /** Termina a vez dela. */
  passa?: () => void;
}
export interface PonteDaFicha {
  aoRolar?: ((rolagem: Rolagem) => void) | undefined;
  /** Fecha a mesa de dados do app, que cobriria os alvos no palco. */
  fechaDados?: (() => void) | undefined;
  voltar?: ReactNode;
  ferramentas?: ReactNode;
  menu?: ReactNode;
  /** Na aba Notas: as anotações do app. */
  notas?: ReactNode;
  /** O nome que a pessoa já deu à ficha no app. */
  nome: string;
  /** A ficha guardada. Sem ela, abre a escolha: o guia ou a folha em branco. */
  ficha: Ficha | null;
  aoMudar: (ficha: Ficha) => void;
  palco?: PalcoDaFicha | undefined;
}

export interface PonteDaMesa {
  aoRolar?: ((rolagem: Rolagem) => void) | undefined;
  /** Fecha a mesa de dados do app, que cobriria os alvos no palco. */
  fechaDados?: (() => void) | undefined;
  criado: Criado;
  aoCriar: (criado: Criado) => void;
  mesa: Mesa;
  aoMudarMesa: (mesa: Mesa) => void;
  /** As fichas de quem está jogando agora. */
  fichas: DaMesa[];
  aoMudarFicha: (id: string, ficha: Ficha) => void;
  /** De quem está online e com a ficha pronta: esses escolhem onde recebem os golpes. */
  escolhem?: readonly string[];
  /** As fichas deste aparelho que podem entrar na cena, como cópia. */
  guardadas?: DaMesa[];
  /** A mesa está em sessão: a ordem pode ir para a tela de quem joga. */
  mostravel?: boolean;
  /** A parte que abre primeiro. */
  inicio?: 'am' | 'ce';
}
