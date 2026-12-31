/* O que o app entrega à ficha e à mesa do Guardião. */
import type { ReactNode } from 'react';
import type { Criado, DaMesa, Ficha, Mesa, Rolagem } from './tipos';

interface Comum {
  /** O que a pessoa criou, neste aparelho. */
  criado: Criado;
  aoCriar: (criado: Criado) => void;
  aoRolar?: ((rolagem: Rolagem) => void) | undefined;
}

export interface PonteDaFicha extends Comum {
  voltar?: ReactNode;
  ferramentas?: ReactNode;
  menu?: ReactNode;
  /** No fim da História: as anotações do app. */
  notas?: ReactNode;
  /** O nome que a pessoa já deu à ficha no app. */
  nome: string;
  /** A ficha guardada. Sem ela, abre a escolha da época e o criador. */
  ficha: Ficha | null;
  /** As criações que vieram com a ficha. */
  daFicha: Criado;
  /** `criado` traz tudo o que ela pode usar. */
  aoMudar: (ficha: Ficha, criado: Criado) => void;
}

export interface PonteDoGuardiao extends Comum {
  mesa: Mesa;
  aoMudarMesa: (mesa: Mesa) => void;
  /** As fichas de quem está jogando agora. */
  fichas: DaMesa[];
  aoMudarFicha: (id: string, ficha: Ficha) => void;
  /** A mesa está em sessão: a ordem pode ir para a tela de quem joga. */
  mostravel?: boolean;
  /** A parte que abre primeiro. */
  inicio?: 'bi' | 'ce' | 'qd' | 'co';
}
