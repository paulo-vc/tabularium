/*
 * As Ameaças de exemplo. São ideias da ficha, com nomes e números próprios: não são as do livro.
 */
import { arteDe } from './imagens';
import type { AcaoDaAmeaca, Ameaca, Atributo, Zona } from './tipos';

export const TIPOS_DE_AMEACA = [
  'Bicho',
  'Gente',
  'Morto',
  'Aparição',
  'Coisa',
  'Escuridão',
] as const;
export const GRAUS = [1, 2, 3, 4, 5, 6] as const;
/** A cor de cada Nível, do mais fraco ao pior. */
export const COR_DO_GRAU = [
  '#8a9b6a',
  '#c9b25a',
  '#d9812f',
  '#d4342a',
  '#a8326e',
  '#7b46d1',
] as const;

/** O dano de cada Nível: o do ataque, que ainda soma a Dor, e o de uma habilidade. */
export const DANO_DO_GRAU: readonly (readonly [ataque: string, habilidade: string])[] = [
  ['1d8', '1d6'],
  ['1d12', '1d8'],
  ['2d8', '1d10'],
  ['1d20', '1d12'],
  ['2d12', '2d8'],
  ['2d20', '1d20'],
];
/** Quantos pontos de atributo, quantas regiões e quantas habilidades cabem em cada Nível. */
export const pontosDoGrau = (g: number) => g * 10;
export const maximoDeRegioes = (g: number) => g + 9;
/** Cada região que ela nunca perde, além da primeira, custa uma habilidade. */
export const maximoDeHabilidades = (g: number, intr = 1) => g + 4 - Math.max(1, intr);
export const REGIOES_DA_AMEACA = 5;
const meio = (a: number, b: number) => Math.floor((a + b) / 2);
type Atributos = Record<Atributo, number>;
/** O que sai dos atributos: o limite de Estresse, a Proteção, a Velocidade e a Dor. */
export const aspectosDaAmeaca = (g: number, a: Atributos) => ({
  lim: g * 10 + Math.max(a.carne, a.determinacao),
  prot: meio(a.carne, a.fuga),
  vel: meio(a.fuga, a.determinacao),
  dor: meio(a.forca, a.fuga),
});
/** De quanto em quanto PE ela perde uma região. */
export const limiarDe = ({ lim, reg }: Pick<Ameaca, 'lim' | 'reg'>) =>
  Math.max(1, Math.floor(lim / (reg ?? REGIOES_DA_AMEACA)));
/** Quantas regiões restam, com o PE que já sofreu: são os dados que ela rola ao atacar. */
export const regioesQueRestam = (b: Pick<Ameaca, 'lim' | 'reg' | 'intr'>, pe: number) => {
  const reg = b.reg ?? REGIOES_DA_AMEACA;
  return Math.max(Math.min(reg, b.intr ?? 1), reg - Math.floor(pe / limiarDe(b)));
};

const doGrau = (g: number, dif: Zona) => {
  const atributo = g * 2;
  const a = { carne: atributo, forca: atributo, fuga: atributo, determinacao: atributo, mente: 0 };
  const { dor, ...resto } = aspectosDaAmeaca(g, a);
  return { ...resto, atributo, d: `${DANO_DO_GRAU[g - 1][0]}+${dor}`, dif };
};
/** Números para começar uma Ameaça de cada Nível, com os pontos divididos por igual. */
export const BASE_DO_GRAU: readonly ReturnType<typeof doGrau>[] = [
  doGrau(1, 'reduzida'),
  doGrau(2, 'reduzida'),
  doGrau(3, 'normal'),
  doGrau(4, 'normal'),
  doGrau(5, 'aumentada'),
  doGrau(6, 'aumentada'),
];

/** O jeito de cada Ameaça lutar. Pode ter até 2, e cada um dá uma habilidade. */
export const ARQUETIPOS = [
  [
    'Ardilosa',
    'Foge do confronto e pega de surpresa.',
    'Escorregadia',
    'Até levar o primeiro PE, todo Teste de Combate contra ela é mais difícil.',
  ],
  [
    'Atiradora',
    'Fica atrás e acerta de longe.',
    'De longe',
    'Do lugar 3 para trás na fila dela, os Testes de Combate dela são mais fáceis.',
  ],
  [
    'Catalisadora',
    'Ajuda as outras e atrapalha o grupo.',
    'Combustão',
    'Quando o combate começa, ela e as outras Ameaças ganham 1 de Coragem.',
  ],
  [
    'Comandante',
    'Manda nas outras e cresce perto delas.',
    'Cercada',
    'Quando o combate começa, soma à Proteção o número de aliadas dela na Cena.',
  ],
  [
    'Fracote',
    'Sozinha é pouco. O problema é o bando.',
    'Em bando',
    'Quando o combate começa, todas as Fracotes usam a maior Velocidade entre elas.',
  ],
  [
    'Numérica',
    'Muitas criaturas que agem como uma só.',
    'Por todo lado',
    'A cada nova ordem de turnos, cada Persona sofre 1 PE por Numérica na Cena.',
  ],
  [
    'Resiliente',
    'Aguenta muito e demora a cair.',
    'Aguenta firme',
    'Antes de sofrer PE, pode gastar 1 PA para sofrer 5 a menos.',
  ],
  [
    'Sanguinária',
    'Só quer machucar.',
    'Gosto de sangue',
    'No primeiro dano do turno em alguém, pode gastar 1 PA para causar 5 a mais.',
  ],
] as const;
/** A habilidade que o Arquétipo dá. */
export const habilidadeDoArquetipo = (nome: string): AcaoDaAmeaca[] =>
  ARQUETIPOS.filter(([cada]) => cada === nome).map(([, , n, x]) => passiva(n, x));

const acao = (n: string, d: string, al: string, te: string, x: string): AcaoDaAmeaca => ({
  n,
  t: 'Ação',
  d,
  al,
  te,
  x,
});
const reacao = (n: string, x: string, d = '', al = '', te = ''): AcaoDaAmeaca => ({
  n,
  t: 'Reação',
  d,
  al,
  te,
  x,
});
function passiva(n: string, x: string): AcaoDaAmeaca {
  return { n, t: 'Passiva', d: '', al: '', te: '', x };
}

type Cinco = readonly [
  carne: number,
  forca: number,
  fuga: number,
  determinacao: number,
  mente: number,
];
const ORDEM: readonly Atributo[] = ['carne', 'forca', 'fuga', 'determinacao', 'mente'];
/** Estica a ideia até usar os pontos do Nível. O que sobra vai para o que ela tem de melhor. */
export function comPontos(ideia: Cinco, pontos: number): Atributos {
  const soma = ideia.reduce((total, cada) => total + cada, 0);
  const valores = ideia.map((cada) => Math.floor((cada * pontos) / soma));
  const melhor = ideia.indexOf(Math.max(...ideia));
  valores[melhor] += pontos - valores.reduce((total, cada) => total + cada, 0);
  return Object.fromEntries(ORDEM.map((chave, i) => [chave, valores[i]])) as Atributos;
}
const ameaca = (
  n: string,
  g: number,
  tp: (typeof TIPOS_DE_AMEACA)[number],
  ic: string,
  x: string,
  ideia: Cinco,
  esp: string[],
  ac: AcaoDaAmeaca[],
  muda: Partial<Ameaca> = {},
): Ameaca => {
  const a = comPontos(ideia, pontosDoGrau(g));
  const { lim, prot, vel, dor } = aspectosDaAmeaca(g, a);
  const [ataque, habilidade] = DANO_DO_GRAU[g - 1];
  return {
    id: `x-${n
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z]+/g, '-')}`,
    n,
    g,
    tp,
    ic,
    x,
    a,
    lim,
    prot,
    vel,
    pa: 5,
    dif: BASE_DO_GRAU[g - 1].dif,
    reg: REGIOES_DA_AMEACA,
    intr: 1,
    ...muda,
    esp,
    ac: [
      ...(muda.arq ?? []).flatMap(habilidadeDoArquetipo),
      // `*` é o dano do ataque do Nível, e `!`, o de uma habilidade.
      ...ac.map((cada) => ({
        ...cada,
        d: cada.d.replace('*', `${ataque}+${dor}`).replace('!', habilidade),
      })),
    ],
  };
};

export const AMEACAS: readonly Ameaca[] = [
  ameaca(
    'Rato Cego',
    1,
    'Bicho',
    'rato',
    'Gordo, pelado e sem olhos. Acha a comida pelo som da respiração.',
    [1, 1, 4, 1, 0],
    ['Rastro'],
    [
      acao(
        'Morder o calcanhar',
        '*',
        '1',
        'Reflexos',
        'Se acertar uma perna, a Persona fica com Lentidão até o fim da rodada.',
      ),
      passiva('Só ouve', 'Quem fica parado e calado não pode ser alvo dele.'),
    ],
    { arq: ['Fracote'], reg: 3 },
  ),
  ameaca(
    'Cão Magro',
    1,
    'Bicho',
    'lobo',
    'As costelas aparecem. Anda atrás do grupo por dias, esperando alguém cair.',
    [2, 3, 4, 2, 1],
    ['Rastro', 'Reflexos'],
    [
      acao('Agarrar e puxar', '*', '1', 'Reflexos', 'Se falhar, o alvo é puxado 1 Casa.'),
      passiva('Cheiro de fraqueza', 'Causa +2 PE em quem está com Ferida.'),
    ],
    { arq: ['Sanguinária'] },
  ),
  ameaca(
    'Saqueador',
    1,
    'Gente',
    'gangue',
    'Alguém que já perdeu tudo e agora tira dos outros.',
    [2, 3, 3, 1, 2],
    ['Engenhosidade'],
    [
      acao('Pancada', '*', '1', 'Reflexos', 'Com o que tiver na mão.'),
      acao(
        'Tomar da mão',
        '',
        '1',
        'Engenhosidade',
        'Se falhar, a Persona perde um item Carregado. Ele fica com o Saqueador.',
      ),
      passiva('Medo de morrer', 'Com metade do limite de Estresse, tenta fugir.'),
    ],
    { arq: ['Ardilosa'] },
  ),
  ameaca(
    'Mão Perdida',
    1,
    'Coisa',
    'corpo',
    'Uma mão que ainda se lembra do dono. Vem em bando.',
    [1, 4, 3, 1, 0],
    ['Esforço'],
    [
      acao(
        'Apertar',
        '*',
        '1',
        'Esforço',
        'Se falhar, a Persona fica Sem Fôlego enquanto a mão estiver nela.',
      ),
    ],
    { arq: ['Fracote'], reg: 1 },
  ),
  ameaca(
    'Moscaria',
    2,
    'Bicho',
    'enxame',
    'Uma nuvem de moscas gordas, com zumbido de reza.',
    [2, 1, 5, 2, 0],
    ['Reflexos'],
    [
      acao(
        'Entrar na boca',
        '*',
        '1',
        'Esforço',
        'Pega todos da mesma Casa. Quem falha fica com Náusea.',
      ),
      passiva('Sem corpo', 'Arma corpo a corpo causa só metade do PE. Fogo causa o dobro.'),
    ],
    { arq: ['Numérica'], reg: 8 },
  ),
  ameaca(
    'Enforcado',
    2,
    'Morto',
    'corpo',
    'Continua pendurado. A corda não está presa a nada.',
    [3, 4, 2, 3, 1],
    ['Esforço'],
    [
      acao(
        'Laçar',
        '*',
        '3',
        'Reflexos',
        'Se falhar, a Persona é puxada até ele e fica Sem Fôlego.',
      ),
      passiva('Fora do chão', 'Não fica No Chão, e nada no piso o afeta.'),
    ],
    { arq: ['Atiradora'] },
  ),
  ameaca(
    'Penitente',
    2,
    'Gente',
    'cult',
    'Pede desculpa a cada golpe. Não para de golpear.',
    [3, 3, 3, 5, 2],
    ['Místico', 'Duelo'],
    [
      acao('Açoite', '*', '2', 'Reflexos', 'O Penitente sofre 1 PE e causa +1.'),
      acao(
        'Confissão',
        '',
        '3',
        'Emocional',
        'Se falhar, a Persona conta um segredo em voz alta e fica com Pavor.',
      ),
    ],
    { arq: ['Sanguinária'] },
  ),
  ameaca(
    'Boneca de Osso',
    2,
    'Coisa',
    'esq',
    'Pequena, costurada com cabelo. Aparece sempre do lado de quem dorme.',
    [2, 2, 6, 3, 3],
    ['Engenhosidade'],
    [
      acao('Agulha', '*', '1', 'Reflexos', 'Causa Ferida.'),
      reacao(
        'Trocar de lugar',
        'Quando seria atingida, troca de Casa com uma Persona até distância 2 que falhar em Reflexos.',
        '',
        '2',
        'Reflexos',
      ),
    ],
    { arq: ['Ardilosa'] },
  ),
  ameaca(
    'Guarda Oco',
    3,
    'Coisa',
    'sold',
    'Uma armadura de pé. Dentro dela só tem vento.',
    [6, 5, 2, 5, 1],
    ['Duelo'],
    [
      acao(
        'Golpe pesado',
        '*',
        '2',
        'Reflexos',
        'Se falhar por Falha Extrema, a Persona fica No Chão.',
      ),
      reacao('Erguer o escudo', 'Uma vez por rodada, recupera 2 de Proteção.'),
      passiva('Vazio', 'Não sofre Náusea, Fome nem Ferida.'),
    ],
    { arq: ['Resiliente'], reg: 4 },
  ),
  ameaca(
    'Carrasco',
    3,
    'Gente',
    'machado',
    'Um capuz, um machado e uma lista de nomes. Alguém do grupo está nela.',
    [6, 7, 3, 4, 2],
    ['Duelo', 'Esforço'],
    [
      acao(
        'Machado',
        '*',
        '1',
        'Reflexos',
        'Numa Falha Extrema, a região atingida também sofre Guilhotina.',
      ),
      acao('Apontar o próximo', '', '5', 'Emocional', 'Se falhar, a Persona recebe Jura de Morte.'),
    ],
    { arq: ['Sanguinária'] },
  ),
  ameaca(
    'Viúva do Poço',
    3,
    'Aparição',
    'yurei',
    'Sobe devagar, com a água. Pergunta pelo marido.',
    [3, 4, 4, 7, 4],
    ['Emocional', 'Místico'],
    [
      acao('Abraço gelado', '*', '1', 'Esforço', 'Se falhar, a Persona fica com Lentidão.'),
      acao('Chamar pelo nome', '', '4', 'Emocional', 'Quem falha anda até ela no próximo turno.'),
      passiva('Só na água', 'Fora da água, a Proteção dela cai pela metade.'),
    ],
    { arq: ['Catalisadora'] },
  ),
  ameaca(
    'Javali Costurado',
    3,
    'Bicho',
    'boi',
    'Três bichos numa pele só. Todos com fome.',
    [7, 7, 4, 3, 0],
    ['Esforço'],
    [
      acao(
        'Investida',
        '*',
        '1',
        'Reflexos',
        'Anda até 3 Casas em linha antes. Se falhar, a Persona fica No Chão.',
      ),
      passiva('Costura aberta', 'Ao zerar a Proteção dele, quem estiver adjacente sofre 1d4 PE.'),
    ],
    { arq: ['Resiliente'], reg: 4 },
  ),
  ameaca(
    'Sineiro',
    4,
    'Morto',
    'cult',
    'Toca um sino sem som. Quem ouve já está perto demais.',
    [5, 6, 3, 8, 6],
    ['Místico', 'Rastro'],
    [
      acao('Badalada', '!', 'todos', 'Emocional', 'Quem falha fica com Pavor.'),
      acao('Martelo do sino', '*', '2', 'Reflexos', 'Se falhar, a Persona fica Sem Reação.'),
      acao('Chamar os mortos', '', '', '', 'Uma vez por Cena: chegam 1d4 Ameaças de Nível 1.'),
    ],
    { arq: ['Comandante'] },
  ),
  ameaca(
    'Mãe de Cera',
    4,
    'Coisa',
    'mum',
    'Derrete e se refaz. Os rostos na barriga ainda piscam.',
    [8, 5, 2, 7, 4],
    ['Esforço', 'Social'],
    [
      acao('Derramar', '*', '2', 'Reflexos', 'Se falhar, a Persona fica Pegando Fogo.'),
      acao(
        'Moldar',
        '',
        '1',
        'Esforço',
        'Cobre uma região: ela não pode ser arriscada até alguém gastar 2PA para quebrar a cera.',
      ),
      passiva('Refazer', 'No começo do turno, recupera 1d6 de Estresse, se não estiver na água.'),
    ],
    { arq: ['Resiliente'], reg: 4 },
  ),
  ameaca(
    'Caçador de Lanterna',
    4,
    'Gente',
    'agente',
    'A luz dele não ilumina. Ela marca.',
    [5, 5, 7, 6, 6],
    ['Rastro', 'Duelo', 'Mundo'],
    [
      acao(
        'Tiro na luz',
        '*',
        '5',
        'Reflexos',
        'Contra alvo marcado, o teste tem Dificuldade Aumentada.',
      ),
      acao(
        'Marcar com a lanterna',
        '',
        '5',
        'Rastro',
        'Se falhar, a Persona fica marcada até o fim da Cena e não consegue se esconder.',
      ),
      reacao('Armadilha', 'Quando alguém entra numa Casa ao lado dele.', '!', '1', 'Engenhosidade'),
    ],
    { arq: ['Atiradora'] },
  ),
  ameaca(
    'Cobra de Cordas',
    4,
    'Coisa',
    'cobra',
    'Feita das cordas de um navio afundado. Ainda cheira a sal.',
    [7, 8, 5, 5, 1],
    ['Esforço', 'Reflexos'],
    [
      acao(
        'Enrolar',
        '*',
        '2',
        'Esforço',
        'Pega até duas Personas. Quem falha fica Sem Fôlego e presa.',
      ),
      acao('Apertar o nó', '!', '1', 'Esforço', 'Só em quem está preso.'),
    ],
    { arq: ['Numérica'], reg: 9 },
  ),
  ameaca(
    'Carroça de Dentes',
    5,
    'Coisa',
    'boi',
    'Não tem cavalo. As rodas mastigam a estrada.',
    [9, 9, 5, 6, 2],
    ['Esforço', 'Mundo'],
    [
      acao(
        'Atropelar',
        '*',
        '1',
        'Reflexos',
        'Passa por até 4 Casas em linha: todos nelas testam.',
      ),
      acao(
        'Mastigar',
        '!',
        '1',
        'Esforço',
        'Só em quem está No Chão. Numa Falha Extrema, a Persona perde um membro.',
      ),
      passiva('Casco grosso', 'Sucesso Regular só tira 1 de Proteção dela, mesmo com habilidades.'),
    ],
    { arq: ['Resiliente', 'Sanguinária'], reg: 6 },
  ),
  ameaca(
    'Juiz sem Rosto',
    5,
    'Aparição',
    'mente',
    'Já decidiu. Só quer ouvir o grupo pedir.',
    [6, 6, 6, 10, 9],
    ['Social', 'Emocional', 'Saber'],
    [
      acao('Sentença', '*', '5', 'Emocional', 'Se falhar, a Persona também perde 1 de Coragem.'),
      acao(
        'Trocar a culpa',
        '',
        '5',
        'Social',
        'Escolhe duas Personas: se as duas falharem, trocam o Estresse de uma região.',
      ),
      reacao(
        'Objeção',
        'Uma vez por rodada, quando alguém gasta Coragem: o gasto não faz efeito se a Persona falhar.',
        '',
        '5',
        'Social',
      ),
    ],
    { arq: ['Catalisadora'], reg: 7 },
  ),
  ameaca(
    'O Banquete',
    6,
    'Escuridão',
    'castelo',
    'Uma mesa posta no meio do nada. Todos os lugares têm nome.',
    [10, 9, 3, 10, 8],
    ['Social', 'Místico', 'Esforço'],
    [
      acao(
        'Servir',
        '*',
        '2',
        'Esforço',
        'Numa Falha Extrema, a mesa fica com um membro da Persona.',
      ),
      acao(
        'Convidar',
        '',
        'todos',
        'Social',
        'Quem falha senta à mesa: fica Sem Reação até alguém puxar a cadeira (2PA).',
      ),
      passiva('Fome sem fim', 'Toda Persona na Cena fica com Fome.'),
      passiva(
        'Prato quebrado',
        'A cada 20 de Estresse sofrido, perde 2 de Proteção até o fim da Cena.',
      ),
    ],
    { arq: ['Comandante', 'Resiliente'], reg: 8, vel: 0 },
  ),
  ameaca(
    'Aquilo que Apaga',
    6,
    'Escuridão',
    'noct',
    'Onde estava, ninguém lembra o que havia.',
    [8, 8, 9, 10, 7],
    ['Rastro', 'Místico', 'Reflexos'],
    [
      acao(
        'Apagar',
        '*',
        '3',
        'Reflexos',
        'Se falhar, a Persona esquece uma Habilidade até a próxima Cena de Descanso.',
      ),
      acao(
        'Engolir a luz',
        '',
        'todos',
        'Místico',
        'Apaga as Fontes de Luz de quem falha: No Escuro.',
      ),
      reacao('Não estava ali', 'Uma vez por rodada, ignora um ataque de quem está No Escuro.'),
    ],
    { arq: ['Ardilosa', 'Sanguinária'], reg: 9 },
  ),
];

export const ACHA_AMEACA = (id: string) => AMEACAS.find((cada) => cada.id === id);

/** O nome do desenho dela no palco: a arte, se tiver, ou a silhueta. */
export function desenhoDaAmeaca(b: Pick<Ameaca, 'n' | 'ic' | 'img'>) {
  if (b.img || !AMEACAS.some(({ n, ic }) => n === b.n && ic === b.ic)) return b.ic;
  const nome = b.n
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z]+/g, '_');
  return arteDe(nome) ? nome : b.ic;
}
