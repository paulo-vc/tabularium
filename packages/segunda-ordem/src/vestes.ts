/* As cores e as letras de cada folha. Sem nada do resto: a lista de fichas do app também usa. */
import { PERF } from './base';
export const lum = (c: string) =>
  (parseInt(c.slice(1, 3), 16) * 0.3 +
    parseInt(c.slice(3, 5), 16) * 0.59 +
    parseInt(c.slice(5, 7), 16) * 0.11) /
  255;
/** Letras para o nome: família, peso e aperto. */
export const NF: Record<string, [string, number, number, string]> = {
  gup: ['Gupter', 700, 0.68, 'Cartaz'],
  phi: ['Philosopher', 700, 1, 'Clássica'],
  fell: ['IM Fell English SC', 400, 1, 'Antiga'],
  spe: ['Special Elite', 400, 0.86, 'Máquina'],
  kro: ['Krona One', 400, 0.62, 'Bloco'],
  fed: ['Federo', 400, 0.95, 'Art déco'],
  cin: ['Cinzel', 400, 0.9, 'Pedra'],
  ale: ['Alegreya Sans SC', 900, 0.86, 'Forte'],
  min: ['Shippori Mincho', 800, 0.94, 'Mincho'],
  mes: ['El Messiri', 700, 1, 'Areia'],
  ult: ['Ultra', 400, 0.84, 'Pesada'],
  vt: ['VT323', 400, 1.1, 'Fita'],
  fet: ['IM Fell English', 400, 1, 'Livro'],
  got: ['UnifrakturCook', 700, 1, 'Gótica'],
  arc: ['Metamorphous', 400, 0.86, 'Arcana'],
};
/** O fundo de cada folha, e a letra do nome nela. */
export const FU: Record<number, string> = {
    1: '#070606',
    2: '#000000',
    3: '#050b0e',
    4: '#070606',
    5: '#050b0e',
    6: '#150b0d',
    7: '#2c1e12',
    14: '#22152f',
    15: '#0d0704',
    16: '#14121e',
    17: '#04090f',
    18: '#dcc9a0',
    8: '#d9d5c3',
    9: '#060a0b',
    10: '#dcc698',
    11: '#0e0b06',
    13: '#080c18',
    19: '#030607',
  },
  NO: Record<number, string> = {
    1: 'gup',
    2: 'phi',
    3: 'fell',
    4: 'gup',
    5: 'fell',
    6: 'min',
    7: 'cin',
    14: 'mes',
    15: 'phi',
    16: 'cin',
    17: 'spe',
    18: 'ult',
    8: 'spe',
    9: 'vt',
    10: 'fell',
    11: 'cin',
    13: 'vt',
    19: 'got',
  };

/** A cor de quem não escolheu uma. Vazia, vale a do perfil ou a do elemento. */
const COR: Record<number, string> = {
  2: '#c08b4f',
  3: '#a9a693',
  6: '#c8102e',
  7: '#c89250',
  13: '#35d0c4',
  14: '#dba545',
  19: '#1fb8a6',
};
export const corL = (l: number, modo: string) =>
  COR[l] ?? (l === 5 && modo === 'vigilia' ? '#2f7f8a' : '');
export const corP = (p: string) => PERF.find((q) => q[0] === p)?.[1] ?? '#b83417';
/** O osso da Vigília some no escuro: fora da folha, vale este verde. */
export const VERDE = '#4f8a86';
