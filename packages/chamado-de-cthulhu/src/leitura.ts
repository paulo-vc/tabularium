import type { Cartao, Colapso, Ficha, Tema, Trauma, Valores } from './tipos';
import { CARACTERISTICAS } from './pericias';
import { TIPOS_DE_CARTAO } from './quadro-dados';
import { fichaNova, novoId } from './regras';
import { novoTrauma } from './mente';

/** Um pedaço do arquivo, ainda sem conferir. */
type Solto = Record<string, unknown>;

export const solto = (valor: unknown): Solto =>
  valor && typeof valor == 'object' && !Array.isArray(valor) ? (valor as Solto) : {};

export const soltos = (valor: unknown): Solto[] =>
  (Array.isArray(valor) ? (valor as unknown[]) : [])
    .filter((item) => !!item && typeof item == 'object')
    .map(solto);

const palavras = (valor: unknown): string[] =>
  (Array.isArray(valor) ? (valor as unknown[]) : []).filter((item) => typeof item == 'string');

/** Guarda o nome que veio no arquivo, para a mesma linha continuar a mesma. */
const idDe = (valor: unknown) => (typeof valor == 'string' && valor ? valor : novoId());

export const texto = (valor: unknown, limite = 600) =>
  typeof valor == 'string' ? valor.slice(0, limite) : '';

export const numero = (valor: unknown, limite: number) =>
  typeof valor == 'number' && Number.isFinite(valor) ? Math.max(0, Math.min(limite, valor)) : 0;

const leTraumas = (
  lista: unknown,
  antigas: unknown,
  nova: (nome: string, origem: string) => Trauma,
): Trauma[] => [
  ...soltos(lista)
    .filter((item) => texto(item.n))
    .map((item): Trauma => ({
      id: idDe(item.id),
      n: texto(item.n, 120),
      g: texto(item.g),
      e: texto(item.e),
      o: texto(item.o),
      st: item.st === 'r' || item.st === 'c' ? item.st : 'a',
      t: numero(item.t, 99),
      ...(item.on ? { on: 1 as const } : {}),
    })),
  ...(Array.isArray(lista) ? [] : palavras(antigas).map((item) => nova(item, ''))),
];

const leColapso = (valor: unknown): Colapso | null => {
  const lido = solto(valor);
  if (texto(lido.n)) {
    return {
      n: texto(lido.n, 80),
      x: texto(lido.x),
      q: numero(lido.q, 999),
      u: texto(lido.u, 30) || 'rodadas',
    };
  } else {
    return null;
  }
};

/** Uma imagem dentro do próprio arquivo; de outro lugar, não. */
export const imagem = (valor: unknown) =>
  typeof valor == 'string' && /^data:image\/(jpeg|png|webp);/.test(valor) ? valor : '';

const leVisual = (valor: unknown) => {
  const lido = solto(valor);
  const tema: Tema = {};
  if (/^[a-z]{1,8}$/.test(String(lido.sk))) {
    tema.sk = String(lido.sk);
  }
  if (/^[a-z]{1,8}$/.test(String(lido.mol))) {
    tema.mol = String(lido.mol);
  }
  if (typeof lido.cr == 'number' && Number.isFinite(lido.cr)) {
    tema.cr = numero(lido.cr, 18);
  }
  if (lido.den === 'c' || lido.den === 'f') {
    tema.den = lido.den;
  }
  if (lido.ba === 's' || lido.ba === 'f' || lido.ba === 'l') {
    tema.ba = lido.ba;
  }
  for (const cada of ['ord', 'esc', 'det'] as const) {
    if (Array.isArray(lido[cada])) {
      tema[cada] = palavras(lido[cada]).filter((item) => /^[a-z]{1,8}$/.test(item));
    }
  }
  if (imagem(lido.fi)) {
    tema.fi = imagem(lido.fi);
  }
  if (typeof lido.car == 'string') {
    tema.car = lido.car.slice(0, 28);
  }
  return tema;
};

export const leQuadro = (valor: unknown): Cartao[] => {
  const cartoes = soltos(valor).map((item) => ({
    id: idDe(item.id),
    t: TIPOS_DE_CARTAO.some((tipo) => tipo[0] === item.t) ? texto(item.t) : 'pista',
    n: texto(item.n, 120),
    x: texto(item.x, 4000),
    px: numero(item.px, 4000),
    py: numero(item.py, 4000),
    l: palavras(item.l),
    img: imagem(item.img) || undefined,
    ok: !!item.ok,
  }));
  const ids = new Set(cartoes.map((cartao) => cartao.id));
  return cartoes.map((cartao) => ({ ...cartao, l: cartao.l.filter((item) => ids.has(item)) }));
};

export const leTema = (valor: unknown): Tema => {
  const lido = solto(valor);
  const tema: Tema = {};
  const faixa = (chave: 'h' | 's' | 'op' | 'cl' | 'tam', menor: number, maior: number) => {
    const valor = lido[chave];
    if (typeof valor == 'number' && Number.isFinite(valor)) {
      tema[chave] = Math.max(menor, Math.min(maior, valor));
    }
  };
  faixa('h', 0, 360);
  faixa('s', 0, 90);
  faixa('op', 0, 90);
  faixa('cl', 3, 14);
  faixa('tam', 85, 130);
  if (/^#[0-9a-f]{6}$/i.test(String(lido.ac))) {
    tema.ac = String(lido.ac);
  }
  for (const cada of ['ft', 'fb', 'fun'] as const) {
    const valor = texto(lido[cada], 41);
    if (/^[\w -]{1,40}$/.test(valor)) {
      tema[cada] = valor;
    }
  }
  if (lido.ic === 'li') {
    tema.ic = 'li';
  }
  return { ...tema, ...leVisual(valor) };
};

export function leFicha(arquivo: unknown): Ficha {
  const lido = solto(arquivo);
  if (lido.sis !== 'coc') {
    throw new Error('Esse arquivo não é de Chamado de Cthulhu.');
  }
  const nova = fichaNova();
  const txt = (v: unknown, senao = '') => (typeof v == 'string' ? v : senao);
  const num = (v: unknown, senao: number, teto = 9999) =>
    typeof v == 'number' && Number.isFinite(v) ? Math.max(0, Math.min(teto, v)) : senao;
  const a = solto(lido.a);
  const dinheiro = solto(lido.din);
  const opcoes = solto(lido.op);
  const numOuNada = (v: unknown) => (typeof v == 'number' && Number.isFinite(v) ? v : null);
  return {
    ...nova,
    amb: txt(lido.amb, 'a20'),
    nome: txt(lido.nome),
    jog: txt(lido.jog),
    oc: txt(lido.oc),
    idade: num(lido.idade, 30, 120),
    sexo: txt(lido.sexo),
    res: txt(lido.res),
    nas: txt(lido.nas),
    img: imagem(lido.img),
    a: Object.fromEntries(
      CARACTERISTICAS.map(([chave]) => [chave, num(a[chave], 50, 999)]),
    ) as Valores,
    pv: num(lido.pv, 10),
    san: num(lido.san, 50, 99),
    pm: num(lido.pm, 10),
    sorte: num(lido.sorte, 50, 99),
    dia: num(lido.dia, num(lido.san, 50, 99), 99),
    fl: Object.fromEntries(
      Object.entries(solto(lido.fl)).map(([chave, valor]) => [chave, !!valor]),
    ),
    sk: Object.fromEntries(
      Object.entries(solto(lido.sk)).map(([chave, valor]) => {
        const pontos = solto(valor);
        return [
          chave,
          {
            o: num(pontos.o, 0),
            p: num(pontos.p, 0),
            x: num(pontos.x, 0),
            ...(pontos.m ? { m: 1 as const } : {}),
          },
        ];
      }),
    ),
    ext: palavras(lido.ext),
    esc: palavras(lido.esc),
    f: txt(lido.f) || '',
    armas: soltos(lido.armas).map((item) => ({
      id: idDe(item.id),
      n: txt(item.n, 'Arma'),
      sk: txt(item.sk, 'Lutar (Briga)'),
      d: txt(item.d, '1d3'),
      al: txt(item.al),
      at: txt(item.at, '1'),
      mu: num(item.mu, 0),
      mm: num(item.mm, 0),
      df: num(item.df, 0, 100),
      im: !!item.im,
      s: num(item.s, 1),
      eq: item.eq !== false,
    })),
    itens: soltos(lido.itens).map((item) => ({
      id: idDe(item.id),
      n: txt(item.n, 'Item'),
      q: num(item.q, 1),
      x: txt(item.x),
      s: num(item.s, 0),
      bo: num(item.bo, 0),
      pr: num(item.pr, 0),
      dg: num(item.dg, 0),
      fx: txt(item.fx),
      eq: !!item.eq,
    })),
    din: {
      cx: numOuNada(dinheiro.cx),
      pa: numOuNada(dinheiro.pa),
      gd: numOuNada(dinheiro.gd),
      x: txt(dinheiro.x),
    },
    h: Object.fromEntries(
      Object.entries(solto(lido.h)).map(([chave, valor]) => [chave, txt(valor)]),
    ),
    ch: txt(lido.ch),
    trm: leTraumas(lido.trm, lido.med, novoTrauma),
    col: leColapso(lido.col),
    notas: soltos(lido.notas).map((item) => ({
      id: idDe(item.id),
      t: txt(item.t),
      x: txt(item.x),
    })),
    fei: soltos(lido.fei).map((item) => ({
      id: idDe(item.id),
      n: txt(item.n),
      c: txt(item.c),
      x: txt(item.x),
    })),
    tal: palavras(lido.tal),
    adj: Object.fromEntries(
      Object.entries(solto(lido.adj)).filter((par): par is [string, number] =>
        Number.isFinite(par[1]),
      ),
    ),
    op: { pulp: !!opcoes.pulp, slots: !!opcoes.slots, gs: opcoes.gs !== false },
    tm: leTema(lido.tm),
    qd: leQuadro(lido.qd),
  };
}
