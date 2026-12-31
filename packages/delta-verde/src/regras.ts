/* As contas da ficha: perícias, máximos, criação e laços. */
import { dado, embaralha, umDe } from './dados';
import { EPOCAS } from './epocas';
import { OCUPACOES, existeEm } from './ocupacoes';
import { ANTINATURAL, ESPECIALIDADES, PERICIAS } from './pericias';
import { LACOS, MOTIVACOES } from './textos';
import type { Criado, Epoca, Ficha, Laco, Ocupacao, Pericia, Pontos, Valores } from './tipos';

export const novoId = () => Math.random().toString(36).slice(2, 10);

export const SEM_PONTOS: Pontos = { b: 0, x: 0 };

export const fichaNova = (epoca = 'hoje'): Ficha => ({
  v: 1,
  sis: 'dossie',
  amb: epoca,
  nome: '',
  cod: '',
  jog: '',
  prof: '',
  emp: '',
  idade: '',
  sexo: '',
  nac: '',
  edu: '',
  img: '',
  a: { for: 12, con: 12, des: 12, int: 12, pod: 12, car: 12 },
  dt: {},
  pv: 12,
  von: 12,
  san: 60,
  rup: 48,
  sk: {},
  esc: [],
  ext: [],
  vio: 0,
  des: 0,
  vet: '',
  lac: [],
  mot: [],
  trm: [],
  col: null,
  armas: [],
  itens: [],
  h: {},
  notas: [],
  qd: [],
  tm: {},
});

export const epocaDe = (chave: string, criado: Criado): Epoca =>
  [...EPOCAS, ...criado.op].find((epoca) => epoca.k === chave) ?? EPOCAS[0];

/** Uma época criada na mesa usa as armas, os itens e as profissões da que serviu de base. */
export const chaveDaEpoca = (epoca: Epoca) => epoca.base ?? epoca.k;

/** A descrição de uma perícia, criada ou pronta. */
export function descricaoDaPericia(nome: string, criado: Criado): string {
  const pronta =
    criado.per.find(([dela]) => dela === nome)?.[2] ||
    PERICIAS.find(([dela]) => dela === nome)?.[2];
  if (pronta) return pronta;
  const [, tipo, qual] = /^(.+?) \((.+)\)$/.exec(nome) ?? [];
  return tipo && ESPECIALIDADES[tipo]
    ? ESPECIALIDADES[tipo][1].replace('$1', qual.toLowerCase())
    : '';
}

export const danoExtra = (forca: number) =>
  forca <= 4 ? '-2' : forca <= 8 ? '-1' : forca <= 12 ? '0' : forca <= 16 ? '1' : '2';

/** O que o passado soma nas perícias. */
function doPassado(vet: string, daProfissao: Map<string, number>): Record<string, number> {
  if (!vet) return {};
  const soma: Record<string, number> = { Ocultismo: vet === 'coisas' ? 20 : 10 };
  if (vet === 'coisas') soma[ANTINATURAL] = 10;
  if (vet === 'dureza') {
    const melhores = [...daProfissao]
      .filter(([nome]) => nome !== ANTINATURAL)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    for (const [nome] of melhores) soma[nome] = (soma[nome] ?? 0) + 10;
  }
  return soma;
}

export type Contas = ReturnType<typeof deriva>;

export function deriva(ficha: Ficha, criado: Criado) {
  const pr: Ocupacao | undefined = [...OCUPACOES, ...criado.pro].find(({ n }) => n === ficha.prof);
  const daProfissao = new Map(pr?.sk);
  for (const nome of ficha.esc) {
    const escolhida = pr?.op.find(([dela]) => dela === nome);
    if (escolhida) {
      daProfissao.set(nome, Math.max(daProfissao.get(nome) ?? 0, escolhida[1]));
    }
  }
  const base = (nome: string) =>
    PERICIAS.find(([dela]) => dela === nome)?.[1] ??
    criado.per.find(([dela]) => dela === nome)?.[1] ??
    0;
  const nomes = new Set([
    ...PERICIAS.map(([nome]) => nome),
    ...daProfissao.keys(),
    ...ficha.ext,
    ...Object.keys(ficha.sk).filter((nome) => ficha.sk[nome].b || ficha.sk[nome].x),
  ]);
  const passado = doPassado(ficha.vet, daProfissao);
  const ps = [...nomes]
    .sort((a, b) => a.localeCompare(b, 'pt'))
    .map((nome): Pericia => {
      const b = base(nome);
      const pro = daProfissao.get(nome) ?? 0;
      const pontos = ficha.sk[nome] ?? SEM_PONTOS;
      const comeco = Math.max(b, pro);
      // O bônus de 20 não passa de 80.
      const comBonus = pontos.b ? Math.max(comeco, Math.min(80, comeco + pontos.b * 20)) : comeco;
      const ex = passado[nome] ?? 0;
      return {
        k: nome,
        b,
        pro,
        bo: pontos.b,
        x: pontos.x,
        ex,
        m: !!pontos.m,
        t: Math.max(0, Math.min(99, comBonus + ex + pontos.x)),
      };
    });
  const P: Record<string, Pericia> = Object.fromEntries(ps.map((uma) => [uma.k, uma]));
  return {
    op: epocaDe(ficha.amb, criado),
    pr,
    ps,
    /** As perícias, pelo nome. */
    P,
    pvM: Math.ceil((ficha.a.for + ficha.a.con) / 2),
    vonM: ficha.a.pod,
    sanM: 99 - (P[ANTINATURAL]?.t ?? 0),
    dx: danoExtra(ficha.a.for),
    prot: Math.max(0, ...ficha.itens.filter((item) => item.eq).map((item) => item.pr)),
    /** Bônus de 20 já gastos, escolhas que faltam e quantos laços a profissão dá. */
    bon: Object.values(ficha.sk).reduce((soma, { b }) => soma + b, 0),
    falta: (pr?.q ?? 0) - ficha.esc.length,
    nl: Math.max(0, (pr?.l ?? 3) - (ficha.vet === 'dureza' ? 1 : 0)),
    /** Com 2 ou menos de Vontade, −20 em tudo. */
    baixo: ficha.von <= 2 && ficha.a.pod > 0,
  };
}

/** Vida, Vontade, Sanidade e ruptura de quem acabou de ser criado. */
export function encheRecursos(ficha: Ficha, criado: Criado): Ficha {
  const contas = deriva(ficha, criado);
  const { pod } = ficha.a;
  // O cativeiro baixa o POD sem mexer mais na Sanidade.
  const antes = pod + (ficha.vet === 'cativeiro' ? 3 : 0);
  const perdeu = ficha.vet === 'coisas' ? pod : ficha.vet ? 5 : 0;
  const san = Math.max(0, Math.min(contas.sanM, antes * 5 - perdeu));
  return { ...ficha, pv: contas.pvM, von: pod, san, rup: Math.max(0, san - pod) };
}

/** Quando um máximo muda, o valor de agora acompanha. */
export function acompanhaMaximos(antes: Ficha, depois: Ficha, criado: Criado): Ficha {
  const era = deriva(antes, criado);
  const ficou = deriva(depois, criado);
  const nova = { ...depois };
  for (const [chave, velho, novo] of [
    ['pv', era.pvM, ficou.pvM],
    ['von', era.vonM, ficou.vonM],
  ] as const) {
    if (depois[chave] === antes[chave] && velho !== novo) {
      const valor = antes[chave];
      nova[chave] =
        valor >= velho ? novo : valor <= 0 ? 0 : Math.max(1, Math.min(novo, valor + novo - velho));
    }
  }
  nova.san = Math.min(nova.san, ficou.sanM);
  return nova;
}

/** Os conjuntos de atributos prontos. */
export const CONJUNTOS = [
  [13, 13, 12, 12, 11, 11],
  [15, 14, 12, 11, 10, 10],
  [17, 14, 13, 10, 10, 8],
];

/** Põe os maiores números onde a profissão mais usa. */
export function distribuiAtributos(
  numeros: readonly number[],
  profissao: Ocupacao | undefined,
): Valores {
  const nome = profissao?.n ?? '';
  const ordem = /especial|Policial|Soldado|Bombeiro|Crimin/.test(nome)
    ? (['con', 'for', 'des', 'pod', 'int', 'car'] as const)
    : /Médic|Cient|Engen|Perito|Analista|Antrop/.test(nome)
      ? (['int', 'pod', 'des', 'con', 'car', 'for'] as const)
      : (['pod', 'car', 'int', 'des', 'con', 'for'] as const);
  const doMaior = [...numeros].sort((a, b) => b - a);
  return Object.fromEntries(ordem.map((chave, i) => [chave, doMaior[i]])) as Valores;
}

const BONUS_COMUNS = [
  'Alerta',
  'Esquiva',
  'Ler Pessoas',
  'Busca',
  'Furtividade',
  'Persuasão',
  'Primeiros Socorros',
  'Atletismo',
  'Ocultismo',
  'Dirigir',
  'Armas de Fogo',
  'Criminologia',
];

/** Escolhe o que falta na profissão e gasta os oito bônus. */
export function distribuiBonus(ficha: Ficha, criado: Criado): Ficha {
  const { pr } = deriva(ficha, criado);
  if (!pr) return ficha;
  const livres = embaralha(pr.op.map(([nome]) => nome).filter((nome) => !ficha.esc.includes(nome)));
  const falta = Math.max(0, pr.q - ficha.esc.length);
  let nova: Ficha = { ...ficha, esc: [...ficha.esc, ...livres.slice(0, falta)] };
  for (let vez = 0; vez < 99; vez++) {
    const { bon, P } = deriva(nova, criado);
    if (bon >= 8) break;
    const nome = umDe(BONUS_COMUNS);
    const pontos = nova.sk[nome] ?? SEM_PONTOS;
    if (P[nome].t <= 60 && pontos.b < 2) {
      nova = { ...nova, sk: { ...nova.sk, [nome]: { ...pontos, b: pontos.b + 1 } } };
    }
  }
  return nova;
}

/** Soma ou tira de um laço, de 0 a 99. */
export const mudaLaco = (ficha: Ficha, id: string, quanto: number): Laco[] =>
  ficha.lac.map((laco) =>
    laco.id === id ? { ...laco, v: Math.max(0, Math.min(99, laco.v + quanto)) } : laco,
  );

export const nomeSorteado = (epoca: Epoca) =>
  `${umDe(dado(2) > 1 ? epoca.nf : epoca.nm)} ${umDe(epoca.sn)}`;
export const idadeSorteada = () => String(26 + dado(30));

/** Um agente inteiro, à sorte. O que a pessoa já escreveu fica. */
export function agenteSorteado(ficha: Ficha, criado: Criado, epoca: Epoca): Ficha {
  const profissao = umDe(OCUPACOES.filter((uma) => existeEm(uma.e, chaveDaEpoca(epoca))));
  const a = distribuiAtributos(umDe(CONJUNTOS), profissao);
  const nova: Ficha = {
    ...ficha,
    prof: profissao.n,
    esc: [],
    sk: {},
    vet: '',
    a,
    nome: ficha.nome || nomeSorteado(epoca),
    emp: ficha.emp || umDe(epoca.emp),
    idade: ficha.idade || idadeSorteada(),
    mot: embaralha(MOTIVACOES).slice(0, 5),
    lac: embaralha(LACOS)
      .slice(0, profissao.l)
      .map((nome) => ({ id: novoId(), n: nome, x: '', v: a.car })),
  };
  return encheRecursos(distribuiBonus(nova, criado), criado);
}

/** Troca o passado e refaz o que ele muda. */
export function comPassado(
  antes: Ficha,
  vet: string,
  criado: Criado,
  traumaDele: Ficha['trm'],
): Ficha {
  if (antes.vet === vet) return antes;
  const a = { ...antes.a };
  let { lac } = antes;
  const nosLacos = (quanto: number) =>
    lac.map((laco) => ({ ...laco, v: Math.max(0, laco.v + quanto) }));
  // Desfaz o passado que estava.
  if (antes.vet === 'violencia') {
    a.car += 3;
    lac = nosLacos(3);
  }
  if (antes.vet === 'cativeiro') a.pod += 3;
  if (vet === 'violencia') {
    a.car = Math.max(1, a.car - 3);
    lac = nosLacos(-3);
  }
  if (vet === 'cativeiro') a.pod = Math.max(1, a.pod - 3);
  const nova = { ...antes, vet, a, lac };
  return encheRecursos(
    {
      ...nova,
      lac: vet === 'dureza' ? lac.slice(0, deriva(nova, criado).nl) : lac,
      vio: vet === 'violencia' ? 3 : 0,
      des: vet === 'cativeiro' ? 3 : 0,
      trm: [
        ...antes.trm.filter(({ o }) => o !== 'Passado'),
        ...(vet === 'coisas' ? traumaDele : []),
      ],
    },
    criado,
  );
}
