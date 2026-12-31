import type { Chave, Epoca, Valores } from './tipos';

export const CARACTERISTICAS: readonly (readonly [Chave, string, string, string])[] = [
  ['for', 'FOR', 'Força', '3d6'],
  ['con', 'CON', 'Constituição', '3d6'],
  ['tam', 'TAM', 'Tamanho', '2d6+6'],
  ['des', 'DES', 'Destreza', '3d6'],
  ['apa', 'CAR', 'Carisma', '3d6'],
  ['edu', 'EDU', 'Educação', '2d6+6'],
  ['int', 'INT', 'Inteligência', '2d6+6'],
  ['pod', 'POD', 'Poder', '3d6'],
];

export const CREDITO = 'Nível de Crédito';

export const MYTHOS = 'Mythos de Cthulhu';

export const PISTOLAS = 'Armas de Fogo (Pistolas)';

export const RIFLES = 'Armas de Fogo (Rifles/Espingardas)';

export const SUBMETRALHADORAS = 'Armas de Fogo (Submetralhadoras)';

export const BRIGA = 'Lutar (Briga)';

const PERICIAS: readonly (readonly [string, number])[] = [
  ['Antropologia', 1],
  [PISTOLAS, 20],
  [RIFLES, 25],
  [SUBMETRALHADORAS, 15],
  ['Arqueologia', 1],
  ['Arremessar', 20],
  ['Arte e Ofício', 5],
  ['Avaliação', 5],
  ['Cavalgar', 5],
  ['Charme', 15],
  ['Chaveiro', 1],
  ['Ciência', 1],
  ['Consertos Elétricos', 10],
  ['Consertos Mecânicos', 10],
  ['Contabilidade', 5],
  ['Direito', 5],
  ['Dirigir Automóveis', 20],
  ['Disfarce', 5],
  ['Eletrônica', 1],
  ['Encontrar', 25],
  ['Escalar', 20],
  ['Escutar', 20],
  ['Esquivar', -1],
  ['Furtividade', 20],
  ['História', 5],
  ['Intimidação', 15],
  ['Lábia', 5],
  ['Língua Nativa', -2],
  ['Língua (Outra)', 1],
  [BRIGA, 25],
  ['Medicina', 1],
  [MYTHOS, 0],
  ['Mundo Natural', 10],
  ['Natação', 20],
  ['Navegação', 10],
  [CREDITO, 0],
  ['Ocultismo', 5],
  ['Operar Maquinário Pesado', 1],
  ['Persuasão', 10],
  ['Pilotar', 1],
  ['Prestidigitação', 10],
  ['Primeiros Socorros', 30],
  ['Psicanálise', 1],
  ['Psicologia', 10],
  ['Rastrear', 10],
  ['Saltar', 20],
  ['Sobrevivência', 10],
  ['Usar Bibliotecas', 20],
  ['Usar Computadores', 5],
];

export const ESPECIALIDADES: Record<string, [number, string[]]> = {
  'Arte e Ofício': [
    5,
    [
      'Atuação',
      'Belas-artes',
      'Carpintaria',
      'Cozinha',
      'Escrita',
      'Falsificação',
      'Fotografia',
      'Música',
      'Costura',
      'Dança',
    ],
  ],
  Ciência: [
    1,
    [
      'Astronomia',
      'Biologia',
      'Botânica',
      'Criptografia',
      'Farmácia',
      'Física',
      'Geologia',
      'Matemática',
      'Perícia forense',
      'Química',
      'Zoologia',
    ],
  ],
  Língua: [
    1,
    [
      'Latim',
      'Grego',
      'Árabe',
      'Francês',
      'Alemão',
      'Inglês',
      'Espanhol',
      'Japonês',
      'Tupi',
      'Russo',
      'Mandarim',
      'Hebraico',
    ],
  ],
  Pilotar: [1, ['Avião', 'Barco', 'Dirigível', 'Nave']],
  Sobrevivência: [10, ['Ártico', 'Deserto', 'Floresta', 'Mar', 'Montanha', 'Caatinga']],
  Lutar: [15, ['Espada', 'Lança', 'Machado', 'Chicote', 'Garrote', 'Motosserra', 'Mangual']],
  'Armas de Fogo': [10, ['Arco', 'Metralhadoras', 'Lança-chamas', 'Armas pesadas']],
};

const BASES_ESPECIAIS: Record<string, number> = {
  'Lutar (Espada)': 20,
  'Lutar (Lança)': 20,
  'Lutar (Machado)': 15,
  'Lutar (Chicote)': 5,
  'Lutar (Garrote)': 15,
  'Lutar (Motosserra)': 10,
  'Lutar (Mangual)': 10,
  'Armas de Fogo (Arco)': 15,
  'Ciência (Matemática)': 10,
};

export const baseDaPericia = (
  nome: string,
  a: Valores,
  epoca: Epoca,
  criadas: readonly (readonly [string, number, ...string[]])[] = [],
) => {
  const achada =
    epoca.poe.find((pericia) => pericia[0] === nome) ??
    criadas.find((item) => item[0] === nome) ??
    PERICIAS.find((pericia) => pericia[0] === nome);
  if (achada) {
    if (achada[1] === -1) {
      return Math.floor(a.des / 2);
    } else if (achada[1] === -2) {
      return a.edu;
    } else {
      return achada[1];
    }
  }
  if (BASES_ESPECIAIS[nome] !== undefined) {
    return BASES_ESPECIAIS[nome];
  }
  const tipo = /^(.+?) \(/.exec(nome);
  return (tipo && ESPECIALIDADES[tipo[1]]?.[0]) || 1;
};

export const periciasDaEpoca = (epoca: Epoca) =>
  [
    ...PERICIAS.map((pericia) => pericia[0]).filter((pericia) => !epoca.tira.includes(pericia)),
    ...epoca.poe.map((pericia) => pericia[0]),
  ].sort((a, b) => a.localeCompare(b, 'pt'));

const DESCRICOES: Record<string, string> = {
  Antropologia:
    'Entender um povo pelo jeito de viver: costumes, crenças, parentesco. Serve para prever como um grupo reage e para reconhecer de onde veio um hábito ou um objeto.',
  'Armas de Fogo (Pistolas)':
    'Atirar com arma curta, de uma mão. Boa de perto e fácil de esconder.',
  'Armas de Fogo (Rifles/Espingardas)':
    'Atirar com arma longa. O rifle acerta de longe, a espingarda machuca mais quanto mais perto.',
  'Armas de Fogo (Submetralhadoras)':
    'Controlar rajada de arma automática leve sem gastar tudo no teto.',
  Arqueologia:
    'Datar e identificar coisas antigas, saber escavar sem destruir e perceber quando uma peça é falsa.',
  Arremessar: 'Jogar algo e acertar: pedra, faca equilibrada, granada, a chave para o amigo.',
  'Arte e Ofício':
    'Saber fazer uma coisa específica, de pintar a consertar telhado. Escolha o tipo em Mais uma perícia.',
  Avaliação: 'Dizer quanto vale e se é verdadeiro: joia, quadro, livro raro, contrato.',
  Cavalgar: 'Montar, cuidar do cavalo e não cair quando ele se assusta. Ele vai se assustar.',
  Charme: 'Conquistar pela simpatia, elogio ou atração. Pede tempo e alguém disposto a ouvir.',
  Chaveiro: 'Abrir fechadura sem chave, fazer cópia e lidar com cofre simples.',
  Ciência:
    'Conhecimento de uma área científica. Cada uma é uma perícia: escolha em Mais uma perícia.',
  'Consertos Elétricos': 'Arrumar ou alterar fiação, motor elétrico, alarme e campainha.',
  'Consertos Mecânicos':
    'Arrumar motor, bomba, fechadura quebrada e engenhoca. Também faz armadilha simples.',
  Contabilidade:
    'Ler livro-caixa e achar o dinheiro que some: desvio, suborno, pagamento estranho.',
  Direito: 'Conhecer leis, processo e papelada. Saber o que a polícia pode fazer com você.',
  'Dirigir Automóveis':
    'Dirigir com pressa, com chuva ou com alguém atirando. Passear não pede teste.',
  Disfarce: 'Parecer outra pessoa, com roupa, voz e postura.',
  Eletrônica: 'Mexer em circuito, placa e aparelho moderno.',
  Encontrar: 'Notar o que está escondido ou fora do lugar. É a perícia que mais se rola.',
  Escalar: 'Subir muro, árvore, rocha ou corda. Falhar no alto dói.',
  Escutar: 'Ouvir passos, conversa atrás da porta e o que não devia estar respirando.',
  Esquivar: 'Sair da frente de um golpe. Começa em metade da DES.',
  Furtividade: 'Andar sem barulho e ficar escondido.',
  História: 'Lembrar de fatos, guerras, famílias e o que aconteceu naquele lugar.',
  Intimidação: 'Conseguir pela ameaça ou pela força. Funciona agora e cobra depois.',
  Lábia: 'Enrolar na hora, com conversa rápida. Dura até a pessoa parar para pensar.',
  'Língua Nativa': 'Falar e escrever bem a própria língua. Começa igual à EDU.',
  'Língua (Outra)': 'Entender e falar outra língua. Cada uma é uma perícia separada.',
  'Lutar (Briga)': 'Soco, chute, agarrão e faca. Também serve para revidar.',
  Medicina: 'Diagnosticar, tratar e operar. Leva pelo menos uma hora e devolve 1d3 de Vida.',
  'Mythos de Cthulhu':
    'O que você sabe do que não devia existir. Não dá para comprar com pontos, e cada ponto baixa o seu máximo de Sanidade.',
  'Mundo Natural': 'Saber de bichos, plantas e tempo pela vivência, não pelo laboratório.',
  Natação: 'Nadar quando importa: correnteza, roupa pesada, algo embaixo.',
  Navegação: 'Achar o caminho com mapa, estrela ou bússola.',
  'Nível de Crédito':
    'Quanto dinheiro e respeito você tem. Define o seu padrão de vida e abre portas com gente rica.',
  Ocultismo:
    'Conhecer magia, seita e lenda do folclore humano. Reconhece um símbolo, não explica o que vem dele.',
  'Operar Maquinário Pesado': 'Guindaste, trator, trem, escavadeira.',
  Persuasão: 'Convencer com argumento. Demora mais que a lábia e dura mais também.',
  Pilotar: 'Conduzir avião, barco ou parecido. Cada tipo é uma perícia.',
  Prestidigitação: 'Mão leve: esconder, trocar, bater carteira, truque de carta.',
  'Primeiros Socorros': 'Cuidado imediato. Devolve 1 de Vida e segura quem está morrendo.',
  Psicanálise:
    'Tratar a mente com conversa longa. Ajuda a passar pela insanidade e a recuperar Sanidade.',
  Psicologia: 'Ler a pessoa: se mente, o que sente, o que evita dizer.',
  Rastrear: 'Seguir pegada e rastro no chão, no mato, na poeira.',
  Saltar: 'Pular vão, cair direito, alcançar a beirada.',
  Sobrevivência: 'Achar água, abrigo e comida em um tipo de lugar. Escolha qual.',
  'Usar Bibliotecas': 'Achar informação em livro, jornal e arquivo. Costuma levar quatro horas.',
  'Usar Computadores': 'Ir além do uso comum: recuperar arquivo, invadir, programar.',
  'Conduzir Carruagem': 'Guiar carruagem ou charrete em rua cheia e em fuga.',
  'Conduzir Carroça': 'Guiar carroça ou diligência sem perder a carga nem os cavalos.',
  Etiqueta: 'Saber como agir, o que vestir e o que nunca dizer em cada roda social.',
  'Lutar (Espada)': 'Lutar com espada, sabre ou lâmina longa.',
  Jogatina: 'Cartas, dados e blefe. Também percebe quem está roubando.',
  Laçar: 'Prender bicho ou gente com o laço, a pé ou a cavalo.',
  'Lidar com Animais': 'Acalmar, treinar e comandar bicho.',
  Artilharia: 'Mirar e disparar canhão, morteiro e arma de equipe.',
  Demolições: 'Montar e desarmar explosivo.',
  Paraquedismo: 'Saltar, controlar a queda e pousar inteiro.',
  'Pilotar Drones': 'Controlar drone à distância e usar o que ele vê.',
  'Atividade em Vácuo': 'Mover-se e trabalhar em traje, sem ar e sem peso.',
  'Conviver com IA': 'Conversar com máquina inteligente, notar mentira e achar o limite dela.',
  'Pesquisa em Rede': 'Achar o dado certo em rede fechada, arquivo morto e registro de empresa.',
  'Arco e Besta': 'Atirar flecha ou virote.',
  Religião: 'Conhecer escritura, rito, santo e heresia.',
  'Ler e Escrever': 'Ler e escrever, coisa rara nesta época.',
  'Outros Reinos': 'Saber de terras distantes: costume, rota, senhor e perigo.',
};

const DESCRICOES_POR_TIPO: readonly (readonly [RegExp, string])[] = [
  [/^Ciência \((.+)\)/, 'Conhecimento científico de $1: identificar, analisar e tirar conclusão.'],
  [
    /^Arte e Ofício \((.+)\)/,
    'Fazer bem: $1. Serve para criar, para viver disso e para julgar o trabalho dos outros.',
  ],
  [
    /^Língua \((.+)\)/,
    'Falar, ler e escrever em $1. Um teste costuma bastar por texto ou conversa difícil.',
  ],
  [/^Pilotar \((.+)\)/, 'Conduzir $1 com tempo ruim, avaria ou perseguição.'],
  [/^Sobrevivência \((.+)\)/, 'Ficar vivo neste ambiente: $1. Água, abrigo, comida e rumo.'],
  [/^Lutar \((.+)\)/, 'Lutar usando $1. Também serve para revidar.'],
  [/^Armas de Fogo \((.+)\)/, 'Atirar com $1.'],
];

export const descricaoDaPericia = (nome: string, minha?: string) =>
  minha ||
  DESCRICOES[nome] ||
  (() => {
    for (const [chave, valor] of DESCRICOES_POR_TIPO) {
      const d = chave.exec(nome);
      if (d) {
        return valor.replace('$1', d[1].toLowerCase());
      }
    }
    return '';
  })();

export const nomeNaEpoca = (nome: string, epoca: Epoca) => epoca.al?.[nome] ?? nome;
