/*
 * Personas e Ameaças sorteadas. Os nomes e as ideias são da ficha, não do livro. Os números de uma
 * Ameaça saem da conta do Nível dela.
 */
import {
  ARQUETIPOS,
  aspectosDaAmeaca,
  BASE_DO_GRAU,
  comPontos,
  DANO_DO_GRAU,
  habilidadeDoArquetipo,
  pontosDoGrau,
  TIPOS_DE_AMEACA,
} from './ameacas';
import { dado } from './dados';
import { EQUIPAMENTOS } from './equipamento';
import { GERAIS, MOTIVACOES, PAPEIS } from './papeis';
import { contas, divideLimite, doCatalogo, fichaNova, novoId, papelDe, podeUsar } from './regras';
import { CONHECIMENTOS } from './textos';
import type { AcaoDaAmeaca, Ameaca, Atributo, Ficha, Item } from './tipos';

/** De 0 a `n` − 1. */
export type Sorte = (n: number) => number;
const doDado: Sorte = (n) => (n > 1 ? dado(n) - 1 : 0);

const um = <T>(lista: readonly T[], sorte: Sorte): T => lista[sorte(lista.length)];
const alguns = <T>(lista: readonly T[], quantos: number, sorte: Sorte): T[] => {
  const resta = [...lista];
  return Array.from({ length: Math.min(quantos, resta.length) }, () =>
    resta.splice(sorte(resta.length), 1),
  ).flat();
};

const NOMES = [
  ...['Abel', 'Aurora', 'Bento', 'Cícera', 'Dário', 'Dalva', 'Elói', 'Estela', 'Firmino'],
  ...['Graça', 'Heitor', 'Iara', 'Ismael', 'Judite', 'Lázaro', 'Leocádia', 'Malaquias'],
  ...['Noêmia', 'Olavo', 'Perpétua', 'Quitéria', 'Raul', 'Rute', 'Salomão', 'Tereza', 'Ubaldo'],
  ...['Violeta', 'Zilá'],
];
const SOBRENOMES = [
  ...['Barro', 'Brasa', 'Cinza', 'Corvo', 'Espinho', 'Ferrugem', 'Figueira', 'Geada', 'Lamparina'],
  ...['Navalha', 'Neblina', 'Osso', 'Pedreira', 'Poço', 'Remendo', 'Sal', 'Sereno', 'Silveira'],
  ...['Tijolo', 'Vela'],
];
export const nomeDeGente = (sorte: Sorte = doDado) =>
  `${um(NOMES, sorte)} ${um(SOBRENOMES, sorte)}`;

const APARENCIAS = [
  'magreza de quem passa fome há meses',
  'cicatriz de queimadura no pescoço',
  'mãos grandes, sempre enfaixadas',
  'um olho de vidro que não acompanha o outro',
  'roupa boa, comprada para um defunto',
  'cabelo cortado a faca',
  'dentes de menos e sorriso demais',
  'casaco remendado com bandeiras',
  'voz rouca, quase um sussurro',
  'tatuagem de uma conta que não fecha',
];
const MANIAS = [
  'conta os passos em voz baixa',
  'nunca fica de costas para uma porta',
  'guarda comida nos bolsos',
  'fala com quem já morreu',
  'cheira tudo antes de tocar',
  'apaga as velas com os dedos',
  'pede desculpa aos objetos que quebra',
  'dorme sentado, de olho aberto',
];
const SEGREDOS = [
  'deixou alguém para trás e disse que não deu tempo',
  'leva uma carta que não teve coragem de entregar',
  'sabe o caminho de volta e não conta',
  'já ouviu a voz que chama no escuro, e respondeu',
  'está usando o nome de outra pessoa',
  'fez um trato e o prazo está acabando',
  'roubou o remédio do grupo',
  'não lembra de nada antes da última noite',
];

export const NIVEIS_DE_PERSONA = [
  ['novata', 'Novata', 'Uma Persona recém-criada.'],
  ['rodada', 'Rodada', 'Duas Evoluções: +3 atributos e uma Habilidade a mais.'],
  ['veterana', 'Veterana', 'Cinco Evoluções: +6 atributos e três Habilidades a mais.'],
] as const;
export type NivelDePersona = (typeof NIVEIS_DE_PERSONA)[number][0];

const DO_NOME: Record<string, Atributo> = {
  Carne: 'carne',
  Força: 'forca',
  Prontidão: 'fuga',
  Determinação: 'determinacao',
  Mente: 'mente',
};
const TODOS: readonly Atributo[] = ['carne', 'forca', 'fuga', 'determinacao', 'mente'];

/** Uma Persona inteira, com ficha, para ser NPC. */
export function geraPersona(
  { papel, nivel = 'novata' }: { papel?: string; nivel?: NivelDePersona } = {},
  sorte: Sorte = doDado,
): Ficha {
  const escolhido = papel ? papelDe(papel) : um(PAPEIS, sorte);
  const degrau = NIVEIS_DE_PERSONA.findIndex(([chave]) => chave === nivel);
  let f: Ficha = {
    ...fichaNova(),
    nome: nomeDeGente(sorte),
    papel: escolhido.k,
    motivacao: um(MOTIVACOES, sorte)[0],
  };
  const fortes = escolhido.at.split(' e ').map((nome) => DO_NOME[nome]);
  for (let ponto = 0; ponto < 10 + degrau * 3; ponto++) {
    // Dois em cada três pontos vão para os atributos do Papel.
    const abertos = (sorte(3) ? fortes : TODOS).filter((chave) => f[chave] < 6 + degrau);
    const chave = um(abertos.length ? abertos : TODOS.filter((cada) => f[cada] < 10), sorte);
    f = { ...f, [chave]: f[chave] + 1 };
  }
  const { especialidades } = contas(f);
  const doPapel = alguns(escolhido.esp, Math.min(3, especialidades), sorte);
  const outros = alguns(
    CONHECIMENTOS.map(({ n }) => n).filter((n) => !doPapel.includes(n)),
    especialidades - doPapel.length,
    sorte,
  );
  const sabe = [...doPapel, ...outros];
  const habilidades = alguns(escolhido.un, 1 + degrau, sorte);
  const arma = um(
    EQUIPAMENTOS.filter(([grupo]) => grupo.startsWith('Armas') && podeUsar(grupo, f)).flatMap(
      ([, itens]) => itens,
    ),
    sorte,
  );
  const veste = um(
    EQUIPAMENTOS.filter(([grupo]) => grupo.startsWith('Proteções') && podeUsar(grupo, f)).flatMap(
      ([, itens]) => itens,
    ),
    sorte,
  );
  const resto = alguns(
    EQUIPAMENTOS.filter(([grupo]) => grupo.startsWith('Consumíveis')).flatMap(([, itens]) => itens),
    2 + degrau,
    sorte,
  );
  const marca = um(['Peso Pesado', 'Aprimoramento de Estresse'], sorte);
  const { espacos } = contas(f);
  const leva = resto.map(doCatalogo).reduce<Item[]>((cabe, item) => {
    const usados = cabe.reduce((soma, { t }) => soma + t, 0);
    return usados + item.t <= espacos ? [...cabe, item] : cabe;
  }, []);
  f = {
    ...f,
    conh: Object.fromEntries(
      CONHECIMENTOS.filter(({ n }) => sabe.includes(n)).map(({ k }) => [k, true]),
    ),
    habsel: Object.fromEntries(habilidades.map(([nome]) => [nome, true])),
    habil: GERAIS.flatMap(([n, e]) =>
      n.startsWith('Aumento de Atributo')
        ? Array.from({ length: degrau }, () => ({ n, e }))
        : degrau > 1 && n.startsWith(marca)
          ? [{ n, e }]
          : [],
    ),
    inv: [{ ...doCatalogo(arma), eq: true }, { ...doCatalogo(veste), eq: true }, ...leva],
    descricao: `Tem ${um(APARENCIAS, sorte)}. Mania: ${um(MANIAS, sorte)}. Segredo: ${um(SEGREDOS, sorte)}.`,
  };
  return divideLimite(f);
}

interface Molde {
  ic: readonly string[];
  /** Quem é, e como está: juntos dão o nome. */
  quem: readonly string[];
  como: readonly string[];
  x: readonly string[];
  /** Em que é boa e em que é ruim. */
  forte: readonly Atributo[];
  fraco: readonly Atributo[];
  esp: readonly string[];
  ac: readonly AcaoDaAmeaca[];
}
const age = (n: string, al: string, te: string, x: string, d = '*'): AcaoDaAmeaca => ({
  n,
  t: 'Ação',
  d,
  al,
  te,
  x,
});
const MOLDES: Record<(typeof TIPOS_DE_AMEACA)[number], Molde> = {
  Bicho: {
    ic: ['rato', 'enxame', 'lobo', 'urso', 'cobra', 'cao', 'boi', 'jacare', 'onca', 'cabra'],
    quem: ['Cão', 'Lobo', 'Porco', 'Bode', 'Urubu', 'Lagarto', 'Touro', 'Gato'],
    como: ['sem Pele', 'de Três Bocas', 'Cego', 'das Valas', 'que Chora', 'Inchado', 'de Arame'],
    x: [
      'Come sem mastigar e não para quando está cheio.',
      'Anda em círculos antes de atacar, cada vez mais perto.',
      'Tem coleira, com um nome que alguém do grupo conhece.',
    ],
    forte: ['carne', 'fuga'],
    fraco: ['mente'],
    esp: ['Rastro', 'Reflexos', 'Esforço', 'Mundo'],
    ac: [
      age('Mordida', '1', 'Reflexos', 'Se arrancar pedaço, a Persona fica com Ferida.'),
      age('Bote', '2', 'Reflexos', 'Avança um lugar. A Persona fica No Chão.'),
      age('Arrastar', '1', 'Esforço', 'Puxa a Persona um lugar para a frente.'),
      age('Uivo', '7', 'Emocional', 'Quem falhar fica com Pavor.', ''),
    ],
  },
  Gente: {
    ic: ['gangue', 'cult', 'agente', 'sold', 'machado', 'faca', 'pessoa'],
    quem: ['Coveiro', 'Beata', 'Capataz', 'Açougueiro', 'Carteiro', 'Parteira', 'Vigia'],
    como: ['sem Turno', 'do Porão', 'de Luto', 'que Sorri', 'da Última Casa', 'Arrependido'],
    x: [
      'Ainda fala como gente. É o que ele quer que dá medo.',
      'Trabalha aqui desde antes. Ninguém sabe dizer do quê.',
      'Pede ajuda com a voz certa e a faca na mão.',
    ],
    forte: ['forca', 'determinacao'],
    fraco: ['carne'],
    esp: ['Duelo', 'Social', 'Engenhosidade', 'Emocional'],
    ac: [
      age('Golpe', '1', 'Reflexos', ''),
      age('Tiro', '5', 'Reflexos', 'Faz barulho: atrai o que estiver por perto.'),
      age('Rasteira', '1', 'Reflexos', 'Se falhar, a Persona fica No Chão.', ''),
      age('Chantagem', '3', 'Social', 'Se falhar, a Persona perde 1 PA.', ''),
    ],
  },
  Morto: {
    ic: ['zumbi', 'corpo', 'esq', 'mum', 'vamp'],
    quem: ['Defunto', 'Noiva', 'Afogado', 'Soldado', 'Menino', 'Padre', 'Mineiro'],
    como: ['de Ontem', 'sem Cova', 'Costurado', 'com Fome', 'de Pé', 'da Missa', 'Molhado'],
    x: [
      'Repete a última coisa que fez em vida, e você está no caminho.',
      'Não sangra. Quando cai, demora para levantar, mas levanta.',
      'Usa a aliança de alguém. Se devolverem, ele para um instante.',
    ],
    forte: ['carne', 'forca'],
    fraco: ['fuga'],
    esp: ['Esforço', 'Duelo', 'Místico'],
    ac: [
      age('Abraço', '1', 'Esforço', 'Se falhar, a Persona fica Sem Fôlego.'),
      age('Golpe frouxo', '1', 'Reflexos', ''),
      age('Hálito', '2', 'Esforço', 'Se falhar, a Persona fica com Náusea.', ''),
      age('Chamar pelo nome', '7', 'Emocional', 'Se falhar, a Persona fica com Pavor.', ''),
    ],
  },
  Aparição: {
    ic: ['fant', 'yurei', 'lua', 'mente', 'olho'],
    quem: ['Senhora', 'Eco', 'Criança', 'Vulto', 'Lavadeira', 'Hóspede', 'Retrato'],
    como: ['do Espelho', 'sem Reflexo', 'das Três Horas', 'do Corredor', 'que Espera', 'de Sal'],
    x: [
      'Só aparece quando alguém pisca.',
      'Quer uma resposta. A errada também serve.',
      'O frio chega antes dela, e o cheiro de vela fica depois.',
    ],
    forte: ['mente', 'determinacao'],
    fraco: ['carne', 'forca'],
    esp: ['Místico', 'Emocional', 'Social'],
    ac: [
      age('Toque gelado', '2', 'Emocional', 'Se falhar, a Persona fica com Lentidão.'),
      age('Lamento', '7', 'Emocional', 'Quem falhar fica com Pavor.', ''),
      age('Atravessar', '3', 'Reflexos', 'Troca de lugar com quem está atrás do alvo.'),
      age('Lembrança falsa', '4', 'Saber', 'Se falhar, a Persona ataca o ar no próximo turno.', ''),
    ],
  },
  Coisa: {
    ic: ['robo', 'verme', 'polipo', 'carni', 'castelo', 'livro', 'corpo'],
    quem: ['Relógio', 'Armário', 'Sino', 'Poltrona', 'Moenda', 'Espantalho', 'Forno'],
    como: ['de Dentes', 'que Anda', 'de Carne', 'sem Fundo', 'Faminto', 'de Unhas', 'Rachado'],
    x: [
      'Foi feito para outra coisa. Aprendeu esta sozinho.',
      'Fica parado até alguém comentar que ele é estranho.',
      'Por dentro tem peça, e tem osso.',
    ],
    forte: ['carne', 'forca'],
    fraco: ['mente', 'fuga'],
    esp: ['Esforço', 'Engenhosidade', 'Duelo'],
    ac: [
      age('Esmagar', '1', 'Reflexos', 'Se falhar, a Persona fica No Chão.'),
      age('Estilhaços', '3', 'Reflexos', 'Se falhar, a Persona fica com Ferida.'),
      age('Prender', '1', 'Esforço', 'Se falhar, a Persona fica presa.', ''),
      age('Ranger', '7', 'Emocional', 'Quem falhar fica com Carne Fraca.', ''),
    ],
  },
  Escuridão: {
    ic: ['noct', 'caos', 'portal', 'shog', 'antig', 'feit', 'gug'],
    quem: ['O Vão', 'A Fome', 'O Silêncio', 'A Boca', 'O Peso', 'A Sobra', 'O Fim'],
    como: ['Debaixo da Escada', 'da Lamparina', 'sem Dono', 'que Respira', 'do Lado de Dentro'],
    x: [
      'Não tem forma: tem lugares onde a luz desiste.',
      'Quem olha por muito tempo sente que falta alguém no grupo.',
      'Fala com a voz de quem ouve.',
    ],
    forte: ['mente', 'fuga'],
    fraco: ['carne'],
    esp: ['Místico', 'Emocional', 'Rastro', 'Reflexos'],
    ac: [
      age('Engolir a chama', '7', 'Engenhosidade', 'Se falhar, a Persona fica No Escuro.', ''),
      age('Mão comprida', '4', 'Reflexos', 'Puxa a Persona um lugar para a frente.'),
      age('Morder a sombra', '3', 'Místico', 'Se falhar, a Persona fica com Carne Fraca.'),
      age('Sussurro', '7', 'Emocional', 'Quem falhar fica com Pavor.', ''),
    ],
  },
};
const PASSIVAS = [
  ['Casca grossa', 'No começo do turno, recupera 1 de Proteção.'],
  ['Medo de fogo', 'Perto de uma Fonte de Luz acesa, não avança.'],
  ['Não desiste', 'Na primeira vez que chegar ao limite, fica com 1 PE a menos que ele.'],
  ['Cheira sangue', 'Ataca primeiro quem tem Ferida.'],
  ['Pressa', 'Enquanto não sofrer PE na rodada, anda sem gastar PA.'],
  [
    'Ponto fraco',
    'Tem um lugar que range. Achar exige Duelo; o golpe ali tira 1 de Proteção a mais.',
  ],
] as const;
const REACOES = [
  ['Revide', 'Uma vez por rodada, quando sofre PE de perto.', '*'],
  ['Recuar', 'Uma vez por rodada, quando a Proteção acaba, vai um lugar para trás.', ''],
] as const;

/** Uma Ameaça do Nível e do tipo pedidos, ou sorteados. */
export function geraAmeaca(
  { g, tp }: { g?: number; tp?: string } = {},
  sorte: Sorte = doDado,
): Ameaca {
  const grau = g ?? sorte(6) + 1;
  const tipo = TIPOS_DE_AMEACA.find((cada) => cada === tp) ?? um(TIPOS_DE_AMEACA, sorte);
  const molde = MOLDES[tipo];
  const [ataque, habilidade] = DANO_DO_GRAU[grau - 1];
  const soma = (chave: Atributo) =>
    molde.forte.includes(chave) ? 1 + sorte(2) : molde.fraco.includes(chave) ? -1 - sorte(2) : 0;
  const peso = (chave: Atributo) => 4 + 2 * soma(chave) + sorte(2);
  const a = comPontos(
    [peso('carne'), peso('forca'), peso('fuga'), peso('determinacao'), peso('mente')],
    pontosDoGrau(grau),
  );
  const { dor, ...aspectos } = aspectosDaAmeaca(grau, a);
  const arq = alguns(ARQUETIPOS, grau > 3 ? 1 + sorte(2) : 1, sorte)
    .sort((x, y) => ARQUETIPOS.indexOf(x) - ARQUETIPOS.indexOf(y))
    .map(([nome]) => nome as string);
  const ferem = molde.ac.filter(({ d }) => d);
  const outras = molde.ac.filter(({ d }) => !d);
  const acoes = [
    ...alguns(ferem, grau > 3 ? 2 : 1, sorte),
    ...alguns(outras, grau > 1 ? 1 : 0, sorte),
  ].map((acao, i) => ({ ...acao, d: acao.d && (i ? habilidade : `${ataque}+${dor}`) }));
  const [passiva, efeito] = um(PASSIVAS, sorte);
  const [reacao, quando, fere] = um(REACOES, sorte);
  return {
    id: novoId(),
    n: `${um(molde.quem, sorte)} ${um(molde.como, sorte)}`,
    g: grau,
    tp: tipo,
    x: um(molde.x, sorte),
    ic: um(molde.ic, sorte),
    a,
    ...aspectos,
    pa: 5,
    dif: BASE_DO_GRAU[grau - 1].dif,
    reg: 3 + sorte(grau + 5),
    intr: 1,
    arq,
    esp: alguns(molde.esp, Math.min(3, 1 + Math.floor(grau / 2)), sorte),
    ac: [
      ...arq.flatMap(habilidadeDoArquetipo),
      ...acoes,
      ...(grau > 2
        ? [
            {
              n: reacao,
              t: 'Reação' as const,
              d: fere && habilidade,
              al: '1',
              te: fere ? 'Reflexos' : '',
              x: quando,
            },
          ]
        : []),
      { n: passiva, t: 'Passiva', d: '', al: '', te: '', x: efeito },
    ],
  };
}

/** As tabelas rápidas do escudo. */
export const TABELAS: readonly (readonly [nome: string, linhas: readonly string[]])[] = [
  [
    'O que tem no escuro',
    [
      'Uma vela acesa há horas, sem pingar.',
      'Pegadas que entram na parede.',
      'Um prato servido, ainda quente.',
      'O nome de alguém do grupo, riscado fundo.',
      'Uma respiração que para quando vocês param.',
      'Nada. E o caminho de volta mudou.',
      'Um bicho morto, limpo por dentro.',
      'Alguém do grupo, parado, de costas. O outro está ao seu lado.',
      'Uma porta que não estava no desenho da casa.',
      'Uma caixinha de música sem corda, tocando.',
    ],
  ],
  [
    'Complicação',
    [
      'A luz acaba em 1d4 rodadas.',
      'O chão cede: a frente das duas fileiras cai.',
      'Outra Ameaça, um Nível abaixo, ouviu o barulho.',
      'Um equipamento emperra.',
      'Quem está atrás descobre que não está sozinho.',
      'A saída fecha.',
      'Alguém que devia estar morto pede ajuda.',
      'O frio aumenta: Forçar custa 1 PE a mais nesta Cena.',
    ],
  ],
  [
    'O que acharam',
    [
      'Um retrato com um rosto arrancado.',
      'Metade de um mapa, e a metade errada.',
      'Uma chave morna.',
      'Um diário que para no meio da palavra.',
      'Três balas e um bilhete: "guarde a última".',
      '1d4 Recursos dentro de um boneco.',
      'Um Kit de Primeiros Socorros usado quase todo.',
      'Um dente grande demais.',
    ],
  ],
  [
    'O que dizem por aí',
    [
      'O sino toca sozinho, mas só para quem deve.',
      'Quem dorme no moinho acorda com outra voz.',
      'O poço devolve o que jogam nele. Tudo.',
      'A estrada é mais curta de noite, e isso não é bom.',
      'Tem uma casa que só aparece para quem está com fome.',
      'O padre não come há um mês e engordou.',
      'Não responda se te chamarem uma vez só.',
      'As crianças sabem contar até doze. São onze.',
    ],
  ],
];
