/*
 * O que cada Papel pode levar no começo. É sugestão da ficha, não lista do livro: cabe na mochila
 * de qualquer Persona nova e não pede atributo mínimo.
 */
import { EQUIPAMENTOS } from './equipamento';
import { doCatalogo } from './regras';
import type { Ficha } from './tipos';

const KITS: Record<string, readonly string[]> = {
  quem_age: ['Lâmina Curta', 'Vestimenta Leve', 'Fonte de Luz', 'Combustível', 'Ração'],
  quem_comanda: ['Arma Pequena de Projétil', 'Vestimenta Leve', 'Munição', 'Fonte de Luz', 'Ração'],
  quem_cuida: ['Arremessável', 'Vestimenta Leve', 'Kit de Primeiros Socorros', 'Estimulante'],
  quem_produz: ['Arma de Taco', 'Vestimenta Leve', 'Kit de Ferramentas', 'Recurso'],
  quem_protege: ['Arma de Taco', 'Escudo Leve', 'Fonte de Luz', 'Combustível', 'Ração'],
  quem_resolve: ['Arma Pequena de Projétil', 'Vestimenta Leve', 'Munição', 'Bomba de Fumaça'],
  quem_sabe: ['Arremessável', 'Vestimenta Leve', 'Fonte de Luz', 'Combustível', 'Utensílio'],
};
const TODOS = EQUIPAMENTOS.flatMap(([, itens]) => itens);

export const kitDe = (papel: string) => KITS[papel] ?? KITS.quem_age;

/** Põe na mochila o que ainda não está lá, com a arma e a proteção já carregadas. */
export function comKit(s: Ficha): Ficha {
  const novos = kitDe(s.papel)
    .filter((nome) => !s.inv.some(({ n }) => n === nome))
    .flatMap((nome) => TODOS.filter(({ n }) => n === nome))
    .map((item) => ({ ...doCatalogo(item), eq: item.st.startsWith('Estr') }));
  return { ...s, inv: [...s.inv, ...novos] };
}
