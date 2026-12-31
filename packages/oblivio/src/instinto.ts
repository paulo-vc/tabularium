/* A Ameaça que age sozinha: escolhe um ataque que alcança alguém, e em quem ele cai. */
import { alcanceDe, distancia } from './cena';
import { dado, temDado } from './dados';
import type { AcaoDaAmeaca, Ameaca, Figurante } from './tipos';

export interface Escolha {
  acao: AcaoDaAmeaca;
  alvo: Figurante;
}

type NoPalco = Pick<Figurante, 'id' | 'lado' | 'lugar'>;
/** Quem está em pé do outro lado, e o alcance pega. */
export const alvosDe = (eu: NoPalco, al: string, quem: readonly Figurante[]) =>
  eu.lugar
    ? quem.filter(
        (um) =>
          um.lado !== eu.lado && um.lugar > 0 && !um.caiu && distancia(eu, um) <= alcanceDe(al),
      )
    : [];

/** `sorteio(n)` dá de 1 a n. Quem está sem Proteção chama mais a atenção. */
export function escolheAtaque(
  b: Ameaca,
  eu: NoPalco,
  quem: readonly Figurante[],
  sorteio: (lados: number) => number = dado,
): Escolha | null {
  const podem = b.ac
    .filter(({ t, d }) => t === 'Ação' && temDado(d))
    .map((acao) => ({ acao, alvos: alvosDe(eu, acao.al, quem) }))
    .filter(({ alvos }) => alvos.length);
  if (!podem.length) return null;
  const { acao, alvos } = podem[sorteio(podem.length) - 1];
  const urna = alvos.flatMap((um) => (um.aberto ? [um, um] : [um]));
  return { acao, alvo: urna[sorteio(urna.length) - 1] };
}
