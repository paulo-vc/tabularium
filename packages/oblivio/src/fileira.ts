/* Quanto do palco cada figura ocupa: ninguém fica na frente do vizinho. */

/** O corpo de cada arte: a largura, em alturas dela, e onde fica o meio, de 0 a 1. */
const CORPOS: Record<string, readonly [largura: number, meio: number]> = {
  aquilo_que_apaga: [0.56, 0.5],
  boneca_de_osso: [0.59, 0.6],
  cacador_de_lanterna: [0.52, 0.5],
  cao_magro: [1.7, 0.5],
  carrasco: [0.5, 0.48],
  carroca_de_dentes: [1.14, 0.5],
  cobra_de_cordas: [0.58, 0.51],
  enforcado: [0.4, 0.6],
  guarda_oco: [0.48, 0.55],
  javali_costurado: [0.9, 0.49],
  juiz_sem_rosto: [0.54, 0.52],
  mae_de_cera: [0.44, 0.52],
  mao_perdida: [0.58, 0.53],
  moscaria: [0.64, 0.49],
  o_banquete: [0.79, 0.5],
  penitente: [0.46, 0.48],
  rato_cego: [1.4, 0.5],
  quem_age: [1, 0.5],
  quem_comanda: [0.63, 0.52],
  quem_cuida: [0.47, 0.46],
  quem_produz: [0.52, 0.5],
  quem_protege: [0.84, 0.5],
  quem_resolve: [0.85, 0.46],
  quem_sabe: [0.72, 0.47],
  saqueador: [0.66, 0.49],
  sineiro: [0.43, 0.51],
  viuva_do_poco: [0.57, 0.5],
};
/** Um corpo sem medida: de pé, com os braços junto. */
const DE_PE = [0.55, 0.5] as const;
/** O tamanho de cada Ameaça perto de uma pessoa, pela arte ou pela silhueta. */
const TAMANHOS: Record<string, number> = {
  aquilo_que_apaga: 1.25,
  boneca_de_osso: 0.82,
  cacador_de_lanterna: 1.05,
  cao_magro: 0.68,
  carrasco: 1.12,
  carroca_de_dentes: 1.2,
  cobra_de_cordas: 1.15,
  guarda_oco: 1.15,
  javali_costurado: 0.95,
  juiz_sem_rosto: 1.25,
  mae_de_cera: 1.1,
  mao_perdida: 0.66,
  moscaria: 0.95,
  o_banquete: 1.2,
  rato_cego: 0.6,
  saqueador: 0.95,
  sineiro: 1.15,
  viuva_do_poco: 1.1,
  // As silhuetas dos bichos que não ficam de pé.
  rato: 0.6,
  lobo: 0.75,
  esq: 0.85,
};
export const tamanhoDe = (desenho: string) => TAMANHOS[desenho] ?? 1;
/** Quem caiu: deitado, cabe num lugar um pouco mais largo. */
export const CAIDO = 0.7;

/** Um lugar vazio, na mesma medida. */
export const VAZIO = 0.26;
/** Menos que isto não cabe a placa. */
const MENOR = 0.46;

export const corpoDe = (arte: string) => CORPOS[arte] ?? DE_PE;

export interface Vaga {
  /** Onde começa e quanto tem, em centésimos da fileira. */
  x: number;
  w: number;
}

/**
 * Divide uma fileira pelos quatro lugares, da frente para trás. `cabe` é a altura que as figuras
 * podem ter, em centésimos da largura da fileira, para todas caberem sem se cobrir.
 */
export function divideFileira(larguras: readonly number[]): { vagas: Vaga[]; cabe: number } {
  const pesos = larguras.map((largura) => (largura ? Math.max(MENOR, largura) : VAZIO));
  const soma = pesos.reduce((total, peso) => total + peso, 0);
  let x = 0;
  const vagas = pesos.map((peso) => {
    const w = (peso / soma) * 100;
    const vaga = { x, w };
    x += w;
    return vaga;
  });
  return { vagas, cabe: 100 / soma };
}

/** Quanto da largura do palco vai para o nosso lado. As figuras de lá são um pouco menores. */
export function parteNossa(nossas: readonly number[], outras: readonly number[]) {
  const [nos, eles] = [nossas, outras].map((fila) => 100 / divideFileira(fila).cabe);
  return Math.min(0.62, Math.max(0.42, nos! / (nos! + eles! * 0.9)));
}
