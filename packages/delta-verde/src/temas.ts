import type { CSSProperties } from 'react';
import type { Epoca, Tema } from './tipos';
import { FUNDOS } from './fundos';

export const ESTILOS: readonly (readonly [string, string, string, Tema])[] = [
  [
    'dos',
    'Dossiê',
    'Pasta de caso, clipe, carimbo e letra de máquina.',
    { ft: 'Special Elite', fun: 'dig' },
  ],
  [
    'porao',
    'Porão 1993',
    'Lanterna no escuro, etiqueta de rotulador e azul de tevê ligada.',
    { h: 214, s: 34, ac: '#a9d4f5', ft: 'Barlow Semi Condensed', fun: 'nada', cl: 4 },
  ],
  [
    'ovni',
    'Luz no céu',
    'Estrada vazia, estrelas e um feixe que desce.',
    { h: 172, s: 52, ac: '#b6ffd8', ft: 'Orbitron', fun: 'estr', cl: 4 },
  ],
  [
    'pasta',
    'Pasta parda',
    'Aba de arquivo, papelão escuro e barbante.',
    { h: 30, s: 34, ac: '#e9bf84', ft: 'Courier Prime', fun: 'nada', cl: 7 },
  ],
  [
    'tarja',
    'Censurado',
    'Preto e branco, tarja em tudo e um vermelho.',
    { h: 0, s: 0, ac: '#ff5a4c', ft: 'Special Elite', fun: 'tar', cl: 4 },
  ],
  [
    'term',
    'Terminal',
    'Fósforo verde, linha de varredura, sem enfeite.',
    { h: 130, s: 60, ac: '#6dff94', ft: 'Courier Prime', fb: 'Courier Prime', fun: 'nada', cl: 3 },
  ],
  [
    'vhs',
    'Fita copiada',
    'Cor vazando, faixa de rastreio e data errada.',
    { h: 268, s: 34, ac: '#7ff3ff', ft: 'Barlow Semi Condensed', fun: 'crt', cl: 5 },
  ],
];

export const LETRAS_DE_TITULO = [
  'Special Elite',
  'Courier Prime',
  'Black Ops One',
  'Barlow Semi Condensed',
  'Orbitron',
  'Abril Fatface',
  'IM Fell English SC',
];

export const LETRAS_DE_TEXTO: readonly (readonly [string, string])[] = [
  ['Barlow Semi Condensed', 'Lisa e estreita'],
  ['Courier Prime', 'Máquina de escrever'],
  ['Atkinson Hyperlegible', 'Fácil de ler'],
  ['Source Serif 4', 'Livro'],
];

export const CORES: readonly (readonly [string, number, number, string])[] = [
  ['Fósforo', 130, 50, '#7dff9a'],
  ['Âmbar', 34, 50, '#ffbf5e'],
  ['Sangue seco', 356, 46, '#ff9d8c'],
  ['Mar fundo', 200, 54, '#79d6ef'],
  ['Violeta', 272, 32, '#d0b3ff'],
  ['Oliva', 74, 28, '#d8dc84'],
  ['Grafite', 210, 7, '#eef2ec'],
];

export const NOMES_DE_FUNDO = [
  'nada',
  'dig',
  'estr',
  'tar',
  'crt',
  'br',
  'gue',
  'fria',
  'mod',
  'fut',
  'a20',
  'jap',
];

export const AMOSTRA = 'Sigilo';

export const MOLDURAS: readonly (readonly [string, string])[] = [
  ['', 'Com clipe'],
  ['cracha', 'Crachá'],
  ['ficha', 'Ficha policial'],
  ['sem', 'Sem moldura'],
];

const ESCALA_DA_LETRA: Record<string, number> = {
  'Black Ops One': 0.88,
  Orbitron: 0.86,
  'Barlow Semi Condensed': 1.1,
};

export const DETALHES: readonly (readonly [string, string])[] = [
  ['im', 'Desenho dos atributos'],
  ['pc', 'Porcentagem'],
  ['tr', 'Traço'],
  ['sb', 'Desenho das barras'],
];

const ESTILO_DA_EPOCA: Partial<Record<string, string>> = {
  hoje: 'dos',
  br: 'dos',
  n90: 'porao',
  fria: 'pasta',
  gue: 'pasta',
  fora: 'tarja',
};

export const temaDaEpoca = (epoca: Epoca) => ({
  h: epoca.h,
  s: epoca.s,
  ac: epoca.ac,
  tit: epoca.tit,
  ts: epoca.ts,
  fun: epoca.fun,
  sk: ESTILO_DA_EPOCA[epoca.base ?? epoca.k],
  n: epoca.n,
});

export const PADRAO = { op: 7, cl: 6, fb: 'Barlow Semi Condensed' };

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
    'data-sk': casa ? undefined : (tema.sk ?? base.sk),
    'data-cr': tema.cr === undefined ? undefined : '1',
    'data-den': tema.den,
    'data-ba': tema.ba,
    'data-mol': tema.mol,
    'data-sem': (tema.det ?? []).join(' ') || undefined,
  };
}
