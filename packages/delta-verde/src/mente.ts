/* A cabeça do agente: crises, transtornos, ruptura e adaptação. */
import { EXTREMO, SUCESSO, dado, nivelDoTeste } from './dados';
import { mudaLaco, novoId } from './regras';
import { CRISES, FONTES, SOBRE_TRANSTORNO, TRANSTORNOS } from './textos';
import type { Colapso, Costume, Ficha, Fonte, Trauma, TraumaPronto } from './tipos';

export const TIPOS_DE_TRAUMA = (['v', 'd', 'a'] as const).map(
  (fonte) =>
    [
      FONTES[fonte],
      TRANSTORNOS[fonte].map((nome): TraumaPronto => [
        nome,
        ...(SOBRE_TRANSTORNO[nome] ?? ['', '']),
      ]),
    ] as const,
);

export const TERMOS = {
  trata: 'Cuidar disso',
  aj: 'Uma tentativa entre operações, com teste de Sanidade. Passou, entra em remissão. Se vier outra crise, volta. Três tratamentos que deram certo encerram o assunto.',
  on: 'Em episódio',
  mestre: 'mestre',
};

export const novoTrauma = (nome: string, origem: string): Trauma => {
  const [g, e] = SOBRE_TRANSTORNO[nome] ?? ['', ''];
  return { id: novoId(), n: nome, g, e, o: origem, st: 'a', t: 0 };
};

export function novoColapso(escolhido?: number, sozinho = false): Colapso {
  const [n, x] = CRISES[escolhido ?? dado(CRISES.length) - 1];
  return { n, x, q: dado(sozinho ? 6 : 10), u: sozinho ? 'horas' : 'rodadas' };
}

/** Uma crise traz de volta o que estava em remissão. */
export const entraEmColapso = (ficha: Ficha, col: Colapso): Ficha => ({
  ...ficha,
  col,
  trm: ficha.trm.map((trauma) => (trauma.st === 'r' ? { ...trauma, st: 'a' } : trauma)),
});

export const saiDoColapso = (ficha: Ficha): Ficha => ({
  ...ficha,
  col: null,
  trm: ficha.trm.map((trauma) => (trauma.on ? { ...trauma, on: undefined } : trauma)),
});

interface Desfecho {
  s: Ficha;
  /** O recado. */
  m: string;
}

const testaSanidade = (ficha: Ficha) => {
  const saiu = dado(100);
  return { saiu, passou: nivelDoTeste(saiu, ficha.san, ficha.rol === 'd') >= SUCESSO };
};

const mudaTrauma = (ficha: Ficha, id: string, parte: Partial<Trauma>) =>
  ficha.trm.map((trauma) => (trauma.id === id ? { ...trauma, ...parte } : trauma));

export function encaraGatilho(ficha: Ficha, id: string): Desfecho {
  const trauma = ficha.trm.find((um) => um.id === id);
  if (!trauma) return { s: ficha, m: '' };
  const { saiu, passou } = testaSanidade(ficha);
  if (passou) return { s: ficha, m: `${trauma.n}: tirou ${saiu}, segurou` };
  const crise = novoColapso();
  return {
    s: {
      ...ficha,
      col: { ...crise, n: `${trauma.n}, ${crise.n.toLowerCase()}`, x: trauma.e || crise.x },
      trm: mudaTrauma(ficha, id, { on: 1, st: 'a' }),
    },
    m: `${trauma.n}: tirou ${saiu}, entrou em episódio`,
  };
}

export function trataTrauma(ficha: Ficha, id: string): Desfecho {
  const trauma = ficha.trm.find((um) => um.id === id);
  if (!trauma) return { s: ficha, m: '' };
  const { saiu, passou } = testaSanidade(ficha);
  if (!passou) return { s: ficha, m: `${trauma.n}: tirou ${saiu}, não ajudou desta vez` };
  const t = trauma.t + 1;
  return {
    s: { ...ficha, trm: mudaTrauma(ficha, id, { t, on: undefined, st: t >= 3 ? 'c' : 'r' }) },
    m: `${trauma.n}: tirou ${saiu}. ${t >= 3 ? 'Superou' : 'Em remissão'}`,
  };
}

/** Só violência e desamparo acostumam. */
export const COSTUME: Partial<Record<Fonte, Costume>> = { v: 'vio', d: 'des' };

export const jaAcostumou = (ficha: Ficha, fonte: Fonte) => {
  const costume = COSTUME[fonte];
  return !!costume && ficha[costume] >= 3;
};

/** Depois de um abalo sem crise, marca a adaptação. Na terceira, custa 1d6. Com crise, zera. */
export function acostuma(ficha: Ficha, fonte: Fonte, crise: boolean): Desfecho {
  const costume = COSTUME[fonte];
  if (!costume || ficha[costume] >= 3) return { s: ficha, m: '' };
  if (crise) return { s: { ...ficha, [costume]: 0 }, m: '' };
  if (ficha[costume] < 2) return { s: { ...ficha, [costume]: ficha[costume] + 1 }, m: '' };
  const custo = dado(6);
  return costume === 'vio'
    ? {
        s: {
          ...ficha,
          vio: 3,
          a: { ...ficha.a, car: Math.max(1, ficha.a.car - custo) },
          lac: ficha.lac.map((laco) => ({ ...laco, v: Math.max(0, laco.v - custo) })),
        },
        m: `Adaptado à violência: CAR e laços −${custo}`,
      }
    : {
        s: { ...ficha, des: 3, a: { ...ficha.a, pod: Math.max(1, ficha.a.pod - custo) } },
        m: `Adaptado ao desamparo: POD −${custo}`,
      };
}

/** Gasta Vontade e um laço para perder menos Sanidade. */
export function descontaEmAlguem(ficha: Ficha, laco: string, perda: number) {
  const gasto = Math.min(dado(4), ficha.von);
  const volta = Math.min(gasto, perda);
  return {
    gasto,
    volta,
    aplica: (antes: Ficha): Ficha => ({
      ...antes,
      von: Math.max(0, antes.von - gasto),
      san: Math.min(99, antes.san + volta),
      lac: mudaLaco(antes, laco, -gasto),
    }),
  };
}

/** Na ruptura: entra um transtorno e o ponto desce um POD abaixo da Sanidade. */
export const rompe = (ficha: Ficha, nome: string, fonte: Fonte): Ficha => ({
  ...ficha,
  trm: ficha.trm.some((trauma) => trauma.n === nome && trauma.st !== 'c')
    ? ficha.trm.map((trauma) => (trauma.n === nome ? { ...trauma, st: 'a' } : trauma))
    : [...ficha.trm, novoTrauma(nome, FONTES[fonte])],
  rup: Math.max(0, ficha.san - ficha.a.pod),
});

/** O que rolar em casa: o ganho no extremo é o máximo do dado. */
export const ganhoEmCasa = (nivel: number, lados: number) =>
  nivel === EXTREMO ? lados : dado(lados);
