import type { Colapso, Ficha, Trauma, TraumaPronto } from './tipos';
import { dado, rolaD100 } from './dados';
import { novoId } from './regras';
import { FOBIAS, MANIAS, SURTOS } from './textos';

const sorteiaDe = (lista: readonly string[]) => lista[dado(lista.length) - 1];

const OUTROS_TRAUMAS: TraumaPronto[] = [
  ['Terror noturno', 'Dormir no escuro', 'Acorda gritando. Noite ruim não recupera nada.'],
  ['Lembrança invasora', 'Um cheiro, som ou lugar parecido', 'Revive a cena e perde a rodada.'],
  ['Amnésia', 'Falar do que aconteceu', 'Há um buraco na história. O Guardião sabe o que tem lá.'],
  ['Paranoia', 'Segredo, sussurro, olhar de estranho', 'Desconfia de quem está ajudando.'],
  ['Culpa', 'Ver alguém ferido', 'Se arrisca para compensar.'],
  ['Vício', 'Tensão, espera, bebida na mesa', 'Precisa disso para funcionar.'],
];

export const TIPOS_DE_TRAUMA: [string, TraumaPronto[]][] = [
  [
    'Fobias',
    FOBIAS.map((nome) => [nome, 'A causa do medo por perto', 'Foge ou trava diante da causa.']),
  ],
  [
    'Manias',
    MANIAS.map((nome) => [
      nome,
      'A chance de cumprir a vontade',
      'Larga o que está fazendo para cumprir.',
    ]),
  ],
  ['Outros', OUTROS_TRAUMAS],
];

export const TERMOS = {
  trata: 'Um mês de tratamento',
  aj: 'Cada mês rola 1d100. Até 95 recupera 1d3 de Sanidade, e um teste de Sanidade diz se superou. De 96 para cima, piora e perde 1d6.',
  on: 'Exposto: um dado de penalidade em tudo',
  mestre: 'Guardião',
};

export const novoTrauma = (nome: string, origem: string): Trauma => {
  const pronto = TIPOS_DE_TRAUMA.flatMap((item) => item[1]).find((item) => item[0] === nome);
  return {
    id: novoId(),
    n: nome,
    g: pronto?.[1] ?? '',
    e: pronto?.[2] ?? '',
    o: origem,
    st: 'a',
    t: 0,
  };
};

export function novoColapso(escolhido?: number, sozinho = false) {
  const numero = escolhido ?? dado(10) - 1;
  const [nome, efeito] = SURTOS[numero];
  const trauma =
    numero === 8
      ? novoTrauma(sorteiaDe(FOBIAS), 'Surto')
      : numero === 9
        ? novoTrauma(sorteiaDe(MANIAS), 'Surto')
        : undefined;
  return {
    col: {
      n: trauma ? `${nome}: ${trauma.n}` : nome,
      x: efeito,
      q: dado(10),
      u: sozinho ? 'horas' : 'rodadas',
    },
    tr: trauma,
  };
}

export const entraEmColapso = (
  ficha: Ficha,
  novo: { col: Colapso; tr: Trauma | undefined },
): Ficha => ({
  ...ficha,
  col: novo.col,
  trm: [
    ...ficha.trm.map((trauma): Trauma => (trauma.st === 'r' ? { ...trauma, st: 'a' } : trauma)),
    ...(novo.tr && !ficha.trm.some((trauma) => trauma.n === novo.tr?.n) ? [novo.tr] : []),
  ],
});

export const saiDoColapso = (ficha: Ficha): Ficha => ({ ...ficha, col: null });

interface Desfecho {
  s: Ficha;
  /** O recado. */
  m: string;
}

export function encaraGatilho(ficha: Ficha, id: string): Desfecho {
  const teste = rolaD100(ficha.san);
  const nome = ficha.trm.find((trauma) => trauma.id === id)?.n ?? '';
  if (teste.n >= 2) {
    return { s: ficha, m: `${nome}: tirou ${teste.r}, aguentou` };
  } else {
    return {
      s: {
        ...ficha,
        trm: ficha.trm.map((trauma) => (trauma.id === id ? { ...trauma, on: 1 } : trauma)),
      },
      m: `${nome}: tirou ${teste.r}, não aguentou. Um dado de penalidade`,
    };
  }
}

export function trataTrauma(ficha: Ficha, id: string): Desfecho {
  const dadoDoMes = dado(100);
  const nome = ficha.trm.find((trauma) => trauma.id === id)?.n ?? '';
  if (dadoDoMes > 95) {
    const saiu = dado(6);
    return {
      s: { ...ficha, san: Math.max(0, ficha.san - saiu) },
      m: `${nome}: tirou ${dadoDoMes}. Piorou, perdeu ${saiu} de Sanidade`,
    };
  }
  const ganho = dado(3);
  const san = Math.min(
    99 -
      (ficha.sk['Mythos de Cthulhu']
        ? ficha.sk['Mythos de Cthulhu'].o +
          ficha.sk['Mythos de Cthulhu'].p +
          ficha.sk['Mythos de Cthulhu'].x
        : 0),
    ficha.san + ganho,
  );
  const teste = rolaD100(san);
  const superou = teste.n >= 2;
  const traumas = ficha.trm.map((trauma): Trauma =>
    trauma.id === id
      ? { ...trauma, t: trauma.t + 1, ...(superou ? { st: 'c', on: undefined } : {}) }
      : trauma,
  );
  return {
    s: {
      ...ficha,
      san: san,
      trm: traumas,
      fl:
        superou && !traumas.some((trauma) => trauma.st === 'a')
          ? { ...ficha.fl, indef: false }
          : ficha.fl,
    },
    m: `${nome}: recuperou ${san - ficha.san}. ${superou ? 'Superou' : 'Ainda não superou'}, tirou ${teste.r}`,
  };
}
