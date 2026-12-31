/* A capa do personagem na lista de fichas do app: a cor, a letra e o fundo do tema dele. */
import './letras';
import { leArquivo } from './guarda';
import { figura } from './imagens';
import { temaDe } from './temas';

export interface Capa {
  cor: string;
  letra: string;
  /** O matiz e a força do papel atrás. */
  matiz: string;
  forca: string;
  /** Para o `background`. */
  fundo: string;
  opacidade: string;
}

/** O matiz e a saturação de uma cor `#rrggbb`. */
function tomDe(cor: string): [matiz: number, forca: number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255);
  const maior = Math.max(r, g, b);
  const menor = Math.min(r, g, b);
  const vao = maior - menor;
  if (!vao) return [0, 0];
  const setor =
    maior === r ? ((g - b) / vao + 6) % 6 : maior === g ? (b - r) / vao + 2 : (r - g) / vao + 4;
  return [Math.round(setor * 60), Math.round((vao / (1 - Math.abs(maior + menor - 1))) * 100)];
}

export function capaDe(texto: string): Capa | null {
  const ficha = leArquivo(texto)?.fichas[0];
  if (!ficha) return null;
  const { cor, ft, bg, papel } = temaDe(ficha.tema);
  const [matiz, forca] = tomDe(papel);
  const foto = ficha.aj.fun || (bg ? figura(bg) : '');
  return {
    cor: ficha.acc || cor,
    letra: `'${ficha.aj.ft ?? ft}'`,
    matiz: String(matiz),
    forca: `${forca}%`,
    fundo: foto ? `url("${foto}") 50% / cover` : 'none',
    opacidade: '0.75',
  };
}
