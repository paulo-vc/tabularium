import type { Chave } from './tipos';

/** Chave, sigla, nome e o traço de quem tem pouco e de quem tem muito. */
export const CARACTERISTICAS: readonly (readonly [Chave, string, string, string, string])[] = [
  ['for', 'FOR', 'Força', 'Franzino', 'Forte como um touro'],
  ['con', 'CON', 'Constituição', 'Vive doente', 'Aguenta tudo'],
  ['des', 'DES', 'Destreza', 'Desajeitado', 'Mãos firmes'],
  ['int', 'INT', 'Inteligência', 'Distraído', 'Não esquece nada'],
  ['pod', 'POD', 'Poder', 'Impressionável', 'Vontade de ferro'],
  ['car', 'CAR', 'Carisma', 'Seco', 'Todos escutam'],
];

export const ANTINATURAL = 'Antinatural';

export const ARMAS_DE_FOGO = 'Armas de Fogo';

export const ARMAS_BRANCAS = 'Armas Brancas';

export const LUTA = 'Luta Desarmada';

export const ARMAS_PESADAS = 'Armas Pesadas';

export const PERICIAS: readonly (readonly [string, number, string])[] = [
  ['Contabilidade', 10, 'Achar a fraude no balanço e o dinheiro que não devia estar ali.'],
  [
    'Alerta',
    20,
    'Perceber o perigo antes: passo, reflexo, silêncio de repente. Rola sem você procurar.',
  ],
  ['Antropologia', 0, 'Entender um povo vivo: costume, parentesco, tabu.'],
  ['Arqueologia', 0, 'Ler ruína e objeto antigo: idade, uso, se foi mexido.'],
  ['Artilharia', 0, 'Operar canhão, morteiro e míssil.'],
  ['Atletismo', 30, 'Correr, saltar, escalar, arremessar.'],
  ['Burocracia', 10, 'Fazer o sistema andar: verba, autorização, e a ficha que sumiu.'],
  ['Computação', 0, 'Invadir, recuperar, programar. Usar um celular não pede teste.'],
  ['Criminologia', 10, 'Pensar como o criminoso e saber como o crime funciona.'],
  ['Demolições', 0, 'Montar e desarmar explosivo, e saber onde pôr.'],
  ['Disfarce', 10, 'Ser outra pessoa por um tempo.'],
  ['Esquiva', 30, 'Sair da frente. Contra tiro, só ajuda a chegar na cobertura.'],
  ['Dirigir', 20, 'Perseguir, fugir e não capotar.'],
  [ARMAS_DE_FOGO, 20, 'Pistola, fuzil, espingarda.'],
  ['Primeiros Socorros', 10, 'Estancar e estabilizar na hora. Cura 1d4 de Vida.'],
  ['Perícia Forense', 0, 'Colher prova, ler a cena, montar o que aconteceu. Também limpa a sua.'],
  ['Maquinário Pesado', 10, 'Trator, guindaste, escavadeira, tanque.'],
  [ARMAS_PESADAS, 0, 'Metralhadora fixa, lança-foguete, lança-granada.'],
  ['História', 10, 'Fatos, arquivos e o que ficou de fora do livro.'],
  ['Ler Pessoas', 10, 'Notar mentira, medo e intenção. Também recruta informante.'],
  ['Direito', 0, 'Usar a lei e fugir dela.'],
  ['Medicina', 0, 'Diagnosticar, tratar doença, achar a causa da morte.'],
  [ARMAS_BRANCAS, 30, 'Faca, bastão, machado.'],
  ['Navegação', 10, 'Achar o rumo com ou sem GPS.'],
  [
    'Ocultismo',
    10,
    'O que as pessoas acreditam: seita, símbolo, conspiração. Não explica o que é real.',
  ],
  ['Persuasão', 20, 'Convencer, negociar, interrogar.'],
  ['Farmácia', 0, 'Remédio, droga e veneno.'],
  ['Psicoterapia', 10, 'Acalmar uma crise e tratar a mente em casa.'],
  ['Cavalgar', 10, 'Montar e controlar o animal com medo.'],
  ['Busca', 20, 'Achar o escondido quando se procura de propósito.'],
  ['Sinais', 0, 'Grampo, cifra, rádio, interceptação.'],
  ['Furtividade', 10, 'Não ser visto, nem ouvido, nem notado.'],
  ['Cirurgia', 0, 'Abrir e consertar por dentro. Precisa de lugar e de tempo.'],
  ['Sobrevivência', 10, 'Água, abrigo, rastro, clima.'],
  ['Natação', 20, 'Nadar de verdade, com roupa e pressa.'],
  [LUTA, 40, 'Soco, imobilização, estrangulamento.'],
  [
    ANTINATURAL,
    0,
    'O que você entendeu do que não devia existir. Cada ponto baixa o seu máximo de Sanidade. Não se escolhe na criação.',
  ],
];

/** Os exemplos e a descrição, com `$1` no lugar do nome. */
export const ESPECIALIDADES: Record<string, [string[], string]> = {
  Arte: [
    ['Atuação', 'Desenho', 'Escrita', 'Falsificação', 'Fotografia', 'Música'],
    'Criar e julgar arte: $1.',
  ],
  Ofício: [
    [
      'Chaveiro',
      'Carpintaria',
      'Eletricista',
      'Eletrônica',
      'Mecânico',
      'Armeiro',
      'CFTV e alarmes',
    ],
    'Fazer e consertar: $1.',
  ],
  Ciência: [
    ['Biologia', 'Botânica', 'Física', 'Genética', 'Geologia', 'Matemática', 'Química'],
    'Conhecimento de $1: analisar e concluir.',
  ],
  'Ciência Militar': [['Terra', 'Mar', 'Ar'], 'Tática, hierarquia e equipamento: $1.'],
  Pilotar: [['Avião', 'Helicóptero', 'Barco', 'Drone'], 'Pilotar $1 em situação ruim.'],
  Língua: [
    ['Inglês', 'Espanhol', 'Árabe', 'Russo', 'Mandarim', 'Francês', 'Latim', 'Alemão', 'Guarani'],
    'Falar e ler $1. Com 50, passa por fluente.',
  ],
};
