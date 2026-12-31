/* O formato da ficha. As chaves são curtas porque é assim que o arquivo JSON dela sempre foi. */
export type Chave = 'for' | 'con' | 'tam' | 'des' | 'apa' | 'edu' | 'int' | 'pod';
export type ChaveDaCriatura = 'for' | 'con' | 'tam' | 'des' | 'int' | 'pod';
export type Valores = Record<Chave, number>;
export type Recurso = 'pv' | 'san' | 'pm' | 'sorte';
export type Ponto = [number, number];

/** Pontos numa perícia: da ocupação, de interesse e extra. `m` é a marca de evolução. */
export interface Pontos {
  o: number;
  p: number;
  x: number;
  m?: 1 | undefined;
}

export interface Arma {
  id: string;
  n: string;
  /** A perícia usada. */
  sk: string;
  /** O dano; `DX` é o dano extra. */
  d: string;
  /** Alcance. */
  al: string;
  /** Ataques por rodada. */
  at: string;
  /** Munição agora e máxima. */
  mu: number;
  mm: number;
  /** Trava a partir deste número. */
  df: number;
  /** Perfura. */
  im: boolean;
  /** Espaços. */
  s: number;
  eq: boolean;
}
export interface ModeloDeArma {
  n: string;
  sk: string;
  d: string;
  al: string;
  at: string;
  mu: number;
  df: number;
  im: number | undefined;
  s: number;
  /** Épocas em que existe. */
  e: string;
}

export interface Item {
  id: string;
  n: string;
  /** Quantidade. */
  q: number;
  x: string;
  /** Espaços que ocupa. */
  s: number;
  /** Carga que dá a mais. */
  bo: number;
  /** Proteção e o desgaste dela. */
  pr: number;
  dg: number;
  /** Dado ao usar. */
  fx: string;
  eq: boolean;
}
/** Nome, espaços, carga a mais, proteção, dado ao usar e épocas. */
export type ModeloDeItem = [string, number, number, number, string, string];

export interface Trauma {
  id: string;
  n: string;
  /** Gatilho, efeito e origem. */
  g: string;
  e: string;
  o: string;
  /** Ativo, em remissão ou superado. */
  st: 'a' | 'r' | 'c';
  /** Tratamentos. */
  t: number;
  /** O gatilho apareceu e a pessoa não aguentou. */
  on?: 1 | undefined;
}
/** Nome, gatilho e efeito. */
export type TraumaPronto = [string, string, string];

export interface Colapso {
  n: string;
  x: string;
  q: number;
  /** Rodadas ou horas. */
  u: string;
}

/** Um cartão do quadro de investigação. */
export interface Cartao {
  id: string;
  t: string;
  n: string;
  x: string;
  px: number;
  py: number;
  /** Ids dos cartões ligados por barbante. */
  l: string[];
  img?: string | undefined;
  ok?: boolean;
}
export type MudaQuadro = (muda: (cartoes: Cartao[]) => Cartao[]) => void;

/** O que a pessoa mudou na aparência. */
export interface Tema {
  h?: number;
  s?: number;
  op?: number;
  cl?: number;
  tam?: number;
  cr?: number;
  ac?: string;
  ft?: string;
  fb?: string;
  fun?: string;
  /** Imagem de fundo da pessoa. */
  fi?: string;
  ic?: 'li';
  sk?: string;
  mol?: string;
  den?: string;
  ba?: string;
  ord?: string[];
  esc?: string[];
  det?: string[];
  car?: string;
}

export interface Ficha {
  v: 1;
  sis: 'coc';
  /** Época. */
  amb: string;
  nome: string;
  jog: string;
  oc: string;
  idade: number;
  sexo: string;
  res: string;
  nas: string;
  img: string;
  a: Valores;
  pv: number;
  san: number;
  pm: number;
  sorte: number;
  /** A Sanidade no começo do dia. */
  dia: number;
  /** Condições marcadas. */
  fl: Record<string, boolean>;
  sk: Record<string, Pontos>;
  /** Perícias a mais. */
  ext: string[];
  /** Perícias escolhidas para a ocupação. */
  esc: string[];
  /** A característica que conta nos pontos da ocupação, quando há mais de uma. */
  f: string;
  armas: Arma[];
  itens: Item[];
  din: { cx: number | null; pa: number | null; gd: number | null; x: string };
  /** História, por assunto; `ch` é a conexão-chave. */
  h: Record<string, string>;
  ch: string;
  trm: Trauma[];
  col: Colapso | null;
  notas: { id: string; t: string; x: string }[];
  fei: { id: string; n: string; c: string; x: string }[];
  tal: string[];
  /** Ajustes nos máximos. */
  adj: Record<string, number>;
  op: { pulp: boolean; slots: boolean; gs: boolean };
  tm: Tema;
  qd: Cartao[];
}

export interface Epoca {
  k: string;
  n: string;
  ano: string;
  f: string;
  /** Cor de fundo (matiz e força), cor dos detalhes, letra e tamanho dela, figura. */
  h: number;
  s: number;
  ac: string;
  tit: string;
  ts: number;
  ic: string;
  /** Moeda: símbolo, valor (1 é o dólar de 1920) e se o símbolo vem depois. */
  mo: { s: string; m: number; d?: number };
  /** Perícias que não existem e as que entram. */
  tira: string[];
  poe: [string, number][];
  al?: Record<string, string>;
  troca?: Record<string, string>;
  ex?: [string, number][];
  loc: string[];
  nm: string[];
  nf: string[];
  sn: string[];
  vida: [string, string][];
  gan: string[];
  /** Criada na mesa, a partir de uma das prontas. */
  mesa?: number;
  base?: string;
}

export interface Ocupacao {
  n: string;
  e: string;
  sk: string[];
  /** Perícias sociais e livres à escolha. */
  so: number;
  li: number;
  /** Nível de Crédito mínimo e máximo. */
  cr: [number, number];
  f: string;
  x: string;
  /** Criada na mesa. */
  h?: number;
}

/** Nome, base e descrição. */
export type PericiaCriada = [string, number, string];

export interface Ataque {
  n: string;
  v: number;
  d: string;
  x?: string | undefined;
}
export interface Criatura {
  id: string;
  n: string;
  g: string;
  e: string;
  ic: string;
  x: string;
  fr: string;
  a: Record<ChaveDaCriatura, number>;
  mov: string;
  arm: number;
  ax: string;
  san: string;
  sk: [string, number][];
  at: Ataque[];
  ab: [string, string][];
  img?: string | undefined;
  meu?: number;
}

/** O que a pessoa criou: épocas, ocupações, perícias, criaturas e temas. */
export interface Criado {
  amb: Epoca[];
  oc: Ocupacao[];
  per?: PericiaCriada[];
  bi?: Criatura[];
  tem?: { n: string; tm: Tema }[];
}

/** Quem está na cena do Guardião. */
export interface NaCena {
  id: string;
  n: string;
  b?: Criatura | undefined;
  pv: number;
  pm: number;
  des: number;
  /** O 1d100 da iniciativa, quando a ordem é por teste. */
  tirou?: number | undefined;
  san?: number | undefined;
  ob: string;
  /** A ficha de quem joga: a Vida e a Sanidade são as dela. */
  ficha?: string | undefined;
}
/** A mesa do Guardião: a cena, a vez, a rodada e o quadro. */
export interface Mesa {
  ps: NaCena[];
  vez: number;
  rod: number;
  qd: Cartao[];
  /** Como sai a ordem: quem tem mais DES (o comum), ou um teste de DES. */
  ini?: 'des' | 'teste' | undefined;
  /** Os jogadores veem a ordem da cena. */
  vis?: boolean;
}
export type MudaMesa = (muda: (antes: Mesa) => Mesa) => void;
/** A ficha de quem joga, na mesa do Guardião. */
export interface DaMesa {
  id: string;
  f: Ficha;
}
export type PoeNaCena = (criatura: Criatura) => void;

/** Uma perícia já somada. */
export interface Pericia extends Pontos {
  k: string;
  b: number;
  t: number;
  oc: boolean;
}

export interface Alvo {
  n: string;
  /** O valor a tirar, ou menos. */
  k: number;
  /** A perícia que ganha a marca. */
  per?: string | undefined;
  /** Não força, não gasta Sorte e ignora o gatilho de trauma. */
  livre?: boolean;
  dano?: { f: string; im: boolean; n: string } | undefined;
  df?: number | undefined;
  fim?: (nivel: number, saiu: number) => void;
}
export interface Rolada {
  t: number;
  x: string;
  ds: { faces: number; valor: number }[];
}
export interface Resultado {
  id: number;
  t: Alvo;
  r: number;
  ds: number[];
  bp: number;
  forc?: boolean;
  /** Sorte gasta. */
  gs: number;
  sol?: Rolada;
  dn?: Rolada & { q: string };
}

export interface Pedido {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
}

export interface Rolagem {
  titulo: string;
  /** Os dados que contaram, e o que caiu em cada um. */
  dados: Saida[];
  /** O que se soma a eles. */
  soma: number;
}
export interface Saida {
  faces: number;
  valor: number;
}
