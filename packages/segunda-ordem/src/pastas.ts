/* Pastas que já vêm prontas, com as fichas dos playtests e do homebrew. */
import { OFI } from './oficiais';
import { CRI, CRM, CRO, CRV } from './prontos';
import { CRL } from './monstros-livro';
import { CRY } from './monstros-umbral';
import type { C, F } from './tipos';
export interface Gru {
  t: string;
  x: string;
  l: F[];
}
export const GRC: { t: string; x: string; l: C[] }[] = [
  { t: 'A Vigília', x: 'Criaturas do playtest', l: CRO.filter((c) => c.modo === 'vigilia') },
  {
    t: 'A Noite do Krampus',
    x: 'Criatura do playtest',
    l: CRO.filter((c) => c.modo !== 'vigilia'),
  },
  { t: 'Criaturas de Ordem 1 Homebrew', x: 'Adaptadas para a segunda edição', l: [...CRL, ...CRV] },
  { t: 'Ordem, criadas para esta ficha', x: 'De hoje', l: CRI.filter((c) => c.modo !== 'vigilia') },
  { t: 'Ordem Medieval', x: 'Criadas para esta ficha', l: CRI.filter((c) => c.modo === 'vigilia') },
  {
    t: 'Mysterium',
    x: 'Exemplos do homebrew',
    l: [...CRM.filter((c) => c.nome !== 'Vazio Ambulante'), ...CRY],
  },
].filter((g) => g.l.length > 0);
export interface Pas {
  n: string;
  /** cor */ c: string;
  x: string;
  /** tema */ t: string;
  /** grupos que entram nela */ g: string[];
}
export const PASTAS: Pas[] = [
  {
    c: '#e0b021',
    n: 'Ídolo de Pedra',
    x: 'Os personagens dos dois atos do playtest.',
    t: 'ordem',
    g: ['Ídolo de Pedra, Ato I', 'Ídolo de Pedra, Ato II'],
  },
  {
    c: '#3f7fc4',
    n: 'A Vigília',
    x: 'Personagens e criaturas do playtest medieval.',
    t: 'vigilia',
    g: ['A Vigília, oneshot', 'A Vigília'],
  },
  {
    c: '#e0b021',
    n: 'A Noite do Krampus',
    x: 'O playtest de Natal.',
    t: 'krampus',
    g: ['A Noite do Krampus'],
  },
  {
    c: '#b83417',
    n: 'Ordem Homebrew',
    x: 'Criaturas da primeira edição adaptadas e outras criadas para esta ficha.',
    t: 'arquivo',
    g: ['Criaturas de Ordem 1 Homebrew', 'Ordem, criadas para esta ficha', 'Ordem Medieval'],
  },
  { c: '#3fa35a', n: 'Mysterium', x: 'As criaturas do Umbral.', t: 'mar', g: ['Mysterium'] },
];
export const gruposDe = (k: 'a' | 'c'): Gru[] => (k === 'a' ? OFI : GRC);
export const pasta = (n: string) => PASTAS.find((p) => p.n === n);
/** As fichas prontas de uma pasta. */
export const daPasta = (n: string, k: 'a' | 'c'): Gru[] => {
  const p = pasta(n);
  return p ? gruposDe(k).filter((g) => p.g.includes(g.t) && g.l.length) : [];
};
