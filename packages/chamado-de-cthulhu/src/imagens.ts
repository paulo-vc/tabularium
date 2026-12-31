import type { Chave, Recurso } from './tipos';
import carisma from './figuras/carisma.webp';
import constituicao from './figuras/constituicao.webp';
import destreza from './figuras/destreza.webp';
import educacao from './figuras/educacao.webp';
import forca from './figuras/forca.webp';
import inteligencia from './figuras/inteligencia.webp';
import magia from './figuras/magia.webp';
import poder from './figuras/poder.webp';
import sanidade from './figuras/sanidade.webp';
import sorte from './figuras/sorte.webp';
import tamanho from './figuras/tamanho.webp';
import vida from './figuras/vida.webp';

export const DESENHO_DO_RECURSO: Record<Recurso, string> = {
  pv: vida,
  san: sanidade,
  pm: magia,
  sorte,
};
export const DESENHO_DA_CARACTERISTICA: Record<Chave, string> = {
  for: forca,
  con: constituicao,
  tam: tamanho,
  des: destreza,
  apa: carisma,
  edu: educacao,
  int: inteligencia,
  pod: poder,
};
