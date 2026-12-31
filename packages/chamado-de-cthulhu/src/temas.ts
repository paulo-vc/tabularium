import type { CSSProperties } from 'react';
import type { Epoca, Tema } from './tipos';
import { FUNDOS } from './fundos';

export const ESTILOS: readonly (readonly [string, string, string, Tema])[] = [
  ['pad', 'Da ambientação', 'O desenho de cada época, como veio.', {}],
  [
    'grim',
    'Grimório',
    'Moldura dupla, letra antiga e margem de livro velho.',
    { h: 28, s: 38, ac: '#e3b872', ft: 'IM Fell English SC', fun: 'med', cl: 6 },
  ],
  [
    'jor',
    'Manchete',
    'Jornal de madrugada: preto, branco e coluna fina.',
    { h: 220, s: 5, ac: '#f1eee4', ft: 'Abril Fatface', fun: 'nada', cl: 5 },
  ],
  [
    'abis',
    'Profundezas',
    'Cantos redondos e luz de bicho do fundo do mar.',
    { h: 194, s: 64, ac: '#6ff0e0', ft: 'Shippori Mincho B1', fun: 'jap', cl: 5 },
  ],
  [
    'ama',
    'Rei amarelo',
    'Teatro vazio, cortina e um amarelo que não devia estar ali.',
    { h: 46, s: 46, ac: '#ffd23f', ft: 'Limelight', fun: 'a20', cl: 5 },
  ],
  [
    'maq',
    'Relato datilografado',
    'Máquina de escrever e campo pontilhado.',
    { h: 150, s: 12, ac: '#dcd6b4', ft: 'Special Elite', fb: 'Special Elite', fun: 'nada', cl: 6 },
  ],
];

export const LETRAS_DE_TITULO = [
  'Limelight',
  'IM Fell English SC',
  'Bangers',
  'Abril Fatface',
  'Shippori Mincho B1',
  'Rye',
  'Black Ops One',
  'Special Elite',
  'Orbitron',
  'UnifrakturCook',
  'Barlow Semi Condensed',
  'Source Serif 4',
];

export const LETRAS_DE_TEXTO: readonly (readonly [string, string])[] = [
  ['Source Serif 4', 'Livro'],
  ['Barlow Semi Condensed', 'Lisa e estreita'],
  ['Atkinson Hyperlegible', 'Fácil de ler'],
  ['Special Elite', 'Máquina de escrever'],
  ['Shippori Mincho B1', 'Fina'],
];

export const CORES: readonly (readonly [string, number, number, string])[] = [
  ['Abismo', 196, 60, '#6fe0d8'],
  ['Musgo', 110, 30, '#cfe07a'],
  ['Vinho', 340, 48, '#f0b5a0'],
  ['Rei amarelo', 48, 44, '#ffd84a'],
  ['Lavanda', 262, 34, '#cbb4ff'],
  ['Ferrugem', 14, 52, '#ffae6b'],
  ['Gelo', 205, 26, '#bfe3ff'],
  ['Carvão', 220, 6, '#f2efe8'],
];

export const NOMES_DE_FUNDO = ['nada', ...Object.keys(FUNDOS)];

export const AMOSTRA = 'Arkham';

export const MOLDURAS: readonly (readonly [string, string])[] = [
  ['', 'Retrato'],
  ['polaroid', 'Revelada'],
  ['oval', 'Medalhão'],
  ['sem', 'Sem moldura'],
];

const ESCALA_DA_LETRA: Record<string, number> = {
  UnifrakturCook: 1.15,
  Bangers: 1.1,
  'Black Ops One': 0.9,
  Orbitron: 0.86,
};

export const DETALHES: readonly (readonly [string, string])[] = [
  ['im', 'Desenho dos atributos'],
  ['pc', 'Bom e extremo embaixo'],
  ['sb', 'Desenho das barras'],
];

export const temaDaEpoca = (epoca: Epoca) => ({
  h: epoca.h,
  s: epoca.s,
  ac: /^#/.test(epoca.ac) ? epoca.ac : '#e6c75f',
  tit: epoca.tit,
  ts: epoca.ts,
  fun: epoca.base ?? epoca.k,
  n: epoca.n,
});

export const PADRAO = { op: 8, cl: 7, fb: 'Source Serif 4' };

export const PARTES: readonly (readonly [string, string])[] = [
  ['cab', 'Cabeçalho'],
  ['atr', 'Atributos'],
  ['bar', 'Barras'],
  ['per', 'Perícias (no computador)'],
];

export const partesVisiveis = (tema: Tema) =>
  [
    ...(tema.ord ?? []).filter((item) => PARTES.some((parte) => parte[0] === item)),
    ...PARTES.map((parte) => parte[0]).filter((parte) => !(tema.ord ?? []).includes(parte)),
  ].filter((item) => !(tema.esc ?? []).includes(item));

/** O que o tema muda na folha: variáveis de estilo e marcas que o CSS lê. */
export function aparencia(epoca: Epoca, tema: Tema, casa: boolean) {
  const base = temaDaEpoca(epoca);
  const fundo = tema.fun ?? base.fun;
  const forca = tema.op ?? (tema.fi ? 35 : PADRAO.op);
  return {
    style: {
      '--h': String(tema.h ?? base.h),
      '--sa': `${tema.s ?? base.s}%`,
      '--ac': tema.ac ?? base.ac,
      '--ft': `'${tema.ft ?? base.tit}'`,
      '--ts': String(tema.ft ? (ESCALA_DA_LETRA[tema.ft] ?? 1) : base.ts),
      '--fun': tema.fi ? `url(${tema.fi})` : fundo === 'nada' ? 'none' : (FUNDOS[fundo] ?? 'none'),
      '--op': String(forca / 100),
      '--cl': `${tema.cl ?? PADRAO.cl}%`,
      '--fb': `'${tema.fb ?? PADRAO.fb}'`,
      '--cr': `${tema.cr ?? 0}px`,
      zoom: (tema.tam ?? 100) / 100,
    } as CSSProperties,
    'data-casa': casa ? '1' : undefined,
    'data-fun': tema.fi ? 'foto' : fundo,
    'data-sk': casa ? undefined : tema.sk,
    'data-cr': tema.cr === undefined ? undefined : '1',
    'data-den': tema.den,
    'data-ba': tema.ba,
    'data-mol': tema.mol,
    'data-sem': (tema.det ?? []).join(' ') || undefined,
  };
}
