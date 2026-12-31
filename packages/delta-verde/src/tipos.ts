/* O formato da ficha. As chaves são curtas porque é assim que o arquivo JSON dela sempre foi. */
export type Chave = 'for' | 'con' | 'des' | 'int' | 'pod' | 'car';
export type ChaveDaCriatura = 'for' | 'con' | 'des' | 'int' | 'pod';
export type Valores = Record<Chave, number>;
/** Vida, Vontade e Sanidade. */
export type Recurso = 'pv' | 'von' | 'san';
export type Ponto = [number, number];
/** De onde vem o abalo: violência, desamparo ou o antinatural. */
export type Fonte = 'v' | 'd' | 'a';
/** O que se acostuma com o tempo. */
export type Costume = 'vio' | 'des';

/** Numa perícia: bônus de 20 da criação e pontos a mais. `m` é a marca de quem falhou. */
export interface Pontos {
  b: number;
  x: number;
  m?: 1 | undefined;
}

/** Nome, perícia, dano (`DX` é o dano extra), letalidade, alcance, tiros e perfuração. */
export interface ModeloDeArma {
  n: string;
  sk: string;
  d: string;
  le: number;
  al: string;
  mu: number;
  pe: number;
  /** Épocas em que existe. */
  e: string;
}
export interface Arma extends Omit<ModeloDeArma, 'e'> {
  id: string;
  /** Tiros quando está cheia. */
  mm: number;
}

export interface Item {
  id: string;
  n: string;
  x: string;
  /** Proteção. */
  pr: number;
  /** Vestido. */
  eq: boolean;
  /** Quantidade. */
  q: number;
}
/** Nome, proteção, anotação e épocas. */
export type ModeloDeItem = readonly [string, number, string, string];

/** Alguém que segura o agente deste lado. */
export interface Laco {
  id: string;
  n: string;
  x: string;
  v: number;
}

export interface Trauma {
  id: string;
  n: string;
  /** Gatilho, efeito e origem. */
  g: string;
  e: string;
  o: string;
  /** Ativo, em remissão ou superado. */
  st: 'a' | 'r' | 'c';
  /** Tratamentos que deram certo. */
  t: number;
  /** Em episódio. */
  on?: 1 | undefined;
}
/** Nome, gatilho e efeito. */
export type TraumaPronto = readonly [string, string, string];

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
  sis: 'dossie';
  /** Época. */
  amb: string;
  nome: string;
  /** Codinome. */
  cod: string;
  jog: string;
  prof: string;
  /** Para quem trabalha. */
  emp: string;
  idade: string;
  sexo: string;
  nac: string;
  edu: string;
  img: string;
  a: Valores;
  /** O traço de cada atributo, quando a pessoa escreve um. */
  dt: Partial<Record<Chave, string>>;
  pv: number;
  von: number;
  san: number;
  /** Ponto de ruptura. */
  rup: number;
  sk: Record<string, Pontos>;
  /** Perícias escolhidas na profissão. */
  esc: string[];
  /** Perícias a mais. */
  ext: string[];
  /** Adaptação à violência e ao desamparo, de 0 a 3. */
  vio: number;
  des: number;
  /** O que já aconteceu com quem chega quebrado. */
  vet: string;
  lac: Laco[];
  mot: string[];
  trm: Trauma[];
  col: Colapso | null;
  armas: Arma[];
  itens: Item[];
  /** História, por assunto. */
  h: Record<string, string>;
  notas: { id: string; t: string; x: string }[];
  qd: Cartao[];
  tm: Tema;
  /** `d`: crítico e falha crítica com dados iguais. Sem isso, são os cinco níveis. */
  rol?: 'd' | undefined;
}
/** Os campos de texto simples. */
export type CampoDaFicha = 'nome' | 'cod' | 'jog' | 'emp' | 'idade' | 'sexo' | 'nac' | 'edu';

export interface Epoca {
  k: string;
  n: string;
  ano: string;
  f: string;
  /** Cor de fundo (matiz e força), cor dos detalhes, letra e tamanho dela, fundo e figura. */
  h: number;
  s: number;
  ac: string;
  tit: string;
  ts: number;
  fun: string;
  ic: string;
  /** Nomes, sobrenomes e lugares de trabalho para sortear. */
  nm: string[];
  nf: string[];
  sn: string[];
  emp: string[];
  vida: [string, string][];
  /** Ganchos. */
  mis: string[];
  /** Criada na mesa, a partir de uma das prontas. */
  mesa?: number;
  base?: string;
}

export interface Ocupacao {
  n: string;
  e: string;
  x: string;
  /** Laços. */
  l: number;
  /** Perícias fixas. */
  sk: [string, number][];
  /** Quantas escolhe, e entre quais. */
  q: number;
  op: [string, number][];
  /** Criada na mesa. */
  h?: number | undefined;
}

/** Nome, base e descrição. */
export type PericiaCriada = [string, number, string];

export interface Ataque {
  n: string;
  v: number;
  d: string;
  /** Letalidade. */
  le: number;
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

/** O que a pessoa criou: épocas, profissões, perícias, criaturas e temas. */
export interface Criado {
  op: Epoca[];
  pro: Ocupacao[];
  per: PericiaCriada[];
  bi?: Criatura[];
  tem?: { n: string; tm: Tema }[];
}

/** Quem está na cena do mestre. */
export interface NaCena {
  id: string;
  n: string;
  b?: Criatura | undefined;
  pv: number;
  /** A Vontade. */
  pm: number;
  des: number;
  /** O 1d100 da iniciativa, quando a ordem é por teste. */
  tirou?: number | undefined;
  san?: number | undefined;
  ob: string;
  /** A ficha de quem joga: a Vida e a Sanidade são as dela. */
  ficha?: string | undefined;
}
/** A mesa do mestre: a cena, a vez, a rodada e o quadro. */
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
/** A ficha de quem joga, na mesa do mestre. */
export interface DaMesa {
  id: string;
  f: Ficha;
}
export type PoeNaCena = (criatura: Criatura) => void;

/** Uma perícia já somada. */
export interface Pericia {
  k: string;
  /** Base, e o que a profissão dá. */
  b: number;
  pro: number;
  /** Bônus de 20, pontos do passado e pontos a mais. */
  bo: number;
  ex: number;
  x: number;
  m: boolean;
  t: number;
}

export interface Alvo {
  n: string;
  /** O valor a tirar, ou menos. */
  k: number;
  /** A perícia que ganha a marca quando falha. */
  per?: string | undefined;
  /** Quem está esgotado rola isto sem o −20. */
  livre?: boolean;
  /** Sem ajuste nenhum. */
  puro?: boolean;
  dano?: { f: string; le: number } | undefined;
  fim?: (nivel: number, saiu: number) => void;
}
export interface Rolada {
  t: number;
  x: string;
  ds: Saida[];
}
export interface Resultado {
  id: number;
  t: Alvo;
  r: number;
  /** O valor com o ajuste, e o ajuste. */
  k: number;
  m: number;
  /** Uma rolagem solta, sem teste. */
  sol?: { t: string | number; x: string };
  /** O dano; `morre` quando a letalidade pegou. */
  dn?: { t: number; x: string; morre: boolean };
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
