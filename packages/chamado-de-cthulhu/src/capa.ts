/* A capa do personagem na lista de fichas do app: a cor, a letra e o fundo da folha dele. */
import './letras';
import { leArquivo } from './guarda';
import { aparencia } from './temas';
import { epocaDe } from './regras';

export interface Capa {
  cor: string;
  letra: string;
  /** Matiz e força do fundo. */
  matiz: string;
  forca: string;
  /** Para o `background`. */
  fundo: string;
  opacidade: string;
}

export function capaDe(texto: string): Capa | null {
  const guardada = leArquivo(texto)?.fichas[0];
  if (!guardada) return null;
  const { ficha, mesa } = guardada;
  const visual = aparencia(epocaDe(ficha.amb, mesa), ficha.tm, false);
  const vars = visual.style as Record<string, string>;
  // Foto e raios ocupam o quadro; os outros fundos são desenhos que se repetem.
  const inteiro = ['foto', 'pulp'].includes(visual['data-fun']);
  return {
    cor: vars['--ac'],
    letra: vars['--ft'],
    matiz: vars['--h'],
    forca: vars['--sa'],
    fundo: `${vars['--fun']}${inteiro ? ' 50% / cover' : ''}`,
    opacidade: vars['--op'],
  };
}
