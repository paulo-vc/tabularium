/* A cena: quem está nela, em que ordem, e de quem é a vez. */
import { COR_DO_GRAU, desenhoDaAmeaca } from './ameacas';
import { dado } from './dados';
import { acumula, comMazelas, cura, curaIgual, quantoCura, semMazela } from './automacao';
import { contas, novoId, partesDe, torsoCheio } from './regras';
import { MAZELAS } from './textos';
import type {
  GolpeNoAr,
  Ameaca,
  CenaNoPalco,
  Ficha,
  Figurante,
  Guardada,
  Jogada,
  Lado,
  Lance,
  Mesa,
  NaCena,
} from './tipos';

export const MESA_VAZIA: Mesa = {
  ps: [],
  vez: 0,
  rod: 0,
  ini: 'vel',
  vis: true,
  fundo: 'masmorra',
};

/** Uma Persona, no empate, age antes de uma Ameaça. */
const personaAntes = (a: NaCena, b: NaCena) => Number(!!a.b) - Number(!!b.b);
/** Quem tem mais Velocidade, e no empate Prontidão, antes; ou só Prontidão; ou a fila à mão. */
export function ordemDaMesa({ ini, ps }: Mesa): NaCena[] {
  if (ini === 'pront') return [...ps].sort((a, b) => b.pront - a.pront || personaAntes(a, b));
  if (ini === 'fila') return ps;
  return [...ps].sort(
    (a, b) => (b.vel ?? 0) - (a.vel ?? 0) || b.pront - a.pront || personaAntes(a, b),
  );
}

/** Lugares de cada lado do palco. O 1 é o da frente. */
export const LUGARES = 4;
export const ladoDe = ({ lado, b }: Pick<NaCena, 'lado' | 'b'>): Lado => lado ?? (b ? 1 : 0);

/** Dá o primeiro lugar livre do lado a quem ainda não tem um. Sem lugar, vai para a reserva. */
export function acomoda(ps: NaCena[]): NaCena[] {
  const ocupados = new Set<string>();
  const cheio = ps.map((um) => {
    const lado = ladoDe(um);
    const chave = `${lado}${um.lugar}`;
    const vale = !um.lugar || !ocupados.has(chave);
    if (um.lugar && vale) ocupados.add(chave);
    return vale && um.lado === lado ? um : { ...um, lado, lugar: vale ? um.lugar : undefined };
  });
  if (cheio.every((um, i) => um === ps[i] && um.lugar !== undefined)) return ps;
  return cheio.map((um) => {
    if (um.lugar !== undefined) return um;
    const livre = [1, 2, 3, 4].find((lugar) => !ocupados.has(`${um.lado}${lugar}`)) ?? 0;
    if (livre) ocupados.add(`${um.lado}${livre}`);
    return { ...um, lugar: livre };
  });
}

const estaDePe = (um: NaCena) => !um.b || dePe(um);
/** Fecha os buracos de cada fila, da frente para trás. Quem caiu vai para o fim. */
export function juntaFilas(ps: NaCena[], pode?: (um: NaCena) => boolean): NaCena[] {
  const novo = new Map<string, number>();
  for (const lado of [0, 1]) {
    ps.filter((um) => ladoDe(um) === lado && um.lugar)
      .sort((a, b) => a.lugar! - b.lugar!)
      .sort((a, b) => (pode ? Number(!pode(a)) - Number(!pode(b)) : 0))
      .forEach(({ id }, i) => novo.set(id, i + 1));
  }
  return ps.every(({ id, lugar }) => (novo.get(id) ?? lugar) === lugar)
    ? ps
    : ps.map((um) => ({ ...um, lugar: novo.get(um.id) ?? um.lugar }));
}

/**
 * Vai para um lugar do lado, e a fila anda: quem estava no caminho dá um passo para onde ele saiu.
 * Quem chega de fora empurra os outros para trás, e o que sobra vai para a reserva. No combate não
 * ficam buracos.
 */
export function vaiPara(mesa: Mesa, id: string, lugar: number, lado?: Lado): Mesa {
  const quem = mesa.ps.find((um) => um.id === id);
  if (!quem || lugar < 0 || lugar > LUGARES) return mesa;
  const para = lado ?? ladoDe(quem);
  const de = para === ladoDe(quem) ? (quem.lugar ?? 0) : 0;
  if (de === lugar && para === ladoDe(quem)) return mesa;
  const cheios = new Set(
    mesa.ps.filter((um) => um.id !== id && ladoDe(um) === para).map((um) => um.lugar),
  );
  // De fora: empurra até o primeiro buraco.
  let ate = lugar;
  while (cheios.has(ate)) ate++;
  const anda = (um: NaCena): number => {
    const { lugar: tem = 0 } = um;
    if (!tem || ladoDe(um) !== para || !cheios.has(lugar) || !lugar) return tem;
    if (!de) return tem >= lugar && tem < ate ? (tem + 1) % (LUGARES + 1) : tem;
    if (tem > de && tem <= lugar) return tem - 1;
    return tem < de && tem >= lugar ? tem + 1 : tem;
  };
  const ps = mesa.ps.map((um) =>
    um.id === id ? { ...um, lado: para, lugar } : { ...um, lugar: anda(um) },
  );
  return { ...mesa, ps: mesa.rod ? juntaFilas(ps) : ps };
}

/** Empurra (ou puxa, com número negativo) alguém na fila dele, até onde ela vai. */
export function empurra(mesa: Mesa, id: string, quanto: number): Mesa {
  const quem = mesa.ps.find((um) => um.id === id);
  if (!quem?.lugar || !quanto) return mesa;
  const fila = mesa.ps.filter((um) => ladoDe(um) === ladoDe(quem)).map(({ lugar }) => lugar ?? 0);
  return vaiPara(mesa, id, Math.max(1, Math.min(Math.max(...fila), quem.lugar + quanto)));
}

type NoLugar = Pick<Figurante, 'lado' | 'lugar'>;
/** Em Casas. No outro lado, conta da frente da fila do alvo, esteja onde estiver quem ataca. */
export const distancia = (a: NoLugar, b: NoLugar) =>
  a.lado === b.lado ? Math.abs(a.lugar - b.lugar) : b.lugar;
/** O maior alcance que o texto diz (`1/3` é 3). Sem número, chega em qualquer um. */
export const alcanceDe = (texto: string) => {
  const numeros = texto.match(/\d+/g)?.map(Number) ?? [];
  return numeros.length ? Math.max(...numeros) : Infinity;
};

export const daAmeaca = (b: Ameaca, id: string, n = b.n): NaCena => {
  const { img: _foto, corpo: _corpo, ...sem } = b;
  return {
    id,
    n,
    b: sem,
    pe: 0,
    lim: b.lim,
    prot: b.prot,
    protM: b.prot,
    pa: b.pa,
    paM: b.pa,
    pront: b.a.fuga,
    vel: b.vel,
    maz: [],
    ob: '',
  };
};
export const daFicha = (ficha: string, f: Ficha, id: string): NaCena => {
  const c = contas(f);
  return {
    id,
    n: f.nome || 'Sem nome',
    ficha,
    pe: c.pe,
    lim: Math.max(1, c.total),
    prot: c.protecao,
    protM: c.protecao,
    pa: f.pa.c,
    paM: f.pa.m,
    pront: f.fuga,
    vel: c.velocidade,
    maz: [],
    ob: '',
  };
};

/** Quem tem ficha aparece com os números que estão nela agora. */
export function comFicha(um: NaCena, f: Ficha | undefined): NaCena {
  if (!f) return um;
  const c = contas(f);
  return {
    ...um,
    n: f.nome || um.n,
    pe: c.pe,
    lim: Math.max(1, c.distribuido + c.extra || c.total),
    fora: torsoCheio(f),
    protM: c.protecao + (um.mais ?? 0),
    pa: f.pa.c,
    paM: f.pa.m,
    maz: MAZELAS.filter(({ k }) => f.maz[k]).map(({ n }) => n),
  };
}

/** De pé: ainda não chegou ao limite de Estresse, nem encheu o torso. */
export const dePe = ({ pe, lim, fora }: NaCena) => pe < lim && !fora;

/** Muda quem está na cena sem trocar de quem é a vez. */
export function mudaCena(
  mesa: Mesa,
  muda: (ps: NaCena[]) => NaCena[],
  ini: Mesa['ini'] = mesa.ini,
): Mesa {
  const daVez = ordemDaMesa(mesa)[mesa.vez]?.id;
  const ps = acomoda(muda(mesa.ps));
  const nova = { ...mesa, ini, ps: mesa.rod ? juntaFilas(ps) : ps };
  const vez = ordemDaMesa(nova).findIndex(({ id }) => id === daVez);
  return { ...nova, vez: vez < 0 ? Math.max(0, Math.min(mesa.vez, nova.ps.length - 1)) : vez };
}

/** Tira alguém da cena. Se era a vez dele, passa para o próximo antes. */
export function tiraDaCena(
  mesa: Mesa,
  id: string,
  pode: (um: NaCena) => boolean = dePe,
  cheia?: (um: NaCena) => number,
): Mesa {
  const daVez = mesa.rod ? ordemDaMesa(mesa)[mesa.vez]?.id : undefined;
  const outro = (um: NaCena) => um.id !== id && pode(um);
  const seguiu = daVez === id ? passaVez(mesa, outro, cheia) : mesa;
  const sem = mudaCena(seguiu, (ps) => ps.filter((um) => um.id !== id));
  return sem.noAr ? { ...sem, noAr: sem.noAr.filter(({ para }) => para !== id) } : sem;
}

/** O golpe acertou, e quem joga escolhe na ficha dele onde recebe. */
export const poeNoAr = (mesa: Mesa, golpe: Omit<GolpeNoAr, 'id'>): Mesa => ({
  ...mesa,
  noAr: [...(mesa.noAr ?? []), { ...golpe, id: novoId() }],
});
export const tiraDoAr = (mesa: Mesa, golpe: string): Mesa => ({
  ...mesa,
  noAr: mesa.noAr?.filter(({ id }) => id !== golpe),
});

export interface Onde {
  lado: Lado;
  lugar: number;
}
/** Põe uma Ameaça na cena. A segunda igual ganha um número no nome. */
export const poeAmeaca = (mesa: Mesa, b: Ameaca, onde?: Onde): Mesa => {
  const iguais = mesa.ps.filter((um) => um.b?.n === b.n).length;
  return mudaCena(mesa, (ps) => [
    ...ps,
    { ...daAmeaca(b, novoId(), iguais ? `${b.n} ${iguais + 1}` : b.n), ...onde },
  ]);
};
/** Põe uma Persona na cena, uma vez só. */
export const poePersona = (mesa: Mesa, ficha: string, f: Ficha, onde?: Onde): Mesa =>
  mesa.ps.some((um) => um.ficha === ficha)
    ? mesa
    : mudaCena(mesa, (ps) => [...ps, { ...daFicha(ficha, f, novoId()), ...onde }]);

/** Sobe ou desce um lugar na fila. */
export const moveNaFila = (mesa: Mesa, id: string, passo: 1 | -1): Mesa =>
  mudaCena(mesa, (ps) => {
    const de = ps.findIndex((um) => um.id === id);
    const para = de + passo;
    if (de < 0 || para < 0 || para >= ps.length) return ps;
    const nova = [...ps];
    [nova[de], nova[para]] = [nova[para], nova[de]];
    return nova;
  });

/** O turno começa: os PA e a Proteção voltam ao máximo, e a fila avança por cima de quem caiu. */
export const comecaVez = (
  mesa: Mesa,
  id: string,
  cheia: (pessoa: NaCena) => number = ({ protM }) => protM,
  pode: (pessoa: NaCena) => boolean = estaDePe,
): Mesa => ({
  ...mesa,
  ps: juntaFilas(mesa.ps, pode).map((um) =>
    um.id === id ? { ...um, pa: um.paM, prot: Math.max(um.prot, cheia(um)) } : um,
  ),
});

/** A Velocidade e a Prontidão de quem tem ficha são as dela, mesmo se mudaram no meio da cena. */
export const comVelocidades = (mesa: Mesa, dona: (um: NaCena) => Ficha | undefined): Mesa =>
  mudaCena(mesa, (ps) =>
    ps.map((um) => {
      const f = dona(um);
      return f ? { ...um, vel: contas(f).velocidade, pront: f.fuga } : um;
    }),
  );

/** Passa a vez para quem está de pé. `cheia` diz a Proteção de quem tem ficha. */
export function passaVez(
  mesa: Mesa,
  pode: (pessoa: NaCena) => boolean,
  cheia?: (pessoa: NaCena) => number,
): Mesa {
  if (!mesa.ps.some(pode)) return mesa;
  const ordem = ordemDaMesa(mesa);
  let vez = mesa.rod ? mesa.vez : -1;
  let rod = mesa.rod || 1;
  do {
    vez++;
    if (vez >= ordem.length) {
      vez = 0;
      rod++;
    }
  } while (!pode(ordem[vez]));
  return comecaVez({ ...mesa, vez, rod }, ordem[vez].id, cheia, pode);
}

/** Conta o que houve, para o palco mostrar. */
export const comLance = (mesa: Mesa, lance: Omit<Lance, 'n'>): Mesa => ({
  ...mesa,
  lance: { ...lance, n: (mesa.lance?.n ?? 0) + 1 },
});

/** Tira Proteção e causa PE em quem não tem ficha. O PE só entra se a Proteção acabou. */
export function golpeia(
  mesa: Mesa,
  para: string,
  {
    prot,
    pe,
    de,
    g,
    direto,
  }: {
    prot: number;
    pe: number;
    de?: string;
    g?: string | undefined;
    /** O PE entra mesmo com Proteção. */
    direto?: boolean | undefined;
  },
): Mesa {
  const alvo = mesa.ps.find((um) => um.id === para);
  if (!alvo || (!prot && !pe)) return mesa;
  const resta = Math.max(0, alvo.prot - prot);
  const entra = !resta || direto;
  const sofre = !entra ? 0 : Math.min(pe, alvo.lim - alvo.pe);
  const tira = alvo.prot - resta;
  const x = [tira && `−${tira} Prot.`, entra && pe && `${pe} PE`].filter(Boolean).join(' · ');
  return comLance(
    {
      ...mesa,
      ps: mesa.ps.map((um) =>
        um.id === para ? { ...um, prot: resta, pe: um.pe + Math.max(0, sofre) } : um,
      ),
    },
    { de, para, g, x: x || 'Aparou', t: entra && pe ? 'dano' : tira ? 'protecao' : 'nada' },
  );
}

/** O Aríete: quem ataca fica sem Proteção, e a do alvo zera se cair à metade ou menos. */
export function comAriete(mesa: Mesa, de: string, para: string, prot: number) {
  const tem = mesa.ps.find(({ id }) => id === para)?.prot ?? 0;
  return {
    mesa: { ...mesa, ps: mesa.ps.map((um) => (um.id === de ? { ...um, prot: 0 } : um)) },
    prot: Math.max(0, tem - prot) * 2 <= tem ? Math.max(prot, tem) : prot,
  };
}

const nomeDaMazela = (k: string) => MAZELAS.find((cada) => cada.k === k)?.n ?? k;
type Ajuda = Extract<Jogada, { t: 'curar' | 'marcar' | 'proteger' | 'apoiar' }>;
/** O que ela muda em quem está na cena. O que fica na ficha de alguém muda nela. */
function ajuda(um: NaCena, jogada: Ajuda): NaCena {
  switch (jogada.t) {
    case 'curar':
      return um.ficha ? um : { ...um, pe: Math.max(0, um.pe - jogada.pe) };
    case 'marcar': {
      if (um.ficha) return um;
      const nome = nomeDaMazela(jogada.k);
      const sem = um.maz.filter((cada) => cada !== nome);
      return { ...um, maz: jogada.poe ? [...sem, nome] : sem };
    }
    case 'proteger':
      return {
        ...um,
        prot: um.prot + jogada.prot,
        protM: um.protM + jogada.prot,
        mais: (um.mais ?? 0) + jogada.prot,
      };
    case 'apoiar':
      return um;
  }
}
function contaAAjuda(jogada: Ajuda): Pick<Lance, 'x' | 't'> {
  switch (jogada.t) {
    case 'curar':
      return { x: `cura ${jogada.pe} PE`, t: 'cura' };
    case 'marcar':
      return jogada.poe
        ? { x: nomeDaMazela(jogada.k), t: 'dano' }
        : { x: `sem ${nomeDaMazela(jogada.k)}`, t: 'cura' };
    case 'proteger':
      return { x: `+${jogada.prot} Prot.`, t: 'cura' };
    case 'apoiar':
      return { x: jogada.x, t: 'cura' };
  }
}

/** O que alguém fez pela ficha dele, no palco. */
export function jogaNoPalco(
  mesa: Mesa,
  ficha: string,
  jogada: Jogada,
  /** As fichas de quem joga. */
  deQuemJoga: readonly string[] = [],
  /** A folha dela, para entrar na cena. */
  f?: Ficha,
): Mesa {
  if (jogada.t === 'entrar') return f && mesa.vis ? poePersona(mesa, ficha, f) : mesa;
  const quem = mesa.ps.find((um) => um.ficha === ficha);
  if (!quem || !mesa.vis) return mesa;
  if (jogada.t === 'sair') return tiraDaCena(mesa, quem.id);
  if (jogada.t === 'receber') {
    // Só tira do ar o que é dela.
    return mesa.noAr?.some(({ id, para }) => id === jogada.golpe && para === quem.id)
      ? tiraDoAr(mesa, jogada.golpe)
      : mesa;
  }
  if (jogada.t === 'mover') return vaiPara(mesa, quem.id, jogada.lugar);
  if (jogada.t !== 'ferir') {
    const quais = jogada.t === 'curar' ? jogada.para : [jogada.para];
    const [sobre] = mesa.ps.filter(({ id }) => quais.includes(id));
    if (!sobre) return mesa;
    const ps = mesa.ps.map((um) => (quais.includes(um.id) ? ajuda(um, jogada) : um));
    return comLance(
      { ...mesa, ps },
      { de: quem.id, para: sobre.id, g: jogada.g, ...contaAAjuda(jogada) },
    );
  }
  const alvo = mesa.ps.find(({ id }) => id === jogada.para);
  // Em quem joga, quem causa PE é Quem Narra, que escolhe a região.
  if (!alvo || (alvo.ficha && deQuemJoga.includes(alvo.ficha))) return mesa;
  const { g, pe } = jogada;
  const { mesa: nova, prot } = jogada.ariete
    ? comAriete(mesa, quem.id, alvo.id, jogada.prot)
    : { mesa, prot: jogada.prot };
  if (!prot && !pe) {
    // Na mão, o golpe também aparece sem números.
    return mesa.mao ? comLance(mesa, { de: quem.id, para: alvo.id, g, x: '', t: 'nada' }) : nova;
  }
  return golpeia(nova, alvo.id, { prot, pe, g, de: quem.id, direto: !!jogada.direto || mesa.mao });
}

/**
 * O que a jogada muda nas fichas de quem ela atinge: o PE cai numa região sorteada do NPC, e a cura
 * e as Mazelas valem para qualquer um. `mesa` é a de depois da jogada. A ficha de quem usou fica de
 * fora: ela mesma já mudou a dela.
 */
export function nasFichas(
  mesa: Mesa,
  jogada: Jogada,
  ficha: string,
  fichas: readonly Guardada[],
  deQuemJoga: readonly string[] = [],
): Guardada[] {
  const muda = (quais: readonly string[], como: (f: Ficha) => Ficha) =>
    fichas
      .filter(
        ({ id }) => id !== ficha && mesa.ps.some((um) => um.ficha === id && quais.includes(um.id)),
      )
      .map(({ id, f }) => ({ id, f: como(f) }));
  if (jogada.t === 'curar') {
    return muda(jogada.para, (f) => cura(f, curaIgual(f, quantoCura(f, jogada.pe), true)));
  }
  if (jogada.t === 'marcar') {
    return muda([jogada.para], (f) =>
      jogada.poe ? comMazelas(f, [jogada.k]) : semMazela(f, jogada.k),
    );
  }
  if (jogada.t !== 'ferir' || !jogada.pe) return [];
  const alvo = mesa.ps.find(({ id }) => id === jogada.para);
  if (!alvo?.ficha || deQuemJoga.includes(alvo.ficha)) return [];
  if (alvo.prot && !jogada.direto && !mesa.mao) return [];
  return muda([jogada.para], (f) => {
    const partes = partesDe(f);
    return acumula(f, partes[dado(partes.length) - 1].k, jogada.pe);
  });
}

/** A cena no palco, com os números. */
export function noPalco(
  mesa: Mesa,
  fichas: readonly Guardada[],
  criadas: readonly Ameaca[],
): CenaNoPalco {
  const ordem = ordemDaMesa(mesa);
  return {
    rod: mesa.rod,
    vez: mesa.rod ? (ordem[mesa.vez]?.id ?? null) : null,
    fundo: mesa.fundo ?? '',
    lance: mesa.lance,
    noAr: mesa.noAr,
    mao: mesa.mao,
    quem: ordem.map((cada): Figurante => {
      const f = fichas.find(({ id }) => id === cada.ficha)?.f;
      const um = comFicha(cada, f);
      const criada = um.b && criadas.find(({ id }) => id === um.b?.id);
      const papel = f && contas(f).papel;
      return {
        id: um.id,
        n: um.n,
        lado: ladoDe(um),
        lugar: um.lugar ?? 0,
        ic: papel?.k ?? (um.b ? desenhoDaAmeaca({ ...um.b, img: criada?.img }) : 'pessoa'),
        cor: papel?.cor ?? (um.b ? COR_DO_GRAU[um.b.g - 1] : '#8d8577'),
        corpo: um.corpo ?? f?.corpo ?? criada?.corpo,
        foto: f?.portrait || criada?.img,
        vira: um.vira,
        esc: um.esc,
        alt: um.alt,
        ficha: um.ficha,
        pe: { v: um.pe, m: um.lim },
        prot: { v: um.prot, m: Math.max(um.prot, um.protM) },
        pa: { v: um.pa, m: um.paM },
        aberto: um.prot === 0,
        caiu: !dePe(um),
        maz: um.maz,
      };
    }),
  };
}
