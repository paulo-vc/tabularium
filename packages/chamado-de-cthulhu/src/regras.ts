import type { Chave, Criado, Epoca, Ficha, Valores } from './tipos';
import { dado, rolaFormula } from './dados';
import { EPOCAS } from './epocas';
import { OCUPACOES } from './ocupacoes';
import { CARACTERISTICAS, CREDITO, MYTHOS, baseDaPericia, periciasDaEpoca } from './pericias';
import { faixaDeCredito } from './textos';

export const novoId = () => Math.random().toString(36).slice(2, 10);

export const fichaNova = (epoca = 'a20'): Ficha => ({
  v: 1,
  sis: 'coc',
  amb: epoca,
  nome: '',
  jog: '',
  oc: '',
  idade: 30,
  sexo: '',
  res: '',
  nas: '',
  img: '',
  a: { for: 50, con: 50, tam: 50, des: 50, apa: 50, edu: 50, int: 50, pod: 50 },
  pv: 10,
  san: 50,
  pm: 10,
  sorte: 50,
  dia: 50,
  fl: {},
  sk: {},
  ext: [],
  esc: [],
  f: '',
  armas: [],
  itens: [],
  din: { cx: null, pa: null, gd: null, x: '' },
  h: {},
  ch: '',
  trm: [],
  col: null,
  notas: [],
  fei: [],
  tal: [],
  adj: {},
  op: { pulp: epoca === 'pulp', slots: false, gs: true },
  tm: {},
  qd: [],
});

export const niveis = (valor: number) => [valor, Math.floor(valor / 2), Math.floor(valor / 5)];

export const danoExtra = (soma: number): [string, number] =>
  soma < 65
    ? ['-2', -2]
    : soma < 85
      ? ['-1', -1]
      : soma < 125
        ? ['0', 0]
        : soma < 165
          ? ['1d4', 1]
          : soma < 205
            ? ['1d6', 2]
            : ((degrau): [string, number] => [`${2 + degrau}d6`, 3 + degrau])(
                Math.floor((soma - 205) / 80),
              );

export const epocaDe = (chave: string, mesa: Criado) =>
  [...EPOCAS, ...mesa.amb].find((epoca) => epoca.k === chave) ?? EPOCAS[0];

const CHAVES: Record<string, Chave> = Object.fromEntries(
  CARACTERISTICAS.map(([chave]) => [chave, chave]),
);

export type Contas = ReturnType<typeof deriva>;

export function deriva(ficha: Ficha, mesa: Criado) {
  const amb = epocaDe(ficha.amb, mesa);
  const oc = [...OCUPACOES, ...mesa.oc].find((ocupacao) => ocupacao.n === ficha.oc);
  const a = ficha.a;
  const trocada = (mesma: string) => {
    let l1 = mesma;
    for (let i = 0; i < 3 && amb.tira.includes(l1) && amb.troca?.[l1]; i++) {
      l1 = amb.troca[l1];
    }
    return l1;
  };
  const daOcupacao = new Set([...(oc?.sk.map(trocada) ?? []), ...ficha.esc, CREDITO]);
  const nomes = [
    ...new Set([
      ...periciasDaEpoca(amb),
      ...ficha.ext,
      ...Object.keys(ficha.sk).filter(
        (chave) => ficha.sk[chave].o + ficha.sk[chave].p + ficha.sk[chave].x > 0,
      ),
    ]),
  ].sort((a, b) => a.localeCompare(b, 'pt'));
  const ehDaOcupacao = (pericia: string) =>
    daOcupacao.has(pericia) ||
    [...daOcupacao].some((item) =>
      ['Arte e Ofício', 'Ciência', 'Pilotar', 'Sobrevivência'].includes(item)
        ? pericia.startsWith(`${item} (`)
        : item === 'Língua (Outra)' && /^Língua \(/.test(pericia),
    );
  const pericias = nomes.map((nome) => {
    const pontos = ficha.sk[nome] ?? { o: 0, p: 0, x: 0 };
    const basica = baseDaPericia(nome, a, amb, [
      ...(amb.ex ?? []),
      ...(mesa.per ?? []).map((criada): [string, number] => [criada[0], criada[1]]),
    ]);
    return {
      k: nome,
      b: basica,
      o: pontos.o,
      p: pontos.p,
      x: pontos.x,
      t: Math.max(0, Math.min(nome === MYTHOS ? 99 : 999, basica + pontos.o + pontos.p + pontos.x)),
      m: pontos.m,
      oc: ehDaOcupacao(nome),
    };
  });
  const porNome: Partial<Record<string, (typeof pericias)[number]>> = Object.fromEntries(
    pericias.map((pericia) => [pericia.k, pericia]),
  );
  const [dx, corpo] = danoExtra(a.for + a.tam);
  const idade = ficha.idade;
  const ajuste = (chave: string) => ficha.adj[chave] ?? 0;
  const mov = a.des < a.tam && a.for < a.tam ? 7 : a.des > a.tam && a.for > a.tam ? 9 : 8;
  const formula = oc?.f ?? 'e4';
  const opcoes = formula
    .split('/')
    .filter((item) => item in CHAVES)
    .map((item) => CHAVES[item]);
  const escolhida =
    ficha.f && opcoes.includes(ficha.f as Chave)
      ? (ficha.f as Chave)
      : opcoes.sort((a2, b) => a[b] - a[a2])[0];
  const pontosDaOcupacao = oc ? (formula === 'e4' ? a.edu * 4 : a.edu * 2 + a[escolhida] * 2) : 0;
  const pontosDeInteresse = a.int * 2;
  const gastosDaOcupacao = pericias.reduce((soma, pericia) => soma + pericia.o, 0);
  const gastosDeInteresse = pericias.reduce((soma, pericia) => soma + pericia.p, 0);
  const credito = porNome[CREDITO]?.t ?? 0;
  const [faixa, naMao, bens, porDia] = faixaDeCredito(credito);
  const valor = amb.mo.m;
  const capacidade =
    Math.floor(a.for / 5) +
    ficha.itens.filter((item) => item.eq).reduce((soma, item) => soma + item.bo, 0);
  const carga =
    ficha.itens.reduce((soma, item) => soma + item.s * item.q, 0) +
    ficha.armas.reduce((soma, arma) => soma + arma.s, 0);
  const protecao = ficha.itens
    .filter((item) => item.eq && item.pr)
    .reduce(
      (soma, item) => soma + Math.max(0, item.pr - (ficha.op.slots ? Math.floor(item.dg / 10) : 0)),
      0,
    );
  const sanM = 99 - (porNome[MYTHOS]?.t ?? 0);
  const avisos: string[] = [];
  if (oc && credito < oc.cr[0]) {
    avisos.push(`${amb.al?.[CREDITO] ?? CREDITO} abaixo do mínimo da ocupação (${oc.cr[0]})`);
  }
  if (oc && credito > oc.cr[1]) {
    avisos.push(`${amb.al?.[CREDITO] ?? CREDITO} acima do máximo da ocupação (${oc.cr[1]})`);
  }
  if (oc && gastosDaOcupacao > pontosDaOcupacao) {
    avisos.push(`Passou ${gastosDaOcupacao - pontosDaOcupacao} pontos de ocupação`);
  }
  if (gastosDeInteresse > pontosDeInteresse) {
    avisos.push(`Passou ${gastosDeInteresse - pontosDeInteresse} pontos de interesse`);
  }
  return {
    amb: amb,
    oc: oc,
    ps: pericias,
    P: porNome,
    pvM: Math.max(1, Math.floor((a.con + a.tam) / (ficha.op.pulp ? 5 : 10)) + ajuste('pv')),
    pmM: Math.max(0, Math.floor(a.pod / 5) + ajuste('pm')),
    sanM: sanM,
    mov: Math.max(
      1,
      mov - (idade >= 40 ? Math.min(5, Math.floor(idade / 10) - 3) : 0) + ajuste('mov'),
    ),
    dx: dx,
    corpo: corpo,
    po: pontosDaOcupacao,
    pi: pontosDeInteresse,
    go: gastosDaOcupacao,
    gi: gastosDeInteresse,
    falta: oc ? oc.so + oc.li - ficha.esc.length : 0,
    cr: credito,
    cx: [faixa, naMao * valor, bens * valor, porDia * valor] as const,
    carga: carga,
    cap: capacidade,
    prot: protecao,
    ocS: daOcupacao,
    av: avisos,
  };
}

export const emDinheiro = (valor: number, epoca: Epoca) => {
  const redondo = valor >= 100 ? Math.round(valor) : Math.round(valor * 100) / 100;
  const escrito = redondo.toLocaleString(
    'pt-BR',
    Number.isInteger(redondo) ? {} : { minimumFractionDigits: 2 },
  );
  if (epoca.mo.d && epoca.mo.s.length > 1) {
    return `${escrito} ${epoca.mo.s}`;
  } else {
    return `${epoca.mo.s} ${escrito}`;
  }
};

export const sorteiaCaracteristicas = (): Valores =>
  Object.fromEntries(
    CARACTERISTICAS.map(([chave, , , dados]) => [chave, rolaFormula(dados).t * 5]),
  ) as Valores;

export const FAIXAS_DE_IDADE: readonly (readonly [
  number,
  number,
  number,
  Chave[],
  number,
  number,
  string,
])[] = [
  [
    15,
    19,
    0,
    ['for', 'tam'],
    5,
    0,
    'Tire 5 de FOR ou TAM e 5 de EDU. Role a Sorte duas vezes e fique com a maior.',
  ],
  [20, 39, 1, [], 0, 0, 'Uma chance de melhorar a EDU.'],
  [
    40,
    49,
    2,
    ['for', 'con', 'des'],
    5,
    5,
    'Duas chances de EDU. Tire 5 de FOR, CON ou DES e 5 de CAR.',
  ],
  [
    50,
    59,
    3,
    ['for', 'con', 'des'],
    10,
    10,
    'Três chances de EDU. Tire 10 de FOR, CON ou DES e 10 de CAR.',
  ],
  [
    60,
    69,
    4,
    ['for', 'con', 'des'],
    20,
    15,
    'Quatro chances de EDU. Tire 20 de FOR, CON ou DES e 15 de CAR.',
  ],
  [
    70,
    79,
    4,
    ['for', 'con', 'des'],
    40,
    20,
    'Quatro chances de EDU. Tire 40 de FOR, CON ou DES e 20 de CAR.',
  ],
  [
    80,
    120,
    4,
    ['for', 'con', 'des'],
    80,
    25,
    'Quatro chances de EDU. Tire 80 de FOR, CON ou DES e 25 de CAR.',
  ],
];

export function aplicaIdade(ficha: Ficha) {
  const faixa =
    FAIXAS_DE_IDADE.find((faixa) => ficha.idade >= faixa[0] && ficha.idade <= faixa[1]) ??
    FAIXAS_DE_IDADE[1];
  const a = { ...ficha.a };
  const mudou: string[] = [];
  if (faixa[0] === 15) {
    a.edu = Math.max(1, a.edu - 5);
    mudou.push('EDU −5');
  }
  let falta = faixa[4];
  const tirado: Partial<Record<Chave, number>> = {};
  while (falta > 0) {
    const maior = [...faixa[3]].sort((a2, b) => a[b] - a[a2])[0];
    if (a[maior] <= 5) {
      break;
    }
    a[maior] -= 5;
    falta -= 5;
    tirado[maior] = (tirado[maior] ?? 0) + 5;
  }
  for (const [chave, valor] of Object.entries(tirado)) {
    mudou.push(`${chave === 'apa' ? 'CAR' : chave.toUpperCase()} −${valor}`);
  }
  if (faixa[5]) {
    a.apa = Math.max(1, a.apa - faixa[5]);
    mudou.push(`CAR −${faixa[5]}`);
  }
  for (let i = 0; i < faixa[2]; i++) {
    if (dado(100) > a.edu) {
      const saiu = dado(10);
      a.edu = Math.min(99, a.edu + saiu);
      mudou.push(`EDU +${saiu}`);
    }
  }
  return { a: a, x: mudou.join(', ') || 'Nada mudou' };
}

export function distribuiPontos(ficha: Ficha, mesa: Criado) {
  const nova = { ...ficha, sk: { ...ficha.sk }, esc: [...ficha.esc] };
  let contas = deriva(nova, mesa);
  const { oc } = contas;
  if (!oc) {
    return ficha;
  }
  const sociais = ['Charme', 'Intimidação', 'Lábia', 'Persuasão'].filter(
    (item) => !contas.ocS.has(item),
  );
  const livres = [
    'Encontrar',
    'Escutar',
    'Furtividade',
    'Esquivar',
    'Primeiros Socorros',
    'Psicologia',
    'História',
  ].filter((item) => !contas.ocS.has(item) && contas.P[item]);
  const faltamSociais =
    oc.so -
    nova.esc.filter((pericia) => ['Charme', 'Intimidação', 'Lábia', 'Persuasão'].includes(pericia))
      .length;
  for (let i = 0; i < faltamSociais && sociais.length && nova.esc.length < oc.so + oc.li; i++) {
    nova.esc.push(sociais.splice(dado(sociais.length) - 1, 1)[0]);
  }
  while (nova.esc.length < oc.so + oc.li && livres.length) {
    nova.esc.push(livres.splice(dado(livres.length) - 1, 1)[0]);
  }
  const soma = (nome: string, onde: 'o' | 'p', quantos: number) => {
    const pontos = nova.sk[nome] ?? { o: 0, p: 0, x: 0 };
    nova.sk[nome] = { ...pontos, [onde]: pontos[onde] + quantos };
  };
  contas = deriva(nova, mesa);
  let resta = contas.po - contas.go;
  const alvo = Math.round((oc.cr[0] + Math.min(oc.cr[1], oc.cr[0] + 25)) / 2);
  const credito = contas.cr;
  if (credito < alvo && resta > 0) {
    const b = Math.min(resta, alvo - credito);
    soma(CREDITO, 'o', b);
    resta -= b;
  }
  const espalha = (nomes: string[], onde: 'o' | 'p', quantos: number, teto: number) => {
    let voltas = 0;
    while (quantos > 0 && voltas++ < 400) {
      const contas = deriva(nova, mesa);
      const abaixo = nomes.filter((item) => (contas.P[item]?.t ?? 99) < teto);
      if (!abaixo.length) {
        break;
      }
      const passo = Math.min(quantos, 5);
      soma(abaixo[dado(abaixo.length) - 1], onde, passo);
      quantos -= passo;
    }
  };
  espalha(
    [...contas.ocS].filter((item) => item !== CREDITO && item !== MYTHOS && contas.P[item]),
    'o',
    resta,
    75,
  );
  contas = deriva(nova, mesa);
  espalha(
    [...contas.ocS].filter((item) => item !== CREDITO && contas.P[item]),
    'o',
    contas.po - contas.go,
    95,
  );
  espalha(
    [
      'Esquivar',
      'Encontrar',
      'Escutar',
      'Furtividade',
      'Primeiros Socorros',
      'Ocultismo',
      'Escalar',
      'Natação',
      'Lutar (Briga)',
    ]
      .filter((item) => contas.P[item])
      .sort(() => Math.random() - 0.5)
      .slice(0, 5),
    'p',
    contas.pi - contas.gi,
    70,
  );
  contas = deriva(nova, mesa);
  espalha(
    contas.ps
      .map((pessoa) => pessoa.k)
      .filter((pessoa) => ![CREDITO, MYTHOS, 'Língua Nativa'].includes(pessoa)),
    'p',
    contas.pi - contas.gi,
    75,
  );
  return nova;
}

export const limpaPontos = (ficha: Ficha): Ficha => ({
  ...ficha,
  sk: Object.fromEntries(
    Object.entries(ficha.sk).map(([chave, valor]) => [chave, { ...valor, o: 0, p: 0 }]),
  ),
  esc: [],
});

export const encheRecursos = (ficha: Ficha, mesa: Criado): Ficha => {
  const contas = deriva(ficha, mesa);
  return {
    ...ficha,
    pv: contas.pvM,
    pm: contas.pmM,
    san: Math.min(contas.sanM, ficha.a.pod),
    dia: Math.min(contas.sanM, ficha.a.pod),
  };
};

export function acompanhaMaximos(antes: Ficha, depois: Ficha, mesa: Criado) {
  const contasAntes = deriva(antes, mesa);
  const contasDepois = deriva(depois, mesa);
  const nova = { ...depois };
  for (const [chave, valor] of [
    ['pv', 'pvM'],
    ['pm', 'pmM'],
  ] as const) {
    if (depois[chave] === antes[chave] && contasAntes[valor] !== contasDepois[valor]) {
      nova[chave] =
        antes[chave] >= contasAntes[valor]
          ? contasDepois[valor]
          : antes[chave] <= 0
            ? 0
            : Math.max(
                1,
                Math.min(
                  contasDepois[valor],
                  antes[chave] + contasDepois[valor] - contasAntes[valor],
                ),
              );
    }
  }
  if (antes.a.pod !== depois.a.pod && depois.san === antes.san) {
    nova.san = Math.max(0, Math.min(contasDepois.sanM, antes.san + depois.a.pod - antes.a.pod));
    if (antes.dia === antes.san) {
      nova.dia = nova.san;
    }
  }
  nova.san = Math.min(nova.san, contasDepois.sanM);
  nova.pv = Math.min(nova.pv, contasDepois.pvM);
  return nova;
}
