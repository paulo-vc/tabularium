/* Quantas vezes cada Habilidade pode ser usada, e quando os usos voltam. */
import type { Contas } from './regras';
import type { Ficha } from './tipos';

export const PERIODOS = ['Cena', 'Descanso', 'Partida'] as const;
export type Periodo = (typeof PERIODOS)[number];

/** O livro não diz quando voltam os de Dar uma Mãozinha: aqui, no Descanso, como os parecidos. */
const USOS: readonly (readonly [
  nome: string,
  quantos: (c: Contas, s: Ficha) => number,
  volta: Periodo,
])[] = [
  ['Voracidade', () => 1, 'Cena'],
  ['Lamber Feridas', ({ folego }) => folego + 1, 'Descanso'],
  ['Ajudar os Necessitados', ({ folego }) => folego + 1, 'Descanso'],
  ['Abrir Feridas', () => 1, 'Cena'],
  ['Última Esperança', () => 1, 'Descanso'],
  ['Gambiarra', () => 3, 'Partida'],
  ['Dar uma Mãozinha', ({ folego }) => folego, 'Descanso'],
  ['Repertório de Conhecimento', ({ folego }) => folego + 1, 'Descanso'],
  ['Feedback Defensivo', () => 1, 'Cena'],
  ['Devoção', (_, { determinacao }) => Math.floor(determinacao / 2), 'Partida'],
];

export function usosDe(s: Ficha, c: Contas, nome: string) {
  const uso = USOS.find(([cada]) => nome.startsWith(cada));
  if (!uso) return null;
  const [chave, quantos, volta] = uso;
  const total = quantos(c, s);
  return { chave, total, volta, gastos: Math.min(total, s.usos?.[chave] ?? 0) };
}

export const comUsos = (s: Ficha, chave: string, gastos: number): Ficha => ({
  ...s,
  usos: { ...s.usos, [chave]: Math.max(0, gastos) },
});

/** Começa outra Cena, um Descanso ou uma Partida: os usos daquilo, e do que é menor, voltam. */
export function recomeca(s: Ficha, periodo: Periodo): Ficha {
  const ate = PERIODOS.indexOf(periodo);
  const { companhia } = s;
  return {
    ...s,
    usos: Object.fromEntries(
      Object.entries(s.usos ?? {}).filter(([chave]) => {
        const volta = USOS.find(([cada]) => cada === chave)?.[2];
        return volta && PERIODOS.indexOf(volta) > ate;
      }),
    ),
    // A Companhia que caiu volta na próxima Cena, com 1 PE recuperado.
    ...(companhia && companhia.c >= PE_DA_COMPANHIA
      ? { companhia: { ...companhia, c: PE_DA_COMPANHIA - 1 } }
      : {}),
  };
}
export const PE_DA_COMPANHIA = 5;
