/* De qual perfil é cada habilidade, e o que ela faz. Serve para separar a biblioteca. */
import type { Hb } from './base';
import { habP, type F } from './tipos';
import { JEITO, VJ } from './simbolos';
export type Pf = 'Executor' | 'Analista' | 'Vigilante' | 'Todos';
export const PFS: [Pf, string, string, string][] = [
  ['Executor', '#b83417', 'luta', 'Força, risco e golpe'],
  ['Analista', '#4379c6', 'perc', 'Estudo, pista e plano'],
  ['Vigilante', '#4d8f30', 'escudo', 'Cuidado, reflexo e proteção'],
  ['Todos', '#8b909c', 'dado', 'Combina com qualquer perfil'],
];
const J = (p: Pf, s: string) =>
  s
    .trim()
    .split(/\s+/)
    .map((k) => [k, p] as const);
const K = new Map<string, Pf>([
  ...J(
    'Executor',
    'imph imp1 imp2 imp4 impk imp3 imf esf foc inc lin par est ff1 ult cas inq isb lob ant seg gua mao',
  ),
  ...J(
    'Analista',
    'avah ava ana anak ana3 lei fm1 cot fm2 olh amo var pla jav olc arh hrb cha faro',
  ),
  ...J(
    'Vigilante',
    'proh pro1 pro2 prok pro3 fe1 men tem mev esq cur crv soc san esc can jur sor fon fle',
  ),
]);
const N: Record<string, Pf> = Object.fromEntries(
  [
    [
      'Executor',
      'Duro na Queda|Pernas Boas|Golpe Pesado|Mira Paciente|Não Desisto|Dente por Dente|No Embalo|Pé na Porta|Presença|Não Passa|Último de Pé',
    ],
    [
      'Analista',
      'Memória de Elefante|Mala Pronta|Segunda Profissão|Caderno de Campo|Escuta o Que Eu Digo|Eu Sabia que Ia|Ponto Fraco|Olho Treinado|Ligar os Pontos|Caso Encerrado|Mão Firme|Troca Justa|Voz Dupla',
    ],
    [
      'Vigilante',
      'Mente Fechada|Cobertura|Fôlego Curto, Cabeça Fria|Conversa Mole|Um Olho Aberto|Eu Avisei|Mão no Ombro|Saída de Emergência|Mãos Limpas|Respira Comigo|Hoje Não|Passo Leve|De Costas|Nunca Estive Aqui',
    ],
  ].flatMap(([p, l]) => l.split('|').map((n) => [n, p as Pf])),
);
const JP: Record<string, Pf> = {
  lut: 'Executor',
  inv: 'Analista',
  ocu: 'Analista',
  fal: 'Vigilante',
  fur: 'Vigilante',
  cui: 'Vigilante',
  ver: 'Todos',
};
const voc = (h: Hb) =>
  VJ[h.de.replace(/^Vocação: /, '')] ?? (h.k.startsWith('v_') ? VJ[h.n] : undefined);
/** De onde a habilidade vem: do perfil, de uma vocação ou de um nível. */
export type Tp = 'perfil' | 'voc' | 'geral';
export const tpDe = (h: Hb): Tp =>
  h.g === 'Perfil' || /^(Executor|Analista|Vigilante)$/.test(h.de)
    ? 'perfil'
    : h.g === 'Poderes' || h.de === 'Qualquer um' || h.g === 'Minhas'
      ? 'geral'
      : 'voc';
export const pfDe = (h: Hb): Pf =>
  (h as { p?: Pf }).p ?? K.get(h.k) ?? N[h.n] ?? (voc(h) ? JP[voc(h)![0]] : 'Todos');
/** O que a habilidade faz: título e símbolo. */
export const FAZ: [string, string, string][] = [
  ['cura', 'Curar e recuperar', 'coracao'],
  ['dano', 'Bater mais forte', 'impacto'],
  ['defe', 'Aguentar e proteger', 'escudo'],
  ['acao', 'Agir mais', 'raio'],
  ['desc', 'Descobrir', 'pesq'],
  ['dado', 'Somar ou trocar dado', 'dado'],
  ['outr', 'Outros truques', 'cartas'],
  ['base', 'A do perfil', 'estrela'],
];
const FN: Record<string, string> = {
  Estoico: 'defe',
  'Último de Pé': 'defe',
  'Não Passa': 'dano',
  'Dente por Dente': 'dado',
  'Ímpeto Fervilhante': 'dado',
  'Precaução Cirúrgica': 'dado',
  'Posição de Combate': 'acao',
  'Respira Comigo': 'cura',
  'Arremessar Abelhas': 'dano',
  Mentoria: 'dado',
  Mentor: 'dado',
  Observador: 'desc',
  'Troca Justa': 'outr',
};
const BASE = /^(Ímpeto|Avaliação|Análise|Prontidão)$/;
export const fazDe = (h: Hb): string => {
  const x = h.x.replace(/[*{}]/g, '');
  if (BASE.test(h.n)) return 'base';
  if (FN[h.n]) return FN[h.n];
  if (
    /recuper\w* .{0,40}(PV|PD|\dp?)|devolver|\bcura\b|preparad|tratar|com 1 PV/i.test(x) &&
    !/^Quando descobre/.test(x)
  )
    return 'cura';
  if (
    /dano (delas|dele|vira)|causa\w* \+|de dano\b(?!.*(tirar|levar))|seu dano|corpo a corpo/i.test(
      x,
    )
  )
    return 'dano';
  if (
    /armadura|lesão|trauma|atacado|\+\d+ P[VD]|no lugar dele|tirar 5|surpresa|Pavor|passo a menos|não perde PD|dano dele/i.test(
      x,
    )
  )
    return 'defe';
  if (
    /mais uma ação|agir|rodada só sua|uma rodada|ação extra|ação a mais|mova-se|suma da|dois rituais|ação livre para/i.test(
      x,
    )
  )
    return 'acao';
  if (/mestre|pista|investiga|examin|descob|fraqueza|rastro|informação|analisa uma/i.test(x))
    return 'desc';
  if (/soma|passo|de novo|\[\d+\]|marcador/i.test(x)) return 'dado';
  return 'outr';
};
/** O recurso de cada perfil, e quem gasta ele. */
export const REC: Record<string, [string, string]> = {
  Executor: ['Ímpeto', 'chama'],
  Analista: ['Análise', 'perc'],
  Vigilante: ['Prontidão', 'raio'],
};
export const recDe = (h: { n: string; x: string }): Pf | '' =>
  /ímpeto/i.test(h.x)
    ? 'Executor'
    : /marcador|analisa|analisou/i.test(h.x)
      ? 'Analista'
      : /Prontidão/.test(h.x) || h.n === 'Prontidão'
        ? 'Vigilante'
        : '';
/** Perfil a que a habilidade está presa. Vazio: qualquer pessoa usa. */
export const soPf = (h: Hb): Pf | '' => recDe(h) || (tpDe(h) === 'perfil' ? pfDe(h) : '');
export const corH = (h: Hb): string => {
  const p = soPf(h),
    v = voc(h);
  return p ? corPf(p) : v ? JEITO[v[0]][1] : '#8b909c';
};
export const icDe = (h: Hb): string => voc(h)?.[1] ?? FAZ.find((q) => q[0] === fazDe(h))![2];
export const corPf = (p: Pf) => PFS.find((q) => q[0] === p)![1];
/** Tira as repetidas. A do perfil fica só na versão das regras da ficha. */
export const semRep = (l0: Hb[], f: F): Hb[] => {
  const G =
      ({ krampus: 'Krampus', vigilia: 'Vigília', higan: 'Higan' } as Record<string, string>)[
        f.modo
      ] ?? (f.nv >= 6 ? 'Ato II' : 'Ato I'),
    l = [...l0].sort((a, b) => Number(b.g === G) - Number(a.g === G)),
    v = new Set<string>(),
    b = new Set(
      (['Executor', 'Analista', 'Vigilante'] as const).map((p) => habP(p, f.modo, f.nv)?.k),
    );
  return l.filter((h) => {
    if (BASE.test(h.n) && !b.has(h.k)) return false;
    if (v.has(h.n)) return false;
    v.add(h.n);
    return true;
  });
};

/** No Higan o marcador vale um d4, e não 1 ponto. Quem dava marcador de graça passa a dar menos. */
const HGA: Record<string, [string, string]> = {
  'Análise Instintiva': ['No começo de cada cena, você ganha *1 marcador* [4].', 'Ganha *2*.'],
  'Análise Rápida': [
    '*Uma vez por rodada*, gaste *2 PD* para ganhar *1 marcador* [4].',
    'Custa *1 PD*.',
  ],
  'Ponto Fraco': [
    '*Uma vez por cena*, quando *acerta* um ataque, ganha *1 marcador* [4].',
    '*Duas vezes* por cena.',
  ],
};
export const noHigan = (h: Hb): Hb => {
  const z = h.g === 'Perfil' ? HGA[h.n] : undefined;
  return z
    ? { ...h, x: z[0], ap: z[1], ...(h.n === 'Análise Rápida' ? { uso: { pd: 2 } } : {}) }
    : h;
};
