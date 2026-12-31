/* Os temas da folha e o que dá para mudar neles. */
import type { CSSProperties } from 'react';
import { figura } from './imagens';
import type { Ficha } from './tipos';

export interface Tema {
  k: string;
  n: string;
  /** O desenho, ou a cor. */
  img?: string;
  cor: string;
  /** A letra do título. */
  ft: string;
  /** Para a capa da ficha na lista: fundo e cor do papel. */
  bg?: string;
  papel: string;
}

const JACQUARD = 'Jacquard 24';
export const TEMAS: readonly (readonly [grupo: string, temas: readonly Tema[]])[] = [
  [
    'Clássicos',
    [
      { k: '', n: 'Carniça', img: 'ic_carnica', cor: '#d4281c', ft: JACQUARD, papel: '#0b0a08' },
      {
        k: 'industrial',
        n: 'Dunwich',
        img: 'ic_industrial',
        cor: '#cbb67a',
        ft: 'UnifrakturCook',
        bg: 'bg_dunwich',
        papel: '#1c1d18',
      },
      {
        k: 'medieval',
        n: 'Medieval',
        img: 'ic_medieval',
        cor: '#7d9ec0',
        ft: 'UnifrakturMaguntia',
        bg: 'bg_medieval_b',
        papel: '#0f131c',
      },
      {
        k: 'pirata',
        n: 'Pirata',
        img: 'ic_pirata',
        cor: '#c89a52',
        ft: 'Pirata One',
        bg: 'bg_pirata',
        papel: '#101c2a',
      },
      {
        k: 'vortice',
        n: 'Vórtice',
        img: 'ic_vortice',
        cor: '#4dc98a',
        ft: 'Metamorphous',
        bg: 'bg_vortice',
        papel: '#071812',
      },
      {
        k: 'arkham',
        n: 'Farol de Arkham',
        img: 'ic_arkham',
        cor: '#5cf08a',
        ft: 'Orbitron',
        bg: 'bg_arkham',
        papel: '#0c1a12',
      },
      {
        k: 'higan',
        n: 'Higan',
        img: 'ic_higan',
        cor: '#e6384f',
        ft: 'Yuji Syuku',
        bg: 'bg_higanbana',
        papel: '#140a0a',
      },
      {
        k: 'sakura',
        n: 'Sakura',
        img: 'ic_sakura',
        cor: '#e8a5b8',
        ft: 'Yuji Syuku',
        bg: 'bg_sakura',
        papel: '#2b161d',
      },
      {
        k: 'estrada',
        n: 'Estrada',
        img: 'ic_estrada',
        cor: '#79b85c',
        ft: 'Metamorphous',
        bg: 'bg_estrada2',
        papel: '#0d100d',
      },
      {
        k: 'grimorio',
        n: 'Grimório',
        img: 'ic_grimorio',
        cor: '#d4af37',
        ft: 'Cinzel',
        bg: 'bg_grimorio2',
        papel: '#0b0c10',
      },
      {
        k: 'diario',
        n: 'Diário',
        img: 'ic_diario',
        cor: '#2f6fd6',
        ft: 'Caveat',
        bg: 'bg_diario',
        papel: '#d8cdad',
      },
      {
        k: 'dossie',
        n: 'Dossiê',
        img: 'ic_dossie',
        cor: '#a8271a',
        ft: 'Special Elite',
        bg: 'bg_dossie',
        papel: '#d6c398',
      },
    ],
  ],
  [
    'Elemento',
    [
      {
        k: 'hemogeia',
        n: 'Hemogeia',
        img: 'sym_hemogeia',
        cor: '#e2070f',
        ft: 'Cinzel',
        bg: 'bg_hemogeia',
        papel: '#130203',
      },
      {
        k: 'talasso',
        n: 'Talasso',
        img: 'sym_talasso',
        cor: '#28c4ec',
        ft: 'Nunito',
        bg: 'bg_talasso2',
        papel: '#071e2a',
      },
      {
        k: 'entropia',
        n: 'Entropia',
        img: 'sym_entropia',
        cor: '#9e5bd6',
        ft: 'Orbitron',
        bg: 'bg_entropia',
        papel: '#0c0616',
      },
      {
        k: 'abscondito',
        n: 'Abscôndito',
        img: 'sym_abscondito',
        cor: '#f1c232',
        ft: 'Cinzel Decorative',
        bg: 'bg_abscondito',
        papel: '#100c05',
      },
      {
        k: 'cataclise',
        n: 'Catáclise',
        img: 'sym_cataclise',
        cor: '#ff4fd1',
        ft: 'Cinzel Decorative',
        bg: 'bg_cataclise',
        papel: '#0d0613',
      },
      {
        k: 'vetor',
        n: 'Vetor',
        img: 'sym_vetor',
        cor: '#39c56f',
        ft: 'Orbitron',
        bg: 'bg_vetor',
        papel: '#040d09',
      },
      {
        k: 'parallax',
        n: 'Parallax',
        img: 'sym_parallax',
        cor: '#9fd14f',
        ft: 'Oswald',
        bg: 'bg_parallax2',
        papel: '#0d1006',
      },
    ],
  ],
  [
    'Só a cor',
    [
      { k: 'sangue', n: 'Sangue', cor: '#e8392a', ft: JACQUARD, papel: '#140707' },
      { k: 'necropole', n: 'Necrópole', cor: '#8fb84a', ft: JACQUARD, papel: '#0a0d08' },
      { k: 'cinza', n: 'Cinza', cor: '#b8b8b8', ft: JACQUARD, papel: '#0d0d0d' },
      { k: 'enxofre', n: 'Enxofre', cor: '#d6a24a', ft: JACQUARD, papel: '#140f07' },
      { k: 'carne', n: 'Carne', cor: '#c98a94', ft: JACQUARD, papel: '#120a0c' },
    ],
  ],
];
const TODOS = TEMAS.flatMap(([, temas]) => temas);
export const temaDe = (chave: string) => TODOS.find(({ k }) => k === chave) ?? TODOS[0];

export const LETRAS = [
  'Jacquard 24',
  'Pixelify Sans',
  'VT323',
  'EB Garamond',
  'Cinzel',
  'Cinzel Decorative',
  'UnifrakturCook',
  'UnifrakturMaguntia',
  'Grenze Gotisch',
  'MedievalSharp',
  'Metamorphous',
  'IM Fell English',
  'Pirata One',
  'Oswald',
  'Orbitron',
  'Nunito',
  'Special Elite',
  'Courier Prime',
  'Patrick Hand',
  'Caveat',
  'Shippori Mincho B1',
  'Yuji Syuku',
  'Kaisei Decol',
] as const;

/** Os atributos do elemento de fora: o tema, a cor e os ajustes. */
export function aparencia(
  { tema, acc, aj }: Pick<Ficha, 'tema' | 'acc' | 'aj'>,
  corDoPapel: string,
) {
  const { k, cor, bg } = temaDe(tema);
  const style: Record<string, string> = {};
  // Os temas com desenho têm a própria cor de destaque; nos outros, ela é a do Papel.
  if (acc || !bg) style['--role'] = acc || corDoPapel;
  if (acc) style['--moth'] = acc;
  style['--acc'] = acc || cor;
  if (aj.ft) style['--ft'] = `'${aj.ft}'`;
  if (aj.fb) style['--fb'] = `'${aj.fb}'`;
  if (aj.tam && aj.tam !== 100) style['--tam'] = String(aj.tam / 100);
  if (aj.fun) {
    style.background = `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.65)),url("${aj.fun}") center/cover fixed`;
  }
  return {
    'data-theme': k,
    'data-ft': aj.ft ? '' : undefined,
    'data-fb': aj.fb ? '' : undefined,
    'data-par': aj.par ? '' : undefined,
    'data-fx': aj.fx ? '' : undefined,
    style: style as CSSProperties,
  };
}
export const desenhoDoTema = ({ img }: Tema) => (img ? figura(img) : '');
