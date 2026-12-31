/* As formas da ficha. As chaves são as do arquivo JSON da ficha avulsa. */
export type Regiao = 'torso' | 'bdir' | 'besq' | 'pdir' | 'pesq';
export type Membro = Exclude<Regiao, 'torso'>;
/** Onde a Persona sofre PE: uma região, ou o equipamento que virou uma. */
export type Parte = Regiao | 'amparo' | 'companhia';
/** Onde o PE cai: numa parte do corpo ou no equipamento carregado, pelo lugar na mochila. */
export type Destino = Parte | `item:${number}`;
/** `fuga` é a Prontidão. */
export type Atributo = 'carne' | 'forca' | 'fuga' | 'determinacao' | 'mente';
export type Zona = 'reduzida' | 'normal' | 'aumentada';

export type Habilidade = readonly [nome: string, texto: string];
export interface Papel {
  k: string;
  n: string;
  /** O limite de Estresse, antes de Carne ou Determinação. */
  lim: number;
  img: string;
  cor: string;
  x: string;
  at: string;
  esp: string[];
  ini: Habilidade;
  nota?: string;
  un: Habilidade[];
}
export interface Conhecimento {
  k: string;
  n: string;
  cor: string;
  x: string;
}
export interface Marca {
  k: string;
  n: string;
  x: string;
}
export interface Equipamento {
  n: string;
  /** Espaços. */
  esp: number;
  st: string;
  ef: string;
  img: string;
}
export interface Modificacao {
  n: string;
  em: string;
  ef: string;
  img: string;
}

export interface Item {
  n: string;
  t: number;
  /** Carregado: não ocupa espaço. */
  eq: boolean;
  ef: string;
  /** O desenho do catálogo, ou a foto da pessoa. */
  img: string;
  /** Durabilidade máxima e atual. */
  dm: number;
  dc: number;
  pros: boolean;
  /** A prótese, ou a arma, que está no lugar deste membro. */
  em?: Membro;
  /** A arma embutida na prótese deste membro. */
  na?: Membro;
  /** Virou uma região do corpo. */
  amparo?: boolean;
  /** O nome no catálogo, para quando a pessoa muda o nome ou a foto. */
  cat?: string;
  /** Usos gastos do consumível, ou ataques desde a última recarga. */
  u?: number;
  /** Quantos iguais há na pilha. */
  q?: number;
  /** As modificações, pelo nome. */
  mods?: string[];
  /** A modificação da Gambiarra, que sai no fim da Cena. */
  ga?: string;
  /** Rodadas de luz que restam. */
  ac?: number;
  /** Escudo em Prontidão: dobra a Proteção até o próximo turno. */
  gu?: boolean;
  /** Falhas Extremas da prótese. */
  fe?: number;
}
export interface Estresse {
  c: number;
  m: number;
  /** 1: perdeu o membro. */
  stage: number;
}
/** O que a pessoa mudou no tema. */
export interface Ajuste {
  /** Letra dos títulos e do texto. */
  ft?: string;
  fb?: string;
  /** Tamanho, em porcentagem. */
  tam?: number;
  /** Sem animação. */
  par?: boolean;
  /** Sem as faixas que correm. */
  fx?: boolean;
  /** Foto de fundo. */
  fun?: string;
}
export interface Ficha {
  nome: string;
  jogador: string;
  papel: string;
  motivacao: string;
  evolucoes: string;
  /** Evoluções que ainda não gastou. */
  evol?: number;
  carne: number;
  forca: number;
  fuga: number;
  determinacao: number;
  mente: number;
  protbonus: number;
  menosreg: string;
  mazoutras: string;
  descricao: string;
  notas: string;
  estresse: Record<Regiao, Estresse>;
  conh: Record<string, boolean>;
  /** O que a pessoa pôs, ou tirou, à mão em cada Conhecimento. */
  conhMais?: Record<string, number>;
  maz: Record<string, boolean>;
  fardos: Record<string, boolean>;
  habsel: Record<string, boolean>;
  pros: Partial<Record<Membro, string>>;
  habil: { n: string; e: string }[];
  /** O que foi escolhido numa Habilidade marcada, pelo nome dela. */
  quais?: Record<string, string>;
  /** A Proteção do equipamento já entra na conta sozinha. */
  equipa?: boolean;
  /** Combate ou tensão: as ações gastam PA. */
  tensao?: boolean;
  /** O PE que curou dos outros nesta Cena. */
  curado?: number;
  /** O que cada Habilidade faz no palco, quando é a pessoa quem diz. */
  noPalco?: Record<string, HabilidadePreparada>;
  /** Quantas vezes a Última Esperança ainda repete. */
  esperanca?: number;
  /** Quantas Feridas, se mais de uma. */
  feridas?: number;
  /** Os usos já gastos de cada Habilidade. */
  usos?: Record<string, number>;
  /** A criatura de Quem Comanda. */
  companhia?: {
    n: string;
    t: string;
    con: string;
    c: number;
    /** O equipamento que ela leva, e quanto de Proteção ele dá. */
    leva?: string;
    prot?: number;
  };
  inv: Item[];
  /** Quantas vezes ficou Fora de Ação. */
  foa: number;
  zona: Zona;
  pa: { c: number; m: number };
  /** Coragem e Velocidade à mão. Vazio: o valor da conta. */
  corOv: number | null;
  velOv: number | null;
  espbonus: number;
  portrait: string;
  /** A imagem de corpo inteiro, no palco. */
  corpo?: string;
  tema: string;
  acc: string;
  aj: Ajuste;
}

/** Uma Habilidade preparada pela pessoa, para usar no palco. */
export interface HabilidadePreparada {
  ef: 'dano' | 'protecao' | 'cura' | 'poe' | 'tira';
  /** Quanto, em dados ou número. */
  d: string;
  pa: number;
  al: string;
  /** O dano passa pela Proteção. */
  direto?: boolean;
  /** A Mazela que põe. */
  maz?: string;
}

export type TipoDeAcao = 'Ação' | 'Reação' | 'Passiva';
export interface AcaoDaAmeaca {
  n: string;
  t: TipoDeAcao;
  /** Quanto PE causa, em dados. */
  d: string;
  /** Alcance, em Casas. */
  al: string;
  /** O Conhecimento que o alvo testa. */
  te: string;
  x: string;
}
export interface Ameaca {
  id: string;
  n: string;
  /** De 1 a 6. */
  g: number;
  tp: string;
  x: string;
  ic: string;
  img?: string;
  /** A imagem de corpo inteiro, no palco. */
  corpo?: string;
  a: Record<Atributo, number>;
  /** Limite de Estresse. */
  lim: number;
  prot: number;
  vel: number;
  pa: number;
  /** A dificuldade dos testes contra ela. */
  dif: Zona;
  /** Quantas regiões tem, e quantas dessas nunca perde. */
  reg?: number;
  intr?: number;
  /** Os Arquétipos, até 2. */
  arq?: string[];
  esp: string[];
  ac: AcaoDaAmeaca[];
  /** Criada na mesa. */
  meu?: boolean;
}
/** Uma Persona guardada na mesa: NPC, ou ficha pronta. */
export interface Guardada {
  id: string;
  f: Ficha;
}
/** O que Quem Narra criou neste aparelho. */
export interface Criado {
  am: Ameaca[];
  fi: Guardada[];
}
export interface NaCena {
  id: string;
  n: string;
  b?: Ameaca | undefined;
  /** A ficha dona, de quem joga ou guardada na mesa. */
  ficha?: string | undefined;
  pe: number;
  lim: number;
  prot: number;
  protM: number;
  /** Proteção a mais, até o fim da Cena. */
  mais?: number;
  pa: number;
  paM: number;
  pront: number;
  vel?: number;
  maz: string[];
  ob: string;
  /** No palco: 0 é o lado das Personas. */
  lado?: Lado;
  /** Caiu, mesmo sem chegar ao limite: o torso encheu. */
  fora?: boolean;
  /** De 1, na frente, a 4. 0: na reserva. */
  lugar?: number;
  /** A imagem olha para o outro lado. */
  vira?: boolean;
  /** O ajuste no palco, em centésimos: o tamanho e quanto sobe do chão. */
  esc?: number | undefined;
  alt?: number | undefined;
  /** A imagem de corpo inteiro só desta cena. */
  corpo?: string;
}
export type Lado = 0 | 1;
/** O que acabou de acontecer no palco. */
export interface Lance {
  n: number;
  de?: string | undefined;
  para?: string | undefined;
  x: string;
  /** O nome do golpe. */
  g?: string | undefined;
  t: 'dano' | 'protecao' | 'cura' | 'nada';
}
/** Um golpe que acertou e espera quem joga dizer onde recebe. */
export interface GolpeNoAr {
  id: string;
  /** Quem atacou, pelo nome. */
  de: string;
  /** O golpe. */
  g: string;
  /** Quem recebe, pelo lugar na cena. */
  para: string;
  pe: number;
  maz: string[];
}
export interface Mesa {
  ps: NaCena[];
  /** Os golpes à espera de quem os recebe. */
  noAr?: GolpeNoAr[];
  vez: number;
  rod: number;
  /** A ordem: Velocidade, Prontidão, ou a fila à mão. */
  ini?: 'fila' | 'pront' | 'vel';
  /** Na vez dela, a Ameaça ataca sozinha. */
  auto?: boolean;
  /** O palco só representa: nada é rolado nem calculado, e o Estresse muda à mão. */
  mao?: boolean;
  /** O cenário do palco: o nome de um, ou uma foto. */
  fundo?: string;
  lance?: Lance | undefined;
  /** Quem joga vê o palco e a ordem. */
  vis?: boolean;
  tema?: string;
}
export type DaMesa = Guardada;

export interface Medida {
  v: number;
  m: number;
}
/** Alguém no palco, como quem olha o vê. */
export interface Figurante {
  id: string;
  n: string;
  lado: Lado;
  lugar: number;
  /** A silhueta: a de uma Ameaça, ou a do Papel. */
  ic: string;
  cor: string;
  /** De corpo inteiro. */
  corpo?: string | undefined;
  /** O retrato, que vai numa moldura. */
  foto?: string | undefined;
  vira?: boolean | undefined;
  esc?: number | undefined;
  alt?: number | undefined;
  /** De quem joga. */
  ficha?: string | undefined;
  /** Sem os números, vale o estado. */
  pe?: Medida | undefined;
  prot?: Medida | undefined;
  pa?: Medida | undefined;
  estado?: { x: string; parte: number } | undefined;
  /** Sem Proteção: o próximo golpe causa PE. */
  aberto: boolean;
  caiu: boolean;
  maz: string[];
}
export interface CenaNoPalco {
  rod: number;
  vez: string | null;
  fundo: string;
  /** Na ordem em que agem. */
  quem: Figurante[];
  noAr?: GolpeNoAr[] | undefined;
  /** Só representação: o Estresse muda à mão. */
  mao?: boolean | undefined;
  lance?: Lance | undefined;
}
/** O que quem joga faz com a Persona dele. */
export type Jogada =
  | { t: 'entrar' }
  | { t: 'sair' }
  /** Já recebeu, na ficha dela, o golpe que esperava. */
  | { t: 'receber'; golpe: string }
  | { t: 'mover'; lugar: number }
  | {
      t: 'ferir';
      para: string;
      prot: number;
      pe: number;
      /** O golpe ou a Habilidade. */
      g?: string | undefined;
      /** O PE entra mesmo com Proteção. */
      direto?: boolean | undefined;
      ariete?: boolean | undefined;
    }
  | { t: 'curar'; para: string[]; pe: number; g: string }
  /** Põe ou tira uma Mazela. */
  | { t: 'marcar'; para: string; k: string; poe: boolean; g: string }
  | { t: 'proteger'; para: string; prot: number; g: string }
  | { t: 'apoiar'; para: string; x: string; g: string };
export interface Saida {
  faces: number;
  valor: number;
}
export interface Rolagem {
  titulo: string;
  dados: Saida[];
  soma: number;
}
export interface Pedido {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
}
