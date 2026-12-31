/* Desafios de acesso: o que cada um pede e os exemplos das missões. */
import type { Dd } from './base';
import { uid, type Df, type Kd } from './tipos';
export const TDF: Record<Kd, { n: string; ic: string; x: string; r: string }> = {
  arr: {
    n: 'Arrombar',
    ic: 'arr',
    x: 'Na força, com barulho',
    r: 'Gaste uma ação e 1 PV e teste *Atletismo*. Se passar, some o *maior dado* até chegar na meta. O barulho pode chamar atenção.',
  },
  des: {
    n: 'Destrancar',
    ic: 'cad',
    x: 'Descobrir a senha da tranca',
    r: 'A tranca tem uma senha escondida. Ponha os números que quiser: a ficha diz se cada um precisa ser *mais alto*, *mais baixo* ou se está *exato*. O dado de *Crime* dá de uma a cinco tentativas por ação. Se a tranca chegar ao limite, ela quebra, e só dá para arrombar.',
  },
  hat: {
    n: 'Hackear',
    ic: 'hat',
    x: 'Sequência de dados',
    r: 'Role um dado de cada vez. Cada número precisa ser *igual ou maior* que o anterior. O primeiro é um d4, e depois você pode subir o dado até o seu valor de *Mente*. *Tecnologia* deixa rolar de novo de um a quatro dados.',
  },
  has: {
    n: 'Adivinhar a senha',
    ic: 'has',
    x: 'Perguntas sobre o dono',
    r: 'Responda sobre a pessoa que criou a senha. O dado de *Intuição* diz quantos erros você aguenta: de uma a cinco tentativas.',
  },
  equ: {
    n: 'Equilibrar-se',
    ic: 'equ',
    x: 'Passo a passo, sem cair',
    r: 'Role *2d10* e compare. Se forem iguais ou tiverem *1 de diferença*, você se equilibra. Se não, gaste dados de equilíbrio, que são d4, somando num dos dois. Você tem metade do dado de *Acrobacia* em d4 para a travessia inteira.',
  },
  esc: {
    n: 'Escalar',
    ic: 'esc',
    x: 'Com calma ou depressa',
    r: 'Teste *Atletismo* a cada ação. Com calma, soma o *menor dado*. Depressa, a dificuldade sobe, e soma o *maior*. Falhou por 3 ou mais, cai e perde PV igual aos pontos que já tinha.',
  },
  alc: {
    n: 'Alcançar',
    ic: 'alc',
    x: 'Um salto ou um aperto',
    r: 'Com segurança, gasta *duas ações*, e a falha causa o *menor dado* de dano. No risco, gasta *uma*, a dificuldade sobe 3, e a falha causa o *maior*.',
  },
  sus: {
    n: 'Sustentar',
    ic: 'sus',
    x: 'Segurar o peso',
    r: 'Gaste uma ação e 1 PV e teste *Atletismo*. Para continuar segurando, teste de novo a cada rodada, com *um passo a menos* cada vez. Se falhar, quem estiver embaixo é esmagado.',
  },
  est: {
    n: 'Teste estendido',
    ic: 'lista',
    x: 'Vários testes, uma meta',
    r: 'Cada um testa a perícia que souber explicar. Quem passa soma o *maior dado*. Três falhas e acabou.',
  },
};
export const nivT = (d: Dd) => ({ 4: 1, 6: 2, 8: 3, 10: 4, 12: 5, 20: 5 })[d],
  reT = (d: Dd) => ({ 4: 0, 6: 1, 8: 2, 10: 3, 12: 4, 20: 4 })[d];
export const novoDf = (o: Partial<Df> = {}): Df => {
  const d: Df = {
    id: uid(),
    k: 'arr',
    n: '',
    on: '',
    dt: 7,
    mp: 10,
    mt: 3,
    nd: 3,
    dd: 6,
    sen: [],
    per: [],
    x: '',
    dr: 3,
    qd: '1d4',
    um: false,
    pk: '',
    pt: 0,
    fa: 0,
    ok: 0,
    log: [],
    ...o,
  };
  if (d.k === 'des' && !d.sen.length)
    d.sen = Array.from({ length: d.nd }, () => 1 + Math.floor(Math.random() * d.dd));
  return d;
};
type D = Partial<Df>;
/** Os desafios de cada missão, presos ao ponto de interesse. */
export const DFM: Record<string, D[]> = {
  'O Ídolo de Pedra': [
    { k: 'arr', n: 'Porta do Depósito A', on: 'Depósitos gradeados', dt: 10, mp: 10 },
    { k: 'des', n: 'Tranca do Depósito A', on: 'Depósitos gradeados', nd: 3, dd: 6, mt: 3 },
    { k: 'arr', n: 'Porta do Depósito B', on: 'Depósitos gradeados', dt: 7, mp: 10 },
    { k: 'des', n: 'Tranca do Depósito B', on: 'Depósitos gradeados', nd: 3, dd: 6, mt: 3 },
    { k: 'arr', n: 'Correntes do Edgar', on: 'Altar', dt: 10, mp: 10 },
    { k: 'des', n: 'Cadeado do Edgar', on: 'Altar', nd: 4, dd: 4, mt: 2 },
    {
      k: 'alc',
      n: 'Símbolo do teto',
      on: 'Altar',
      dt: 7,
      pk: 'acro',
      x: 'Precisa subir no altar molhado.',
    },
    {
      k: 'arr',
      n: 'Armário de metal',
      on: 'Armário de metal',
      dt: 7,
      mp: 10,
      x: 'Se arrombar, o ídolo lá dentro quebra.',
    },
    { k: 'des', n: 'Cadeado do armário', on: 'Armário de metal', nd: 5, dd: 6, mt: 3 },
    {
      k: 'has',
      n: 'Celular do Gustavo',
      on: 'Celular',
      per: [
        ['Qual é o nome completo dele?', 'Gustavo Alves de Campos'],
        ['Quando ele nasceu?', '07/06/1978'],
        ['Qual é o nome da esposa ou da filha?', 'Olívia | Laura'],
        ['Quando ele se casou, ou quando a filha nasceu?', '10/08/1997 | 02/09/2015'],
      ],
    },
    { k: 'hat', n: 'Computador bagunçado', on: 'Computador', nd: 4 },
    { k: 'hat', n: 'Painel de luz confuso', on: 'Depósitos gradeados', nd: 4 },
    {
      k: 'alc',
      n: 'Grade do duto de ar',
      on: 'Estante de livros',
      dt: 7,
      pk: 'acro',
      x: 'Depois ainda precisa arrombar a grade: DT 7, meta 10.',
    },
    {
      k: 'sus',
      n: 'Estante emperrada',
      on: 'Estante de livros',
      dt: 7,
      qd: '1d4',
      x: 'Passa uma pessoa por rodada.',
    },
    {
      k: 'has',
      n: 'Senha da porta',
      on: 'Porta de saída',
      per: [['Seis números', '160322']],
      x: 'Três erros travam a tranca por 2 rodadas.',
    },
    { k: 'des', n: 'Cadeado do freezer', on: 'Freezer', nd: 4, dd: 6, mt: 4 },
    { k: 'arr', n: 'Freezer', on: 'Freezer', dt: 7, mp: 12 },
  ],
  'O Aughisk': [
    { k: 'arr', n: 'Erguer a carroça', on: 'Carroça', dt: 10, mp: 1, x: 'Basta passar uma vez.' },
    { k: 'esc', n: 'Subir a pilha de pedras', on: 'Pilha de pedras', dt: 6, mp: 10, dr: 2 },
  ],
  'As Três Cabeças da Morte': [
    { k: 'alc', n: 'Plataforma elevada', on: 'Plataforma elevada', dt: 7, pk: 'atle' },
    { k: 'arr', n: 'Baú romano', on: 'Plataforma elevada', dt: 10, mp: 20 },
    {
      k: 'des',
      n: 'Tranca do baú romano',
      on: 'Plataforma elevada',
      nd: 4,
      dd: 12,
      sen: [11, 7, 9, 5],
      mt: 6,
    },
    { k: 'equ', n: 'Escadaria molhada', on: 'Escadaria natural', nd: 3, qd: '1d4' },
    { k: 'sus', n: 'Monólito', on: 'Monólito', dt: 10, qd: '2d6' },
    {
      k: 'equ',
      n: 'Tronco sobre o rio',
      on: '',
      nd: 3,
      qd: '1d4',
      x: 'É do rio de brumas, na primeira cena.',
    },
  ],
  'A Noite do Krampus': [
    {
      k: 'est',
      n: 'Esvaziar a praça',
      on: 'Igreja e praça',
      dt: 7,
      mp: 50,
      mt: 3,
      um: true,
      x: 'Menos de 20 pontos: três grupos de civis ficam. De 20 a 34: dois, e cada um recupera 1 PD. De 35 a 49: um, e 2 PD. 50 ou mais: praça vazia, e 3 PD.',
    },
  ],
};
export const PRONT: [string, D[]][] = [
  [
    'Portas e trancas',
    [
      { k: 'arr', n: 'Porta de apartamento', dt: 7, mp: 10 },
      { k: 'arr', n: 'Porta reforçada', dt: 10, mp: 20 },
      { k: 'des', n: 'Fechadura comum', nd: 3, dd: 6, mt: 4 },
      { k: 'des', n: 'Porta de loja', nd: 4, dd: 8, mt: 6 },
      { k: 'des', n: 'Cofre de banco', nd: 5, dd: 12, mt: 8 },
    ],
  ],
  [
    'Aparelhos',
    [
      { k: 'hat', n: 'Computador de casa', nd: 4 },
      { k: 'hat', n: 'Rede de empresa', nd: 5 },
      { k: 'hat', n: 'Rede grande', nd: 6 },
      { k: 'hat', n: 'Servidor do governo', nd: 7 },
      {
        k: 'has',
        n: 'Celular bloqueado',
        per: [
          ['Qual é o nome do bicho de estimação?', 'Bento'],
          ['Em que ano a pessoa nasceu?', '1984'],
        ],
      },
    ],
  ],
  [
    'Lugares',
    [
      { k: 'equ', n: 'Telhado molhado', nd: 3, qd: '2d6' },
      { k: 'equ', n: 'Viga estreita', nd: 5, qd: '3d6' },
      { k: 'esc', n: 'Barranco', dt: 7, mp: 10 },
      { k: 'esc', n: 'Parede de prédio', dt: 10, mp: 25 },
      { k: 'alc', n: 'Salto entre sacadas', dt: 10, pk: 'acro' },
      { k: 'sus', n: 'Portão de garagem', dt: 10, qd: '2d6' },
    ],
  ],
  [
    'Tarefas longas',
    [
      { k: 'est', n: 'Achar o esconderijo da gangue', dt: 10, mp: 35, um: true },
      { k: 'est', n: 'Decifrar um livro antigo', dt: 10, mp: 50 },
    ],
  ],
];
