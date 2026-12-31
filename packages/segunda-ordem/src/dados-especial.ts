/* Cenas especiais prontas: perseguição e furtividade. */
import type { Dd } from './base';
import type { Fu, Pg } from './tipos';
const P = (n: string, x: string, dt: number, me: number[], o: Partial<Pg> = {}): Pg => ({
  n,
  x,
  dt,
  me,
  da: '1d6',
  mo: 'dano',
  cab: false,
  rod: 1,
  fim: false,
  L: {},
  ...o,
});
const F = (n: string, x: string, pe: Dd, ar: [string, number][], o: Partial<Fu> = {}): Fu => ({
  n,
  x,
  pe,
  de: 10,
  ar,
  mk: 0,
  dn: '',
  rod: 1,
  nd: 0,
  ult: '',
  fim: false,
  alvo: '',
  L: {},
  ...o,
});
export const PGS: Pg[] = [
  P(
    'A enxurrada',
    'O Aughisk. A água vem de todo lado, e há uma luz num pedaço de terra firme. Quem é pego cai e sofre dano a cada rodada, até o fim.',
    10,
    [0, 5, 15, 25],
    { mo: 'cai' },
  ),
  P(
    'Fuga do Ellén Trechend',
    'As Três Cabeças da Morte. A vila está à vista. Nas rodadas 3 e 4, ele pega só quem estiver por último. Na 5, todos que não chegarem.',
    10,
    [0, 0, 15, 20, 30],
    { mo: 'pega', cab: true },
  ),
  P(
    'Fuga na rua',
    'Alguém corre atrás do grupo, e quem fica para trás apanha.',
    10,
    [0, 8, 16, 24],
  ),
  P('Fuga na mata fechada', 'Raiz, barranco e galho na cara.', 13, [0, 6, 14, 22, 30]),
];
export const FUS: Fu[] = [
  F(
    'Nas profundezas da mata',
    'As Três Cabeças da Morte. Três áreas até a gruta. No bosque: atravessar (2 avanços) é Acrobacia DT 10, e dar a volta (1) é DT 7. No rio: tronco, com equilíbrio, ou nadar, Atletismo DT 10. Na encosta: descer andando (2) é Atletismo DT 10, e engatinhando (1) é DT 7.',
    6,
    [
      ['Bosque dos espinheiros', 4],
      ['Rio de brumas', 3],
      ['Encosta escura', 4],
    ],
    { de: 7, dn: '1d6' },
  ),
  F(
    'O dobre de finados',
    'A Noite do Krampus. Nada fere o Krampus enquanto houver marcador de ódio. Cada rodada sem ninguém descoberto tira um.',
    10,
    [['Praça', 30]],
    { mk: 3 },
  ),
  F(
    'Esconder até ir embora',
    'A criatura procura por algumas rodadas e desiste. Cada rodada escondido conta como um avanço.',
    6,
    [['Escondidos', 5]],
  ),
  F('Entrar sem ser visto', 'Um lugar vigiado, em três partes.', 8, [
    ['Muro e jardim', 2],
    ['Corredores', 3],
    ['A sala certa', 2],
  ]),
];
/** O que quem procura faz, de 1 a 10. */
export const ALG = [
  '',
  'Você diz dois números',
  'Chega perto demais de alguém',
  'Procura todos',
  'Procura todos',
  'Procura todos',
  'Procura todos',
  'Procura todos',
  'Vai em cima de alguém',
  'Procura alguém',
  'Para um instante',
];
const E: Dd[] = [4, 6, 8, 10, 12];
const up = (d: Dd, n: number): Dd => E[Math.min(4, E.indexOf(d) + n)] ?? 12;
/** Os dados que ele rola em cada caso. mx: o maior dado de esconderijo da pessoa. */
export const dadosA = (n: number, pe: Dd, mx: Dd = 6): Dd[] => {
  const r = (d: Dd, q: number) => Array.from({ length: q }, () => d);
  if (n === 3) return r(up(pe, 2), 1);
  if (n === 4) return r(up(pe, 1), 2);
  if (n === 5) return r(pe, 3);
  if (n === 6) return r(up(pe, 1), 1);
  if (n === 7) return r(pe, 2);
  if (n === 8) return mx >= 12 ? r(up(pe, 3), 1) : mx === 10 ? r(up(pe, 2), 2) : r(up(pe, 1), 3);
  if (n === 9) return mx >= 12 ? r(up(pe, 2), 1) : mx === 10 ? r(up(pe, 1), 2) : r(pe, 3);
  return [];
};
/** Avisos do mestre por rodada, presos à cena da missão. */
export const AVISO: Record<string, Record<number, Record<number, string>>> = {
  'O Aughisk': {
    3: {
      1: 'O aughisk ataca de perto o mais forte. No começo, todos perdem 2d6 PD, e Disciplina DT 10 corta pela metade.',
      2: 'Investida Equina. Os afogados se erguem e gastam a rodada chegando.',
      3: 'Ele começa a Enxurrada da Morte. Os afogados já atacam.',
      4: 'A onda varre a ilhota: Acrobacia DT 13, 1d6 se passar e 2d6 e caído se falhar. Mais afogados.',
      5: 'O ciclo recomeça: ataque de perto.',
      6: 'Investida Equina, e mais afogados.',
      7: 'Outra Enxurrada começa.',
    },
    2: {
      2: 'No fim desta rodada, a silhueta do aughisk aparece na névoa.',
      3: 'Última rodada livre.',
    },
  },
  'As Três Cabeças da Morte': {
    1: {
      6: 'Um cheiro de água parada e carniça vem da entrada.',
      7: 'Rosnados baixos ecoam na gruta.',
      8: 'Sombras na parede. Última rodada antes das crias.',
      9: 'As crias chegam. Passe para a próxima cena.',
    },
    2: {
      1: 'Rodada para se preparar. Dois personagens podem fechar a entrada.',
      2: 'Primeira leva: uma cria por personagem.',
      5: 'Segunda leva: uma cria a mais por personagem.',
      8: 'Outra leva, maior ainda. Se esqueceram da chama, Intuição DT 10.',
      11: 'Mais uma leva.',
    },
  },
  'O Ídolo de Pedra': {
    1: {
      4: 'O símbolo pulsa. No fim da rodada, cada um perde 1 PD, a menos que machuque outro marcado.',
      7: 'Pulsa de novo. Agora são 2 PD.',
      10: 'Os órgãos se reviram. Agora são 2 PV e 3 PD.',
      13: 'Os corpos no porão se contorcem. É a última rodada para escapar.',
      14: 'Os corpos se erguem. Cada um alcança o personagem mais perto e o absorve.',
      15: 'Cada corpo leva mais um, enquanto houver mais de dois vivos.',
    },
  },
};
