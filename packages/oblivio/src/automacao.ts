/* O que a ficha faz sozinha: o turno, sofrer e curar Estresse, e o que as Mazelas mudam. */
import {
  absorve,
  comPeNoItem,
  mudaItem,
  presoNoCorpo,
  quebrado,
  semGambiarras,
  semGuarda,
  tipoDe,
  usosNaPilha,
} from './itens';
import {
  comPe,
  FALHAS_DA_PROTESE,
  companhiaAoLado,
  contas,
  deCarne,
  partesDe,
  REGIOES,
  temHabilidade,
  torsoCheio,
  type Partilha,
} from './regras';
import { MAZELAS } from './textos';
import type { Destino, Ficha, Parte, Zona } from './tipos';
import { recomeca, type Periodo } from './usos';

const nomeDaMazela = (k: string) => MAZELAS.find((cada) => cada.k === k)?.n ?? k;
export const imuneA = (s: Ficha, k: string) => temHabilidade(s, `Cão Velho: ${nomeDaMazela(k)}`);

/** Os PA de uma ação: Sem Fôlego encarece. */
export const custoEmPa = (s: Ficha, pa: number) => (pa ? pa + (s.maz.semfolego ? 1 : 0) : 0);
/** Paga os PA, se a cena é de tensão. `null` se faltam. */
export function paga(s: Ficha, pa: number): Ficha | null {
  if (!s.tensao || !pa) return s;
  const custo = custoEmPa(s, pa);
  return s.pa.c < custo ? null : { ...s, pa: { ...s.pa, c: s.pa.c - custo } };
}

/** Onde dá para sofrer PE: o corpo e o que está carregado. Um consumível aguenta os usos que tem. */
export function destinosDe(s: Ficha) {
  const corpo = partesDe(s).map(({ k, nome, curto, c, m }) => ({
    k: k as Destino,
    nome,
    curto,
    c,
    m,
  }));
  const itens = s.inv.flatMap((item, i) => {
    if (!item.eq || quebrado(item) || presoNoCorpo(item)) return [];
    const usos = usosNaPilha(item);
    if (!item.dm && !usos) return [];
    const nome = item.n || 'item';
    const [c, m] = usos ? [usos.total - usos.resta, usos.total] : [item.dm - item.dc, item.dm];
    return [{ k: `item:${i}` as Destino, nome, curto: nome, c, m }];
  });
  return { corpo, itens };
}

/** O PE que chega: Carne Fraca dobra o próximo dano. */
export const peQueChega = (s: Ficha, pe: number) => (s.maz.carnefraca ? pe * 2 : pe);
const ehParte = (k: Destino): k is Parte => !k.startsWith('item:');
/** Quanto ainda cabe ali. */
const cabe = (s: Ficha, k: Destino) => {
  const { corpo, itens } = destinosDe(s);
  const onde = [...corpo, ...itens].find((cada) => cada.k === k);
  return onde ? Math.max(0, onde.m - onde.c) : 0;
};
/** Põe o PE ali. O que passa do limite vai para `resto` e, se ainda sobrar, para onde há folga. */
export function acumula(s: Ficha, k: Destino, pe: number, resto?: Parte): Ficha {
  const fica = Math.min(pe, cabe(s, k));
  const com = !fica ? s : ehParte(k) ? comPe(s, k, fica) : absorve(s, Number(k.slice(5)), fica);
  const sobra = pe - fica;
  if (sobra <= 0) return com;
  if (resto && resto !== k) return acumula(com, resto, sobra);
  return sofreEm(com, espalha(com, sobra));
}
/** Sofre dano numa região ou num equipamento. Gasta a Carne Fraca. */
export function sofre(s: Ficha, k: Destino, pe: number, resto?: Parte): Ficha {
  if (pe <= 0) return s;
  const livre = s.maz.carnefraca ? { ...s, maz: { ...s.maz, carnefraca: false } } : s;
  return acumula(livre, k, peQueChega(s, pe), resto);
}
/** Salvaguarda: a Guardiã que leva uma Proteção segura parte de cada ataque. */
export const salvaguarda = (s: Ficha) => {
  const companhia = companhiaAoLado(s);
  return companhia?.t === 'Guardiã' ? (companhia.prot ?? 0) : 0;
};

/** Tira PE de uma região ou de um equipamento. */
export const alivia = (s: Ficha, k: Destino, pe: number): Ficha =>
  k.startsWith('item:')
    ? comPeNoItem(s, Number(k.slice(5)), -pe)
    : comPe(s, k as Exclude<Destino, `item:${number}`>, -pe);

/** Fome: só alimento cura por inteiro. */
export const quantoCura = (s: Ficha, pe: number, alimento = false) =>
  s.maz.fome && !alimento ? Math.floor(pe / 2) : pe;
/** Um PE de cada vez, sempre de onde há mais. A prótese só entra com Habilidade ou Kit. */
export function curaIgual(s: Ficha, pe: number, naProtese = false): Partilha {
  const resta = Object.fromEntries(
    REGIOES.filter(([k]) => naProtese || deCarne(s, k)).map(([k]) => [k, s.estresse[k].c]),
  );
  const vai: Partilha = {};
  for (let i = 0; i < pe; i++) {
    const [onde] = Object.entries(resta).sort(([, a], [, b]) => b - a);
    if (!onde?.[1]) break;
    const k = onde[0] as keyof Partilha;
    resta[k] -= 1;
    vai[k] = (vai[k] ?? 0) + 1;
  }
  return vai;
}
export const cura = (s: Ficha, vai: Partilha): Ficha =>
  REGIOES.reduce((ficha, [k]) => (vai[k] ? comPe(ficha, k, -(vai[k] ?? 0)) : ficha), s);

/** Levanta quem caiu: o torso fica com metade do limite dele. */
export function poeDePe(s: Ficha): Ficha {
  const { c, m } = s.estresse.torso;
  const de = alivia(s, 'torso', Math.max(0, c - Math.floor(m / 2)));
  // O corpo todo no limite também derruba.
  const { pe, total } = contas(de);
  return pe < total ? de : cura(de, curaIgual(de, pe - Math.floor(total / 2), true));
}

export const feridasDe = (s: Ficha) => (s.maz.ferida ? Math.max(1, s.feridas ?? 1) : 0);
/** Uma Ferida a menos. */
export function curaFerida(s: Ficha): Ficha {
  const { feridas: _, ...resto } = s;
  const fica = feridasDe(s) - 1;
  return fica > 0 ? { ...resto, feridas: fica } : { ...resto, maz: { ...s.maz, ferida: false } };
}
/** O PE que as Mazelas causam no fim do turno. */
export const peDoTurno = (s: Ficha) => feridasDe(s) * 3 + (s.maz.pegandofogo ? 2 : 0);

/** O fim do turno: a Sem Reação acaba, e quem estava Fora de Ação volta a si. */
const acabaTurno = (s: Ficha): Ficha =>
  !s.maz.semreacao
    ? s
    : estaFora(s)
      ? volta(s, curaIgual(s, curaDaVolta(s)))
      : { ...s, maz: { ...s.maz, semreacao: false } };
/** O fim do turno com o PE das Mazelas já nas regiões com mais folga. */
export const acabaTurnoSozinho = (s: Ficha): Ficha =>
  acabaTurno(sofreEm(s, espalha(s, peDoTurno(s))));
/** O começo do turno: os PA voltam, a luz queima e o escudo baixa. */
export function comecaTurno(s: Ficha): Ficha {
  const c = Math.max(0, s.pa.m - (s.maz.pavor ? 3 : 0));
  if (s.pa.c === c && !s.inv.some(({ ac, gu }) => ac || gu)) return s;
  return {
    ...s,
    pa: { ...s.pa, c },
    inv: s.inv.map(semGuarda).map((item) => {
      if (!item.ac) return item;
      const { ac, ...apagada } = item;
      return ac > 1 ? { ...item, ac: ac - 1 } : apagada;
    }),
  };
}
export const proximoTurno = (s: Ficha) => comecaTurno(acabaTurno(s));

export const DESCANSOS = [
  ['Precário', 0, 'No chão duro, com um olho aberto.'],
  ['Básico', 5, 'Uma tenda, comida e alguém de vigia.'],
  ['Cômodo', 10, 'Cama de verdade e porta com tranca.'],
] as const;
/** Quanto cada Descanso cura: o Fôlego e o que a qualidade soma, pelo menos 1. A Fome corta. */
export const curaDoDescanso = (s: Ficha, soma: number) =>
  quantoCura(s, Math.max(1, contas(s).folego + soma));

/** Outra Cena, um Descanso ou uma Partida: os usos voltam, a luz apaga e o descanso tira a Lentidão. */
export function comecaOutra(s: Ficha, periodo: Periodo): Ficha {
  const { curado: _, esperanca: _repete, ...nova } = semGambiarras(recomeca(s, periodo));
  return {
    ...nova,
    // As quedas contam por Partida.
    foa: periodo === 'Partida' && nova.foa < 3 ? 0 : nova.foa,
    pa: { ...nova.pa, c: nova.pa.m },
    maz: periodo === 'Cena' ? nova.maz : { ...nova.maz, lentidao: false },
    inv: nova.inv.map(({ ac: _, ...item }) => semGuarda(item)),
  };
}

/** O que cada teste sofre: de Combate, físico ou os outros. */
export type TipoDeTeste = 'combate' | 'fisico' | 'outro';
const PIORES: Record<string, readonly TipoDeTeste[]> = {
  noescuro: ['combate', 'fisico', 'outro'],
  nochao: ['combate'],
  nausea: ['combate', 'fisico'],
};
/** A dificuldade que vale agora, e as Mazelas que a pioraram. */
export function dificuldade(s: Ficha, teste: TipoDeTeste): { zona: Zona; por: string } {
  const por = Object.entries(PIORES)
    .filter(([k, quais]) => s.maz[k] && quais.includes(teste))
    .map(([k]) => nomeDaMazela(k))
    .join(' e ');
  if (!por) return { zona: s.zona, por };
  return { zona: s.zona === 'reduzida' ? 'normal' : 'aumentada', por };
}

/** Põe as Mazelas. As imunes não entram, e a Ferida empilha. */
export function comMazelas(s: Ficha, quais: readonly string[]): Ficha {
  return quais
    .flatMap((k) => (k === 'pegandofogo' ? [k, 'ferida'] : [k]))
    .filter((k) => !imuneA(s, k))
    .reduce(
      (ficha, k) => ({
        ...ficha,
        ...(k === 'ferida' && ficha.maz.ferida ? { feridas: feridasDe(ficha) + 1 } : {}),
        maz: { ...ficha.maz, [k]: true, ...(k === 'noescuro' ? { pavor: true } : {}) },
      }),
      s,
    );
}
export const semMazela = (s: Ficha, k: string): Ficha =>
  k === 'ferida' ? curaFerida(s) : { ...s, maz: { ...s.maz, [k]: false } };

/** Um PE de cada vez, sempre onde há mais folga. */
export function espalha(s: Ficha, pe: number): Partilha {
  const folga = Object.fromEntries(REGIOES.map(([k]) => [k, s.estresse[k].m - s.estresse[k].c]));
  const vai: Partilha = {};
  for (let i = 0; i < pe; i++) {
    const [onde] = Object.entries(folga).sort(([, a], [, b]) => b - a);
    if (!onde || onde[1] < 1) break;
    const k = onde[0] as keyof Partilha;
    folga[k] -= 1;
    vai[k] = (vai[k] ?? 0) + 1;
  }
  return vai;
}
export const sofreEm = (s: Ficha, vai: Partilha): Ficha =>
  REGIOES.reduce((ficha, [k]) => (vai[k] ? comPe(ficha, k, vai[k] ?? 0) : ficha), s);

/** A Falha Extrema de quem arriscou a prótese. Na terceira ela não aguenta mais. */
export function falhaNaRegiao(s: Ficha, k: Destino): Ficha {
  const i = s.inv.findIndex(({ em }) => !!em && em === k);
  if (i < 0) return s;
  const fe = Math.min(FALHAS_DA_PROTESE, (s.inv[i].fe ?? 0) + 1);
  const com = mudaItem(s, i, (item) => ({ ...item, fe }));
  return fe < FALHAS_DA_PROTESE ? com : comPe(com, k as Exclude<Destino, `item:${number}`>, 99);
}

/** O escudo em Prontidão, que recebe o PE no lugar do corpo. */
export const escudoEmGuarda = (s: Ficha) =>
  s.inv.findIndex((item) => item.eq && item.gu && !quebrado(item) && tipoDe(item) === 'escudo');

/** Soma, ou gasta, Coragem. */
export const comCoragem = (s: Ficha, quanto: number): Ficha => ({
  ...s,
  corOv: Math.max(0, contas(s).coragem + quanto),
});

/** Caiu: fica No Chão e Sem Reação. */
export const foraDeAcao = (s: Ficha): Ficha => ({
  ...comMazelas(s, ['nochao', 'semreacao']),
  foa: Math.min(3, s.foa + 1),
});
/** Caiu e ainda não voltou a si. */
export const estaFora = (s: Ficha) =>
  s.foa > 0 && s.foa < 3 && !!s.maz.semreacao && (torsoCheio(s) || contas(s).pe >= contas(s).total);
/** Quanto recupera ao voltar: metade do limite na primeira vez, Fôlego + 1 na segunda. */
export const curaDaVolta = (s: Ficha) => {
  const { total, folego } = contas(s);
  return s.foa === 1 ? Math.floor(total / 2) : s.foa === 2 ? folego + 1 : 0;
};
/** Voltou a si: cura, mas continua No Chão até se mover. */
export const volta = (s: Ficha, vai: Partilha): Ficha => ({
  ...cura(s, vai),
  maz: { ...s.maz, semreacao: false },
});
