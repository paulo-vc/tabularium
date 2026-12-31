import type { Chave, Recurso } from './tipos';
import carisma from './figuras/carisma.webp';
import constituicao from './figuras/constituicao.webp';
import destreza from './figuras/destreza.webp';
import forca from './figuras/forca.webp';
import inteligencia from './figuras/inteligencia.webp';
import poder from './figuras/poder.webp';
import sanidade from './figuras/sanidade.webp';
import vida from './figuras/vida.webp';
import vontade from './figuras/vontade.webp';

export const DESENHO_DO_RECURSO: Record<Recurso, string> = {
  pv: vida,
  von: vontade,
  san: sanidade,
};

export const DESENHO_DA_CARACTERISTICA: Record<Chave, string> = {
  for: forca,
  con: constituicao,
  des: destreza,
  int: inteligencia,
  pod: poder,
  car: carisma,
};
