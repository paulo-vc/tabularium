/* Quem não tem imagem ganha a silhueta de alguém do Ato II. As criaturas ganham a de um Afogado.
   Sem o arquivo de imagens, valem as duas silhuetas desenhadas para o app. */
import { arte } from './arte';
import PESSOA from './arte/vulto-pessoa.svg?inline';
import MONSTRO from './arte/vulto-monstro.svg?inline';
const AFOGADO = arte('afogado');
const AMANDA = arte('amanda');
const ANTONIO = arte('antonio');
const HEITOR = arte('heitor');
const RAVEN = arte('raven');
const VAL = arte('val');
const V: Record<string, [string, number, number]> = {
  heitor: [HEITOR, 471, 1150],
  raven: [RAVEN, 376, 1150],
  val: [VAL, 397, 1150],
  antonio: [ANTONIO, 410, 1150],
  amanda: [AMANDA, 435, 1150],
  monstro: [AFOGADO, 549, 1100],
};
/** Nomes antigos, de fichas já salvas. */
const VELHO: Record<string, string> = {
  curto: 'heitor',
  longo: 'amanda',
  capuz: 'val',
  chapeu: 'antonio',
};
export const VUL: [string, string][] = [
  ['heitor', 'Heitor'],
  ['raven', 'Raven'],
  ['val', 'Val'],
  ['antonio', 'Antônio'],
  ['amanda', 'Amanda'],
  ['monstro', 'Monstro'],
  ['nada', 'Nenhuma'],
];
export const vultoDe = (r: string): [string, number, number] => {
  const v = V[VELHO[r] ?? r] ?? V.heitor;
  if (v[0]) return v;
  return r === 'monstro' ? [MONSTRO, 549, 1100] : [PESSOA, 430, 1150];
};
