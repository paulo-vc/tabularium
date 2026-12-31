/* A ficha vazia e as contas dela. */
import { PAPEIS } from './papeis';
import {
  alcanceDoItem,
  camposDoCatalogo,
  danoDoItem,
  espacosDosItens,
  naMao,
  ocupa,
  protecaoDosItens,
  quebrado,
  regioesMinimas,
  tirosDoItem,
} from './itens';
import type { Atributo, Equipamento, Estresse, Ficha, Item, Membro, Parte, Regiao } from './tipos';
import { CONHECIMENTOS } from './textos';
import { PE_DA_COMPANHIA } from './usos';

export const novoId = () => Math.random().toString(36).slice(2, 10);

export const PONTOS_DE_ATRIBUTO = 10;
export const PE_DA_PROTESE = 5;

export const ATRIBUTOS: readonly (readonly [
  chave: Atributo,
  nome: string,
  curto: string,
  cor: string,
  desenho: string,
])[] = [
  ['carne', 'Carne', 'Carne', '#d7463e', 'atr_carne'],
  ['forca', 'Força', 'Força', '#d7418f', 'atr_forca'],
  ['fuga', 'Prontidão', 'Prontidão', '#6a5ad7', 'atr_prontidao'],
  ['determinacao', 'Determinação', 'Determ.', '#e0c24a', 'atr_determinacao'],
  ['mente', 'Mente', 'Mente', '#3fc29a', 'atr_mente'],
];
export const REGIOES: readonly (readonly [chave: Regiao, nome: string, curto: string])[] = [
  ['torso', 'Torso', 'Torso'],
  ['bdir', 'Braço Direito', 'Braço Dir.'],
  ['besq', 'Braço Esquerdo', 'Braço Esq.'],
  ['pdir', 'Perna Direita', 'Perna Dir.'],
  ['pesq', 'Perna Esquerda', 'Perna Esq.'],
];
export const NOME_DA_REGIAO = {
  ...Object.fromEntries(REGIOES.map(([chave, nome]) => [chave, nome])),
  amparo: 'Amparo',
  companhia: 'Companhia',
} as Record<Parte, string>;
export const MEMBROS: readonly Membro[] = ['bdir', 'besq', 'pdir', 'pesq'];

export const fichaNova = (): Ficha => ({
  nome: '',
  jogador: '',
  papel: 'quem_age',
  motivacao: '',
  evolucoes: '',
  carne: 0,
  forca: 0,
  fuga: 0,
  determinacao: 0,
  mente: 0,
  protbonus: 0,
  menosreg: '',
  mazoutras: '',
  descricao: '',
  notas: '',
  estresse: {
    torso: { c: 0, m: 0, stage: 0 },
    bdir: { c: 0, m: 0, stage: 0 },
    besq: { c: 0, m: 0, stage: 0 },
    pdir: { c: 0, m: 0, stage: 0 },
    pesq: { c: 0, m: 0, stage: 0 },
  },
  conh: {},
  maz: {},
  fardos: {},
  habsel: {},
  pros: {},
  habil: [],
  inv: [],
  foa: 0,
  zona: 'normal',
  pa: { c: 5, m: 5 },
  corOv: null,
  velOv: null,
  espbonus: 0,
  portrait: '',
  tema: '',
  acc: '',
  aj: {},
  equipa: true,
});

export const papelDe = (chave: string) => PAPEIS.find(({ k }) => k === chave) ?? PAPEIS[0];
export const metade = (valor: number) => Math.floor(valor / 2);

/** Quantas vezes tem a habilidade, entre as adquiridas. */
export const vezesQueTem = ({ habil }: Ficha, nome: string) =>
  habil.filter(({ n }) => n.trim().toLowerCase().startsWith(nome.toLowerCase())).length;
export const temHabilidade = (s: Ficha, nome: string) => vezesQueTem(s, nome) > 0;

/** Sem o membro, e sem prótese no lugar. */
export const perdeu = (s: Ficha, k: Regiao) => k !== 'torso' && s.estresse[k].stage > 0;
/** De carne: nem perdida, nem prótese. É por estas que o limite da Persona se divide. */
export const deCarne = (s: Ficha, k: Regiao) => k === 'torso' || (!perdeu(s, k) && !s.pros[k]);

interface NoCorpo {
  k: Parte;
  nome: string;
  curto: string;
  c: number;
  m: number;
}
/** Tudo o que sofre PE: as regiões que ela tem e o Amparo. */
export function partesDe(s: Ficha): NoCorpo[] {
  const amparo = s.inv.find((item) => item.amparo);
  const companhia = companhiaDe(s);
  return [
    ...REGIOES.filter(([k]) => !perdeu(s, k)).map(([k, nome, curto]) => ({
      k,
      nome,
      curto,
      c: s.estresse[k].c,
      m: s.estresse[k].m,
    })),
    ...(amparo
      ? [
          {
            k: 'amparo' as const,
            nome: `Amparo: ${amparo.n}`,
            curto: 'Amparo',
            c: amparo.dm - amparo.dc,
            m: amparo.dm,
          },
        ]
      : []),
    ...(companhia
      ? [
          {
            k: 'companhia' as const,
            nome: `Companhia: ${companhia.n || companhia.t}`,
            curto: companhia.n || 'Companhia',
            c: companhia.c,
            m: PE_DA_COMPANHIA,
          },
        ]
      : []),
  ];
}
/** A Companhia, que é só de Quem Comanda. */
export const companhiaDe = ({ papel, companhia }: Ficha) =>
  papel === 'quem_comanda' ? companhia : undefined;
/** A Companhia, enquanto está na Cena: no limite dela, vai embora e não ajuda. */
export const companhiaAoLado = (s: Ficha) => {
  const companhia = companhiaDe(s);
  return companhia && companhia.c < PE_DA_COMPANHIA ? companhia : undefined;
};
/** Os espaços que cada tipo de Companhia carrega. */
const ESPACOS_DA_COMPANHIA: Record<string, number> = { Devota: 2, Guardiã: 3, Hábil: 1 };

/** O bônus de um Conhecimento: o da conta e o que está valendo, com o que a pessoa pôs à mão. */
export function bonusDe(s: Ficha, k: string) {
  const nome = CONHECIMENTOS.find((cada) => cada.k === k)?.n ?? '';
  const companhia = companhiaAoLado(s);
  const daCompanhia = !!nome && companhia?.con === nome;
  const especializado = !!s.conh[k] || daCompanhia;
  const daEspecialidade = especializado ? (companhia?.t === 'Hábil' ? 3 : 2) : 0;
  const reforco = s.habil.filter(({ n }) => n === `Sabe-tudo: ${nome} +1`).length;
  const original = daEspecialidade + reforco;
  return { especializado, daCompanhia, original, valor: original + (s.conhMais?.[k] ?? 0) };
}
/** Põe o bônus que a pessoa quer. O da conta não se perde: igual a ele, nada fica guardado. */
export function comBonus(s: Ficha, k: string, valor: number): Ficha {
  const { [k]: _, ...outros } = s.conhMais ?? {};
  const mais = Math.max(-99, Math.min(99, valor)) - bonusDe(s, k).original;
  const conhMais = mais ? { ...outros, [k]: mais } : outros;
  const { conhMais: __, ...resto } = s;
  return Object.keys(conhMais).length ? { ...resto, conhMais } : resto;
}
export function contas(s: Ficha) {
  const papel = papelDe(s.papel);
  /** O que o tipo da Companhia soma. */
  const da = (tipo: string) => (companhiaAoLado(s)?.t === tipo ? 1 : 0);
  const coragem = metade(s.determinacao + s.mente) + da('Hábil');
  const inteira = metade(s.fuga + s.determinacao) + da('Devota');
  /** Lentidão: a Velocidade vale metade. */
  const velocidade = s.maz.lentidao ? Math.max(1, metade(inteira)) : inteira;
  const partes = partesDe(s);
  const daCarne = partes.filter(({ k }) => k !== 'amparo' && k !== 'companhia' && deCarne(s, k));
  const soma = (quais: NoCorpo[]) => quais.reduce((total, { m }) => total + m, 0);
  const distribuido = soma(daCarne);
  /** O que próteses, Amparo e Companhia aguentam, fora do limite da Persona. */
  const extra = soma(partes) - distribuido;
  const aprimorado = 4 * vezesQueTem(s, 'Aprimoramento de Estresse');
  const limite =
    papel.lim + Math.max(s.carne, s.determinacao) + aprimorado - (s.fardos.reducao ? 1 : 0);
  const defensivo = temHabilidade(s, 'Cálculo Defensivo') ? Math.max(0, 5 - partes.length) : 0;
  const doEquipamento = protecaoDosItens(s);
  const cheia = metade(s.carne + s.fuga) + s.protbonus + doEquipamento + defensivo + da('Guardiã');
  // O que só reforça um Conhecimento não dá especialidade nova.
  const sabeTudo = s.habil.filter(({ n }) => /^sabe-tudo(?!.*\+1$)/i.test(n)).length;
  return {
    papel,
    folego: metade(s.carne + s.determinacao),
    dor: metade(s.forca + s.fuga),
    /** Sem Reação zera a Proteção. */
    protecao: s.maz.semreacao ? 0 : cheia,
    doEquipamento,
    /** O valor da conta e o que está valendo. */
    coragemBase: coragem,
    coragem: s.corOv ?? coragem,
    velocidadeBase: velocidade,
    velocidade: s.velOv ?? velocidade,
    pontosTotais: PONTOS_DE_ATRIBUTO + 3 * vezesQueTem(s, 'Aumento de Atributo'),
    pontos: s.carne + s.forca + s.fuga + s.determinacao + s.mente,
    limite,
    aprimorado,
    distribuido,
    extra,
    total: limite + extra,
    pe: partes.reduce((total, { c }) => total + c, 0),
    especialidades: 3 + metade(s.mente) + s.espbonus + sabeTudo,
    espacos:
      5 +
      Math.max(s.carne, s.forca) +
      espacosDosItens(s) +
      (ESPACOS_DA_COMPANHIA[companhiaAoLado(s)?.t ?? ''] ?? 0),
    usados: s.inv.reduce((total, item) => total + ocupa(item), 0),
    prontidao: s.fuga,
  };
}
export type Contas = ReturnType<typeof contas>;

/** O torso no limite: a Persona cai. Sem o limite dividido, vale o corpo todo. */
export const torsoCheio = ({ estresse: { torso } }: Ficha) => torso.m > 0 && torso.c >= torso.m;

/** Perdeu um membro, ou uma região chegou ao limite: o X no retrato. */
export const caido = (s: Ficha) =>
  REGIOES.some(
    ([k]) => perdeu(s, k) || (s.estresse[k].m > 0 && s.estresse[k].c >= s.estresse[k].m),
  );

const comRegiao = (s: Ficha, k: Regiao, parte: Partial<Estresse>): Ficha => ({
  ...s,
  estresse: { ...s.estresse, [k]: { ...s.estresse[k], ...parte } },
});
/** Soma PE numa parte do corpo (ou tira, se for negativo), sem passar do limite dela. */
export const comPe = (s: Ficha, k: Parte, quanto: number): Ficha => {
  if (k === 'amparo') {
    return {
      ...s,
      inv: s.inv.map((item) =>
        item.amparo ? { ...item, dc: Math.max(0, Math.min(item.dm, item.dc - quanto)) } : item,
      ),
    };
  }
  if (k === 'companhia') {
    const { companhia } = s;
    if (!companhia) return s;
    const c = Math.max(0, Math.min(PE_DA_COMPANHIA, companhia.c + quanto));
    return { ...s, companhia: { ...companhia, c } };
  }
  const regiao = s.estresse[k];
  const c = Math.max(0, Math.min(regiao.m, regiao.c + quanto));
  return c === regiao.c ? s : comRegiao(s, k, { c });
};
export const comLimite = (s: Ficha, k: Regiao, quanto: number): Ficha => {
  const fixo = k !== 'torso' && !!s.pros[k];
  const m = fixo ? PE_DA_PROTESE : Math.max(0, Math.min(99, quanto));
  const regiao = s.estresse[k];
  return { ...s, estresse: { ...s.estresse, [k]: { ...regiao, m, c: Math.min(regiao.c, m) } } };
};
/** Divide o limite pelas regiões de carne; o que sobra vai para o torso. */
export function divideLimite(s: Ficha): Ficha {
  const tem = REGIOES.map(([k]) => k).filter((k) => deCarne(s, k));
  const { limite } = contas(s);
  const cada = Math.floor(limite / tem.length);
  return tem.reduce(
    (ficha, k) => comLimite(ficha, k, k === 'torso' ? limite - cada * (tem.length - 1) : cada),
    s,
  );
}

/** Põe no corpo o limite que falta, sem mexer no que a pessoa já dividiu. */
export function completaLimite(s: Ficha): Ficha {
  const { limite, distribuido } = contas(s);
  const vai = partilhaIgual(s, undefined, Math.max(0, limite - distribuido));
  return REGIOES.reduce(
    (ficha, [k]) => comLimite(ficha, k, ficha.estresse[k].m + (vai[k] ?? 0)),
    s,
  );
}

/** Quanto do limite cada região recebe. */
export type Partilha = Partial<Record<Regiao, number>>;
/** Um para cada região de carne, até acabar, a começar pelo torso. */
export function partilhaIgual(s: Ficha, sem: Regiao | undefined, quanto: number): Partilha {
  const tem = REGIOES.map(([k]) => k).filter((k) => k !== sem && deCarne(s, k));
  const cada = Math.floor(quanto / tem.length);
  const sobra = quanto % tem.length;
  return Object.fromEntries(tem.map((k, i) => [k, cada + (i < sobra ? 1 : 0)]));
}
const semInstalar = (s: Ficha, k: Membro): Ficha => ({
  ...s,
  pros: Object.fromEntries(Object.entries(s.pros).filter(([onde]) => onde !== k)),
  inv: s.inv.map((item) => {
    if (item.em !== k && item.na !== k) return item;
    const { em: _, na: __, ...solto } = item;
    return solto;
  }),
});

/**
 * Perde o membro. O limite dele e o PE que estava nele vão para o resto do corpo. A prótese que se
 * perde não leva nada: o limite era dela.
 */
export function perdeMembro(s: Ficha, k: Membro, partilha?: Partilha): Ficha {
  const { c, m } = s.estresse[k];
  const sem = comRegiao(semInstalar(s, k), k, { c: 0, m: 0, stage: 1 });
  if (s.pros[k]) return sem;
  const vai = partilha ?? partilhaIgual(s, k, m);
  let ficha = REGIOES.reduce(
    (atual, [onde]) => comLimite(atual, onde, atual.estresse[onde].m + (vai[onde] ?? 0)),
    sem,
  );
  // O PE cai, um a um, onde há mais folga.
  for (let resta = c; resta > 0; resta--) {
    const [onde] = REGIOES.map(([cada]) => cada)
      .filter((cada) => deCarne(ficha, cada))
      .sort((a, b) => folga(ficha, b) - folga(ficha, a));
    ficha = comPe(ficha, onde, 1);
  }
  return ficha;
}
const folga = ({ estresse }: Ficha, k: Regiao) => estresse[k].m - estresse[k].c;

/** Tira do limite, de onde há mais folga. */
export function tiraLimite(s: Ficha, quanto: number): Ficha {
  let ficha = s;
  for (let i = 0; i < quanto; i++) {
    const [de] = REGIOES.map(([k]) => k)
      .filter((k) => deCarne(ficha, k) && ficha.estresse[k].m > 0)
      .sort((a, b) => folga(ficha, b) - folga(ficha, a));
    if (!de) break;
    ficha = comLimite(ficha, de, ficha.estresse[de].m - 1);
  }
  return ficha;
}

/** O membro volta, com a parte dele do limite, tirada de onde há mais. */
export function devolveMembro(s: Ficha, k: Membro): Ficha {
  let ficha = comRegiao(semInstalar(s, k), k, { c: 0, m: 0, stage: 0 });
  const outras = REGIOES.map(([cada]) => cada).filter((cada) => cada !== k && deCarne(s, cada));
  const quota = Math.floor(contas(ficha).distribuido / (outras.length + 1));
  for (let i = 0; i < quota; i++) {
    const [de] = [...outras].sort((a, b) => folga(ficha, b) - folga(ficha, a));
    if (folga(ficha, de) < 1) break;
    ficha = comLimite(comLimite(ficha, de, ficha.estresse[de].m - 1), k, i + 1);
  }
  return ficha;
}

/** Põe no lugar do membro uma prótese da mochila: a de sempre, ou uma arma. */
export function comProtese(s: Ficha, k: Membro, item: Item): Ficha {
  const { c } = s.estresse[k];
  const base = s.pros[k] ? semInstalar(s, k) : perdeMembro(s, k);
  const naMochila = s.inv.indexOf(item);
  const posta: Item = { ...item, eq: false, em: k };
  return {
    ...comRegiao(base, k, {
      c: s.pros[k] ? Math.min(PE_DA_PROTESE, c) : 0,
      m: PE_DA_PROTESE,
      stage: 0,
    }),
    pros: { ...base.pros, [k]: item.n || 'Prótese' },
    inv:
      naMochila < 0
        ? [...base.inv, posta]
        : base.inv.map((cada, i) => (i === naMochila ? posta : cada)),
  };
}

/** O que está no lugar do membro, na mochila; -1 se nada. */
export const proteseEm = ({ inv }: Ficha, k: Membro) => inv.findIndex(({ em }) => em === k);
/** A arma embutida na prótese; -1 se não tem. */
export const armaNaProtese = ({ inv }: Ficha, k: Membro) => inv.findIndex(({ na }) => na === k);
/** Tira a arma da prótese: ela volta para a mochila. */
export const soltaArma = (s: Ficha, k: Membro): Ficha => ({
  ...s,
  inv: s.inv.map((item) => {
    if (item.na !== k) return item;
    const { na: _, ...solta } = item;
    return solta;
  }),
});
/**
 * Embute uma arma na prótese: o membro continua servindo, e a arma está sempre à mão. Uma por
 * prótese. Sem prótese no lugar, põe uma antes.
 */
export function embuteArma(s: Ficha, k: Membro, arma: Item, protese: Item): Ficha {
  const i = proteseEm(s, k);
  const com = i >= 0 && s.inv[i].pros ? soltaArma(s, k) : comProtese(s, k, protese);
  const presa: Item = { ...arma, eq: false, na: k };
  return {
    ...com,
    inv: com.inv.includes(arma)
      ? com.inv.map((item) => (item === arma ? presa : item))
      : [...com.inv, presa],
  };
}

/** Tira o item da mochila, e do corpo se estava nele. */
export function semItem(s: Ficha, i: number): Ficha {
  const em = s.inv.at(i)?.em;
  const ficha = em ? perdeMembro(s, em) : s;
  return { ...ficha, inv: ficha.inv.filter((_, j) => j !== i) };
}

/** Escolhe o equipamento que é o Amparo; sem número, nenhum. */
export const comAmparo = (s: Ficha, i?: number): Ficha => ({
  ...s,
  inv: s.inv.map((item, j) => {
    const { amparo: _, ...solto } = item;
    return j === i ? { ...solto, amparo: true } : solto;
  }),
});

export const itemNovo = (item: Partial<Item> = {}): Item => ({
  n: '',
  t: 1,
  eq: false,
  ef: '',
  img: '',
  dm: 0,
  dc: 0,
  pros: false,
  ...item,
});
export const doCatalogo = (item: Equipamento): Item => itemNovo(camposDoCatalogo(item));
/** A regra que o grupo do catálogo diz, entre parênteses. */
export const podeUsar = (grupo: string, { carne, forca }: Ficha) =>
  /Pesada/.test(grupo)
    ? carne >= 7 && forca >= 7
    : /Armas Médias/.test(grupo)
      ? forca >= 6
      : /Proteções Médias/.test(grupo)
        ? carne >= 6
        : true;
/** Quantas Falhas Extremas acabam com uma prótese. */
export const FALHAS_DA_PROTESE = 3;
export const proteseQuebrada = ({ fe = 0 }: Item) => fe >= FALHAS_DA_PROTESE;
/** As armas à mão: carregadas, ou no corpo, e inteiras. A da prótese quebrada não atira. */
export const armasDe = ({ inv }: Ficha) =>
  inv.filter((item) => {
    const membro = item.em ?? item.na;
    return (
      naMao(item) &&
      !quebrado(item) &&
      danoDoItem(item) &&
      !(membro && inv.some((cada) => cada.em === membro && proteseQuebrada(cada)))
    );
  });
/** Quanto custa atacar. */
export const PA_DO_ATAQUE = 2;
/** As armas à mão, com o lugar de cada uma na mochila. */
export const armasNaMao = (s: Ficha) => {
  const armas = armasDe(s);
  return s.inv.map((item, i) => ({ item, i })).filter(({ item }) => armas.includes(item));
};
/** Por que não dá para atacar com ela agora. */
export function travaDaArma(item: Item, regioes: number) {
  if (tirosDoItem(item)?.resta === 0) return `${item.n} precisa recarregar.`;
  const minimo = regioesMinimas(item);
  return regioes < minimo ? `${item.n} pede ${minimo} regiões arriscadas.` : '';
}
/** Voracidade: o primeiro dano da Cena de Combate dobra a Dor. */
export const temVoracidade = (s: Ficha) =>
  !!s.tensao && s.papel === 'quem_age' && !s.usos?.Voracidade;
/** Depois de rolar o dano. */
export const comDanoFeito = (s: Ficha, tensao = !!s.tensao): Ficha =>
  temVoracidade({ ...s, tensao }) ? { ...s, usos: { ...s.usos, Voracidade: 1 } } : s;
/** O que soma ao dano: a Dor e, de perto, o Peso Pesado. Sem item, de mãos vazias. */
export const somaDoDano = (s: Ficha, item?: Item) => {
  const perto = !item || alcanceDoItem(item).startsWith('1');
  return (
    contas(s).dor * (temVoracidade(s) ? 2 : 1) +
    (perto && temHabilidade(s, 'Peso Pesado') ? metade(s.carne) : 0)
  );
};

export { alcanceDoItem, danoDoItem, quebrado } from './itens';
