/* Cenários: imagens de fundo feitas para esta ficha. */
import { arte } from './arte';
import type { F } from './tipos';
const HEMOGEIA = arte('c-hemogeia');
const TALASSO = arte('c-talasso');
const ENTROPIA = arte('c-entropia');
const ABSCONDITO = arte('c-abscondito');
const CATACLISE = arte('c-cataclise');
const VETOR = arte('c-vetor');
const PARALLAX = arte('c-parallax');
const SANGUE = arte('c-sangue');
const MORTE = arte('c-morte');
const CONHECIMENTO = arte('c-conhecimento');
const ENERGIA = arte('c-energia');
const MEDO = arte('c-medo');
const QUADRO = arte('c-quadro');
const RUA = arte('c-rua');
const ARQUIVO = arte('c-arquivo');
const ESCOLA = arte('c-escola');
const PEDRAS = arte('c-pedras');
const NEVE = arte('c-neve');
const MATA = arte('c-mata');
const SANTUARIO = arte('c-santuario');
const CASARAO = arte('c-casarao');
const VILAREJO = arte('c-vilarejo');
const POCO = arte('c-poco');
/** nome, o que mostra, imagem e a letra do título */
export const CENAS: Record<string, [string, string, string, string]> = {
  hemogeia: ['Hemogeia', 'Veias', HEMOGEIA, 'spe'],
  talasso: ['Talasso', 'Fundo do mar', TALASSO, 'fell'],
  entropia: ['Entropia', 'Ferrugem e eco', ENTROPIA, 'cin'],
  abscondito: ['Abscôndito', 'Sigilo apagado', ABSCONDITO, 'cin'],
  cataclise: ['Catáclise', 'Cristal', CATACLISE, 'fed'],
  vetor: ['Vetor', 'Circuito', VETOR, 'kro'],
  parallax: ['Parallax', 'Falha', PARALLAX, 'vt'],
  sangue: ['Sangue', 'Carne e ferrugem', SANGUE, 'spe'],
  morte: ['Morte', 'Espiral de cinza', MORTE, 'fell'],
  conhecimento: ['Conhecimento', 'O olho e os sigilos', CONHECIMENTO, 'cin'],
  energia: ['Energia', 'Raios', ENERGIA, 'kro'],
  medo: ['Medo', 'Vultos na névoa', MEDO, 'cin'],
  quadro: ['Quadro de pistas', 'Fotos e linha vermelha', QUADRO, 'spe'],
  rua: ['Rua na chuva', 'Neon e reflexo', RUA, 'kro'],
  arquivo: ['Arquivo', 'Corredor de estantes', ARQUIVO, 'fet'],
  escola: ['Colégio', 'Alguém no corredor', ESCOLA, 'min'],
  pedras: ['Charneca', 'Círculo de pedras', PEDRAS, 'fell'],
  neve: ['Nevasca', 'Cabana acesa', NEVE, 'phi'],
  mata: ['Mata de bambu', 'Névoa e lua', MATA, 'min'],
  santuario: ['Santuário', 'Portal e sol vermelho', SANTUARIO, 'min'],
  casarao: ['Casarão', 'Alguém atrás do papel', CASARAO, 'min'],
  vilarejo: ['Vilarejo', 'Janelas acesas à noite', VILAREJO, 'min'],
  poco: ['Poço', 'Visto do fundo', POCO, 'fell'],
};
const TODAS = Object.keys(CENAS);
export const GRUPOS: [string, string[]][] = [
  ['Elementos do Mysterium', TODAS.slice(0, 7)],
  ['Elementos de Ordem', TODAS.slice(7, 12)],
  ['Lugares', TODAS.slice(12, 18)],
  ['Higan', TODAS.slice(18)],
];
const POR: Record<string, string> = Object.fromEntries(
  TODAS.slice(0, 12).map((k) => [CENAS[k][0], k]),
);
/** O cenário da folha. Vazio, a página de criatura usa o do elemento dela. Traço, nenhum. */
export const cenaDe = (f: F) => {
  const v = f.vis;
  if (v.fi || v.bg) return '';
  if (v.cen) return CENAS[v.cen] ? v.cen : '';
  return f.t === 'c' && v.l === 5 && f.modo !== 'vigilia' && !v.claro && !v.fun
    ? (POR[f.ele] ?? '')
    : '';
};
