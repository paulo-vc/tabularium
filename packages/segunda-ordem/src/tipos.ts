/* O que a ficha guarda, e a leitura segura dos arquivos. */
import { simb, type Sim } from './simbolos';
import { VERDE, corL, corP } from './vestes';
import { APB } from './dados-casa';
import {
  DDC,
  DDS,
  PER,
  PERF,
  habK,
  vidaDe,
  type Nat,
  nmP,
  type Ak,
  type Dd,
  type Hb,
  type Ln3,
  type Uso,
} from './base';
import { acha as achaE, fixoE, oficial } from './dados-elem';
import { COND, enfr, type Cn } from './dados-cond';
import { sorteia } from './dados-mesa';
export type { Cn };
/** Ritual: elemento, círculo, custo, alcance, duração, dados e o que os dados fazem. */
export interface Rt {
  id: string;
  n: string;
  e: string;
  c: number;
  pd: number;
  al: string;
  du: string;
  x: string;
  dn: string;
  tp: '' | 'dano' | 'cura' | 'pd' | 'medo';
  /** veio da lista de exemplos */ ex?: boolean;
  /** para que serve */ tk?: Tk;
  /** perícia que o alvo usa para resistir */ re?: string;
  /** versão maior: o que muda e quanto faz */ mx?: string;
  mn?: string;
}
export type Tk = 'dano' | 'cura' | 'arma' | 'prot' | 'buff' | 'ctrl' | 'info' | 'mov' | 'truque';
export interface Bar {
  v: number;
  m: number;
}
export interface Hx {
  id: string;
  n: string;
  x: string;
  t?: string;
  uso?: Uso;
  bar?: Bar;
  /** habilidade única desta pessoa ou criatura */ un?: boolean;
  /** de onde ela veio */ og?: string;
  /** o que ganha quando é aprimorada */ ap?: string;
  vz?: boolean;
}
export interface Rl {
  id: string;
  n: string;
  g: number;
  x: string;
  us: boolean;
  u?: string;
  /** família: em Higan não gasta ponto */ fa?: boolean;
  /** conquistado na campanha: não gasta ponto */ cq?: boolean;
} /** p: preço de 1 a 6, quando veio da loja. ar: armadura que ele dá. */
export interface It {
  id: string;
  n: string;
  e: number;
  x: string;
  u?: string;
  p?: number;
  ar?: number;
  /** como ele é */ d?: string;
  /** elemento e o que ele cobra, nos objetos anômalos */ el?: string;
  cu?: string;
}
export interface Px {
  id: string;
  n: string;
  a: Ak;
  d: Dd;
  x?: string;
}
export interface Img {
  u: string;
  x: number;
  y: number;
  z: number;
  es: boolean;
  op: boolean;
  r: string;
  w: number;
  h: number;
  alt?: { u: string; w: number; h: number };
  /** outra imagem, só nas costas */ ver?: { u: string; w: number; h: number };
}
/** l 1 Ato I, 2 Ato II, 3 Vigília, 4 dossiê da criatura, 5 página do livro, 6 Higan, 7 Areia, 8 autópsia, 9 câmera, 10 bestiário, 11 ritual, 13 Fita, 14 Alcázar, 15 chefe */
export const SO_MON = [4, 5, 8, 9, 10, 11, 15, 16, 17, 18];
export interface Vis {
  l: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 13 | 14 | 15 | 16 | 17 | 18 | 19;
  claro: boolean;
  cor: string;
  rec: string;
  sem: boolean;
  dad: string;
  let: string;
  fun: string;
  mol: string;
  semM: boolean;
  /** Higan: tarja reta no lugar da pincelada */ reta?: boolean;
  pip: string;
  fn: string;
  bg: string;
  bgv: string;
  semE: boolean;
  pos: Record<string, Pos>;
  bri: number;
  tex: string;
  brd: string;
  tom: string;
  tam: number;
  fu2: string;
  /** imagem de fundo, desfoque, quanto escurece e letra dos textos */ fi: string;
  fb: number;
  fe: number;
  ft: string;
  /** cenário pronto: vazio decide sozinho, traço é nenhum */ cen: string;
  /** habilidades por página: 0 a ficha decide, 99 tudo na frente */ hp: number;
}
/** Deslocamento de uma parte da folha: lado, altura, tamanho em % e espaço entre linhas em %. */
export interface Pos {
  x: number;
  y: number;
  z: number;
  e: number;
}
export const POS0: Pos = { x: 0, y: 0, z: 100, e: 100 };
/** Conjunto de perícias: 0 o do modelo, 1 moderno, 3 medieval, 4 todas. */
export type Era = 0 | 1 | 3 | 4;
export type Modo = 'livre' | 'playtest' | 'vigilia' | 'krampus' | 'higan';
export type Rot = Record<Ak | 'pv' | 'pd', string>;
export interface Base {
  v: 1;
  modo: Modo;
  nome: string;
  nv: number;
  at: Record<Ak, Dd>;
  tmp: Record<Ak, number>;
  per: Record<string, Dd>;
  apt: string;
  px: Px[];
  oc: string[];
  rot: Rot;
  pv: number;
  pvM: number;
  pd: number;
  pdM: number;
  imp: number;
  impM: number;
  hab: Hx[];
  img: Img;
  vis: Vis;
  resumo: string;
  idade: string;
  hist: string;
  secT: string;
  secX: string;
  secL: string[];
  rel: Rl[];
  it: It[];
  cap: number;
  pc: number;
  pa: number;
  pav: boolean;
  zp: number;
  zd: number;
  les: string[];
  tra: string[];
  nat: Nat;
  /** PV e PD por nível, na natureza livre */ nlv: [number, number];
  era: Era;
  ren: Record<string, string>;
  atp: Record<string, Ak>;
  riq: number;
  nota: string;
  reg: string[];
  fav: boolean;
  /** não aparece nas listas até a pessoa pedir */ ocu: boolean;
  /** de qual ficha pronta ela veio */ ori: string;
  /** nome da campanha dela */ camp: string;
  /** nome do conjunto de perícias */ cj: string;
  /** condições */ con: Cn[];
  /** rituais */ rit: Rt[];
  /** níveis já resolvidos */ pg: number[];
  /** símbolos colados na folha */ sim?: Sim[];
}
export interface S extends Base {
  t: 'a';
  jog: string;
  perf: string;
  ocup: string;
  voc: string;
  /** igual ao livro do Krampus: uma habilidade por vocação, e ocupação com números */ liv?: boolean;
}
/** f: em qual fase da rodada: g geral, d à distância, c corpo a corpo, r reação. */
export interface Ac {
  id: string;
  n: string;
  t: string;
  x: string;
  f?: string;
}
/** Fase do chefe: PV próprio e o dado que ele soma nos testes. */
export interface Fas {
  pv: number;
  d: Dd | 0;
}
export interface Tx2 {
  id: string;
  n: string;
  x: string;
}
export interface C extends Base {
  t: 'c';
  /** Como chamar o que derrota ela. Vazio, a ficha escolhe pelo elemento */ enn: string;
  /** Escala de Perigo, de 1 a 6. Zero não mostra */ gr: number;
  cat: string;
  ele: string;
  /** segundo elemento */ el2: string;
  desc: string;
  rd: number;
  est: string[];
  ac: Ac[];
  en: string;
  fas: Fas[];
  fn: number;
  tat: Tx2[];
  eqp: Tx2[];
  rdx: string;
}
export type F = S | C;
export const nomeEl = (c: Pick<C, 'ele' | 'el2'>) =>
  c.el2 && c.el2 !== c.ele ? `${c.ele} e ${c.el2}` : c.ele;
/** No Mysterium é Exorcismo, e em Ordem é Enigma de Medo. Dá para escrever outro. */
export const nomeEn = (c: Pick<C, 'enn' | 'ele'>) =>
  c.enn || (fixoE(c.ele) && !oficial(c.ele) ? 'Exorcismo' : 'Enigma de Medo');
export const uid = () => Math.random().toString(36).slice(2, 10),
  D = sorteia;
export const IMG0: Img = {
    u: '',
    x: 0,
    y: 0,
    z: 100,
    es: false,
    op: false,
    r: 'heitor',
    w: 0,
    h: 0,
  },
  VIS0: Vis = {
    l: 1,
    claro: false,
    cor: '',
    rec: '',
    sem: false,
    dad: '',
    let: '',
    fun: '',
    mol: '',
    semM: false,
    pip: '',
    fn: '',
    bg: '',
    bgv: '',
    semE: false,
    pos: {},
    bri: 100,
    tex: '',
    brd: '',
    tom: '',
    tam: 100,
    fu2: '',
    fi: '',
    fb: 5,
    fe: 45,
    ft: '',
    cen: '',
    hp: 0,
  },
  ROT0: Rot = { f: '', m: '', e: '', pv: '', pd: '' };
export const corE = (e: string) => achaE(e)?.c ?? '#b3201c';
/** Cor de verdade: a escolhida ou a do modelo da folha. */
export const corF = (f: F) =>
  f.vis.cor || corL(f.vis.l, f.modo) || (f.t === 'c' ? corE(f.ele) : corP(f.perf));
/** Cor para os botões da tela: na Vigília o osso vira verde de musgo. */
export const corU = (f: F) => (!f.vis.cor && f.vis.l === 3 ? VERDE : corF(f));
export { corP };
const per0 = () => Object.fromEntries(PER.map((p) => [p[0], 4])) as Record<string, Dd>;
const base0 = (modo: Modo = 'playtest'): Base => ({
  v: 1,
  modo,
  nome: '',
  nv: 1,
  at: { f: 6, m: 6, e: 6 },
  tmp: { f: 0, m: 0, e: 0 },
  per: per0(),
  apt: '',
  px: [],
  oc: [],
  rot: ROT0,
  pv: 10,
  pvM: 10,
  pd: 12,
  pdM: 12,
  imp: 0,
  impM: 3,
  hab: [],
  img: IMG0,
  vis: VIS0,
  resumo: '',
  idade: '',
  hist: '',
  secT: '',
  secX: '',
  secL: ['', '', '', ''],
  rel: [],
  it: [],
  cap: 10,
  pc: 0,
  pa: 0,
  pav: false,
  zp: 0,
  zd: 0,
  les: [],
  tra: [],
  nat: 'q',
  nlv: [3, 3],
  era: 0,
  ren: {},
  atp: {},
  riq: 2,
  nota: '',
  reg: [],
  fav: false,
  ocu: false,
  ori: '',
  camp: '',
  cj: '',
  con: [],
  rit: [],
  pg: [],
});
export function poeH(h: Pick<Hb, 'n' | 'x' | 't' | 'uso' | 'bar' | 'ap' | 'vz'>): Hx {
  return {
    id: uid(),
    n: h.n,
    x: h.x,
    ...(h.ap ? { ap: h.ap } : {}),
    ...(h.vz ? { vz: true } : {}),
    ...(h.t ? { t: h.t } : {}),
    ...(h.uso ? { uso: h.uso } : {}),
    ...(h.bar ? { bar: { v: 0, m: h.bar } } : {}),
  };
}
/** O que vai na etiqueta: quanto gasta e de que tipo é. Quem não gasta nada e não pede ação é passiva. */
export const custoH = (h: Pick<Hx, 'x' | 'uso'>) => {
  if (h.uso?.pd) return `${h.uso.pd} PD`;
  const m =
    h.x.match(/gast\w*[^.\d]{0,28}(\d+)\*? ?(?:PD|\{p\})/i) ??
    h.x.match(/custa\w*[^.\d]{0,12}(\d+)\*? ?PD/i);
  return m ? `${m[1]} PD` : '';
};
export const etiq = (h: Hx): string =>
  h.un ? ['Única', etiq0(h)].filter(Boolean).join(', ') : etiq0(h);
const etiq0 = (h: Hx): string => {
  if (h.t === '-') return '';
  const c = custoH(h),
    t = h.t ?? '';
  if (/\bPD\b/.test(t)) return t;
  if (t) return c && t !== 'Passiva' ? `${t}, ${c}` : c && t === 'Passiva' ? c : t;
  if (c) return c;
  return ehImp(h) ||
    h.bar ||
    /^(rit_|est$|en$)/.test(h.id) ||
    /\bgast[ae]|\{i\}|uma ação|sua ação|uma vez por|para cada/i.test(h.x) ||
    !h.x.trim()
    ? ''
    : 'Passiva';
};
/** Aprimorar põe o texto extra no fim. Tirar devolve como era. */
const APX = (h: Hx) => `\n*Aprimorada.* ${h.ap}`;
export const ehAp = (h: Hx) => !!h.ap && h.x.endsWith(APX(h)),
  aprim = (h: Hx, on: boolean): Hx =>
    !h.ap || on === ehAp(h) ? h : { ...h, x: on ? h.x + APX(h) : h.x.slice(0, -APX(h).length) };
/** A habilidade que vem com o perfil, em cada modelo. */
/** O grau aprimorado da habilidade de perfil. */
export const apBase = (h: { n: string; x: string }) =>
    APB[h.n] && !/cinco|sete/.test(h.x) ? APB[h.n] : '',
  comAp = (h: Hb): Hb => (apBase(h) ? { ...h, ap: apBase(h) } : h);
export const habP = (p: string, m: Modo, nv: number): Hb | null => {
  const i = PERF.findIndex((q) => q[0] === p);
  if (i < 0) return null;
  return comAp(
    habK(
      (m === 'krampus'
        ? ['impk', 'anak', 'prok']
        : m === 'vigilia'
          ? ['imp3', 'ana3', 'pro3']
          : m === 'higan'
            ? ['imph', 'avah', 'proh']
            : nv >= 6
              ? ['imp2', 'ana', 'pro2']
              : ['imp1', 'ava', 'pro1'])[i],
    ),
  );
};
export const vazia = (p = 'Executor', modo: Modo = 'playtest', nv = 1): S => {
  const h = habP(p, modo, nv),
    [pv, pd] = vidaDe('q', nv, 6, 6);
  return {
    ...base0(modo),
    t: 'a',
    jog: '',
    perf: p,
    ocup: '',
    voc: '',
    nv,
    pv,
    pvM: pv,
    pd,
    pdM: pd,
    cap: 6,
    impM: modo === 'vigilia' || (nv >= 6 && modo !== 'krampus') ? 5 : 3,
    hab: h ? [poeH(h)] : [],
    vis: { ...VIS0, l: modo === 'vigilia' ? 3 : modo === 'krampus' ? 2 : modo === 'higan' ? 6 : 1 },
    ...(modo === 'higan'
      ? {
          nv: 2,
          pv: 12,
          pvM: 12,
          pd: 12,
          pdM: 12,
          ren: { pesq: 'Inspecionar', tec: 'Tecnologia e Ofício' },
        }
      : {}),
  };
};
export const vaziaC = (modo: Modo = 'playtest'): C => ({
  ...base0(modo),
  t: 'c',
  enn: '',
  el2: '',
  gr: 0,
  cat: 'Criatura',
  ele: 'Sangue',
  desc: '',
  nv: 0,
  at: { f: 8, m: 6, e: 6 },
  per: pdr({ luta: 8, perc: 6, vig: 8 }),
  pv: 30,
  pvM: 30,
  pd: 0,
  pdM: 0,
  rd: 0,
  est: ['', '', ''],
  ac: [],
  en: '',
  fas: [],
  fn: 0,
  tat: [],
  eqp: [],
  rdx: '',
  img: { ...IMG0, r: 'monstro' },
  vis: { ...VIS0, l: 5 },
});
/* ---------- leitura ---------- */
const ob = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>,
  tx = (v: unknown, m = 200) => (typeof v === 'string' ? v.slice(0, m) : ''),
  ar = (v: unknown, n = 60) => (Array.isArray(v) ? v.slice(0, n) : []) as unknown[],
  N = (v: unknown, a: number, b: number, d: number) => {
    const n = Number(v);
    return v != null && v !== '' && Number.isFinite(n)
      ? Math.max(a, Math.min(b, Math.round(n)))
      : d;
  },
  dd = (v: unknown, d: Dd = 4) => (DDC.includes(Number(v) as Dd) ? (Number(v) as Dd) : d),
  hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : ''),
  id = (o: Record<string, unknown>) => tx(o.id, 20) || uid(),
  ak = (v: unknown): Ak => (v === 'f' || v === 'e' ? v : 'm');
const im64 = (v: unknown) => (typeof v === 'string' && /^data:image\//.test(v) ? v : '');
const lerAt = (o: unknown, d: Dd = 6) => {
    const l = ob(o);
    return { f: dd(l.f, d), m: dd(l.m, d), e: dd(l.e, d) };
  },
  lerImg = (o: unknown): Img => {
    const l = ob(o);
    return {
      u: typeof l.u === 'string' && /^data:image\//.test(l.u) ? l.u : '',
      x: N(l.x, -900, 900, 0),
      y: N(l.y, -1200, 1200, 0),
      z: N(l.z, 20, 400, 100),
      es: !!l.es,
      op: !!l.op,
      r: tx(l.r, 12) || 'heitor',
      w: N(l.w, 0, 9999, 0),
      h: N(l.h, 0, 9999, 0),
      ...((z) =>
        im64(z.u) ? { alt: { u: im64(z.u), w: N(z.w, 0, 9999, 0), h: N(z.h, 0, 9999, 0) } } : {})(
        ob(l.alt),
      ),
      ...((z) =>
        im64(z.u) ? { ver: { u: im64(z.u), w: N(z.w, 0, 9999, 0), h: N(z.h, 0, 9999, 0) } } : {})(
        ob(l.ver),
      ),
    };
  },
  lerVis = (o: unknown, c: boolean): Vis => {
    const l = ob(o);
    return {
      l: ((z) => (z === 12 || (!c && SO_MON.includes(z)) ? 1 : z))(N(l.l, 1, 19, 1)) as Vis['l'],
      claro: !!l.claro,
      cor: hex(l.cor),
      rec: hex(l.rec),
      sem: !!l.sem,
      dad: hex(l.dad),
      let: hex(l.let),
      fun: hex(l.fun),
      mol: hex(l.mol),
      semM: !!l.semM,
      ...(l.reta ? { reta: true } : {}),
      pip: tx(l.pip, 6),
      fn: tx(l.fn, 6),
      bg: im64(l.bg),
      bgv: im64(l.bgv),
      semE: !!l.semE,
      pos: Object.fromEntries(
        Object.entries(ob(l.pos))
          .slice(0, 24)
          .map(([k, v]) => {
            const q = ob(v);
            return [
              k.slice(0, 8),
              {
                x: N(q.x, -2000, 2000, 0),
                y: N(q.y, -2000, 2000, 0),
                z: N(q.z, 30, 250, 100),
                e: N(q.e, 50, 200, 100),
              },
            ];
          }),
      ),
      bri: N(l.bri, 0, 250, 100),
      cen: tx(l.cen, 12),
      tex: tx(l.tex, 8),
      brd: tx(l.brd, 8),
      tom: tx(l.tom, 8),
      tam: N(l.tam, 60, 160, 100),
      fu2: hex(l.fu2),
      fi: im64(l.fi),
      fb: N(l.fb, 0, 20, 5),
      fe: N(l.fe, 0, 95, 45),
      ft: tx(l.ft, 6),
      hp: N(l.hp, 0, 99, 0),
    };
  };
const lerH = (q: unknown): Hx => {
    const l = ob(q),
      u = ob(l.uso),
      b = ob(l.bar),
      h: Hx = { id: id(l), n: tx(l.n, 60), x: tx(l.x, 1600) };
    if (l.t) h.t = tx(l.t, 24);
    if (l.un) h.un = true;
    if (l.og) h.og = tx(l.og, 160);
    if (l.ap) h.ap = tx(l.ap, 800);
    if (l.vz) h.vz = true;
    if (l.uso) {
      const s: Uso = {};
      if (u.pd) s.pd = N(u.pd, 0, 40, 0);
      if (u.d) s.d = dd(u.d);
      if (['f', 'm', 'e'].includes(u.at as string)) s.at = u.at as Ak;
      if (Array.isArray(u.ps)) s.ps = ar(u.ps, 24).map((z) => tx(z, 30));
      if (u.re) s.re = true;
      if (u.mud) s.mud = true;
      if (Object.keys(s).length) h.uso = s;
    }
    if (l.bar) {
      const m = N(b.m, 1, 12, 3);
      h.bar = { m, v: N(b.v, 0, m, 0) };
    }
    return h;
  },
  tl = (v: unknown, n: number, m = 300) => ar(v, n).map((q) => tx(q, m));
const lerR = (q: unknown): Rt => {
  const l = ob(q);
  return {
    id: id(l),
    n: tx(l.n, 60),
    e: tx(l.e, 30) || 'Conhecimento',
    c: N(l.c, 1, 4, 1),
    pd: N(l.pd, 0, 60, 2),
    al: tx(l.al, 60),
    du: tx(l.du, 60),
    x: tx(l.x, 1200),
    dn: tx(l.dn, 20),
    tp: (['dano', 'cura', 'pd', 'medo'].includes(l.tp as string) ? l.tp : '') as Rt['tp'],
    ...(l.ex ? { ex: true } : {}),
    ...(['dano', 'cura', 'arma', 'prot', 'buff', 'ctrl', 'info', 'mov', 'truque'].includes(
      l.tk as string,
    )
      ? { tk: l.tk as Tk }
      : {}),
    ...(l.re ? { re: tx(l.re, 40) } : {}),
    ...(l.mx ? { mx: tx(l.mx, 600) } : {}),
    ...(l.mn ? { mn: tx(l.mn, 20) } : {}),
  };
};
function lerB(o: Record<string, unknown>, z: Base, c: boolean): Base {
  const pvM = N(o.pvM, 1, 999, z.pvM),
    pdM = N(o.pdM, 0, 999, c ? 0 : z.pdM),
    p = ob(o.per),
    t = ob(o.tmp),
    impM = N(o.impM, 0, 10, z.impM),
    L = tl(o.secL, 8),
    R = ob(o.rot);
  return {
    v: 1,
    modo:
      o.modo === 'livre' || o.modo === 'vigilia' || o.modo === 'krampus' || o.modo === 'higan'
        ? o.modo
        : 'playtest',
    nome: tx(o.nome, 60),
    camp: tx(o.camp, 60),
    nv: N(o.nv, 0, 99, z.nv),
    at: lerAt(o.at),
    tmp: { f: N(t.f, -4, 4, 0), m: N(t.m, -4, 4, 0), e: N(t.e, -4, 4, 0) },
    per: Object.fromEntries(PER.map((q) => [q[0], dd(p[q[0]])])),
    apt: tx(o.apt, 40),
    px: ar(o.px, 20).map((q) => {
      const l = ob(q);
      return {
        id: id(l),
        n: tx(l.n, 40),
        a: ak(l.a),
        d: dd(l.d),
        ...(typeof l.x === 'string' ? { x: tx(l.x, 240) } : {}),
      };
    }),
    oc: tl(o.oc, 40, 30),
    rot: { f: tx(R.f, 14), m: tx(R.m, 14), e: tx(R.e, 14), pv: tx(R.pv, 4), pd: tx(R.pd, 4) },
    pvM,
    pv: N(o.pv, 0, pvM, pvM),
    pdM,
    pd: N(o.pd, 0, pdM, pdM),
    impM,
    imp: N(o.imp, 0, impM, 0),
    hab: ar(o.hab, 24).map(lerH),
    img: lerImg(o.img),
    vis: lerVis(o.vis, c),
    resumo: tx(o.resumo, 400),
    idade: tx(o.idade, 20),
    hist: tx(o.hist, 6000),
    secT: tx(o.secT, 60),
    secX: tx(o.secX, 800),
    secL: L.length ? L : z.secL,
    rel: ar(o.rel, 12).map((q) => {
      const l = ob(q);
      return {
        id: id(l),
        n: tx(l.n, 40),
        g: N(l.g, -3, 3, 0),
        x: tx(l.x, 240),
        us: !!l.us,
        ...(l.fa ? { fa: true } : {}),
        ...(l.cq ? { cq: true } : {}),
        ...(im64(l.u) ? { u: im64(l.u) } : {}),
      };
    }),
    it: ar(o.it, 40).map((q) => {
      const l = ob(q);
      return {
        id: id(l),
        n: tx(l.n, 80),
        e: N(l.e, 0, 99, 1),
        x: tx(l.x, 240),
        ...(im64(l.u) ? { u: im64(l.u) } : {}),
        ...(N(l.p, 0, 6, 0) ? { p: N(l.p, 0, 6, 0) } : {}),
        ...(N(l.ar, 0, 9, 0) ? { ar: N(l.ar, 0, 9, 0) } : {}),
        ...(l.d ? { d: tx(l.d, 900) } : {}),
        ...(l.el ? { el: tx(l.el, 30) } : {}),
        ...(l.cu ? { cu: tx(l.cu, 240) } : {}),
      };
    }),
    cap: N(o.cap, 0, 99, 10),
    pc: N(o.pc, 0, 99999, 0),
    pa: N(o.pa, 0, 99, 0),
    pav: !!o.pav,
    zp: N(o.zp, 0, 9, 0),
    zd: N(o.zd, 0, 9, 0),
    les: tl(o.les, 12),
    tra: tl(o.tra, 12),
    nat: o.nat === 'f' || o.nat === 'e' || o.nat === 'l' ? o.nat : 'q',
    nlv: ((q) => [N(q[0], 0, 20, 3), N(q[1], 0, 20, 3)])(ar(o.nlv, 2)) as [number, number],
    era: ([1, 3, 4].includes(Number(o.era)) ? Number(o.era) : 0) as Era,
    ren: Object.fromEntries(
      Object.entries(ob(o.ren))
        .filter(([k, v]) => PER.some((q) => q[0] === k) && v)
        .map(([k, v]) => [k, tx(v, 40)]),
    ),
    atp: Object.fromEntries(
      Object.entries(ob(o.atp))
        .filter(([k]) => PER.some((q) => q[0] === k))
        .map(([k, v]) => [k, ak(v)]),
    ),
    riq: N(o.riq, 1, 7, 2),
    nota: tx(o.nota, 8000),
    reg: tl(o.reg, 60),
    fav: !!o.fav,
    ocu: !!o.ocu,
    ori: tx(o.ori, 70),
    cj: tx(o.cj, 40),
    con: ar(o.con, 24)
      .map((q): Cn => {
        const z = ob(q);
        return {
          k: tx(z.k, 20),
          r: N(z.r, 0, 99, 0),
          ...(['f', 'm', 'e'].includes(z.a as string) ? { a: z.a as Ak } : {}),
        };
      })
      .filter((q) => COND.some((z) => z.k === q.k)),
    rit: ar(o.rit, 30).map(lerR),
    pg: ar(o.pg, 20).map((q) => N(q, 1, 99, 1)),
    ...(ar(o.sim, 20).length
      ? {
          sim: ar(o.sim, 20)
            .map((q): Sim => {
              const z = ob(q);
              return {
                id: id(z),
                k: tx(z.k, 20),
                c: /^#[0-9a-f]{6}$/i.test(String(z.c)) ? (z.c as string) : '#d8a24a',
                x: N(z.x, -400, 3000, 200),
                y: N(z.y, -400, 3000, 200),
                z: N(z.z, 20, 900, 120),
                r: N(z.r, -180, 180, 0),
                v: !!z.v,
                f: ([1, 2].includes(Number(z.f)) ? Number(z.f) : 0) as 0,
              };
            })
            .filter((q) => simb(q.k)),
        }
      : {}),
  };
}
export function lerS(x: unknown): S {
  const o = ob(x);
  return {
    ...lerB(o, base0(), false),
    t: 'a',
    ...(o.liv ? { liv: true } : {}),
    jog: tx(o.jog, 60),
    perf: tx(o.perf, 30) || 'Executor',
    ocup: tx(o.ocup, 40),
    voc: o.voc === 'Curandeira' ? 'Apotecária' : tx(o.voc, 40),
  };
}
const L9 = (v: unknown): Tx2[] =>
  ar(v, 20).map((q) => {
    const l = ob(q);
    return { id: id(l), n: tx(l.n, 60), x: tx(l.x, 900) };
  });
export function lerC(x: unknown): C {
  const o = ob(x),
    F9: Fas[] = ar(o.fas, 6).map((q) => {
      const l = ob(q);
      return { pv: N(l.pv, 1, 999, 30), d: l.d ? dd(l.d, 4) : 0 };
    });
  return {
    ...lerB(o, { ...base0(), nv: 0, pvM: 30 }, true),
    t: 'c',
    enn: tx(o.enn, 40),
    gr: N(o.gr, 0, 6, 0),
    cat: tx(o.cat, 40),
    ele: tx(o.ele, 30) || 'Sangue',
    el2: tx(o.el2, 30),
    desc: tx(o.desc, 1600),
    rd: N(o.rd, 0, 50, 0),
    est: tl(o.est, 6),
    ac: ar(o.ac, 14).map((q) => {
      const l = ob(q),
        k = tx(l.t, 30);
      return {
        id: id(l),
        n: tx(l.n, 60),
        t: PER.some((p) => p[0] === k) || k.startsWith('x_') ? k : '',
        x: tx(l.x, 1800),
        ...(['g', 'd', 'c', 'r'].includes(l.f as string) ? { f: l.f as string } : {}),
      };
    }),
    en: tx(o.en, 900),
    fas: F9,
    fn: F9.length ? N(o.fn, 0, F9.length - 1, 0) : 0,
    tat: L9(o.tat),
    eqp: L9(o.eqp),
    rdx: tx(o.rdx, 300),
  };
}
/** Aceita agente, criatura e nada mais. */
export const lerF = (x: unknown): F | null => {
  const o = ob(x);
  return o.t === 'c' && typeof o.nome === 'string'
    ? lerC(o)
    : (o.t === 'a' || o.perf) && typeof o.nome === 'string'
      ? lerS(o)
      : null;
};
/* ---------- contas ---------- */
export const passo = (d: Dd, n: number): Dd =>
  d === 20 ? 20 : DDS[Math.max(0, Math.min(4, DDS.indexOf(d) + n))];
export const atT = (f: F, k: Ak): Dd => passo(f.at[k], f.tmp[k] + enfr(f, k));
/** Qual jeito de chamar as perícias. */
export const lnF = (f: F): Ln3 =>
  f.era === 3
    ? 3
    : f.era
      ? f.vis.l === 2
        ? 2
        : 1
      : f.modo === 'vigilia' || f.vis.l === 3 || f.vis.l === 5
        ? 3
        : f.vis.l === 2
          ? 2
          : 1;
export interface Lp {
  k: string;
  n: string;
  a: Ak;
  d: Dd;
}
const FORA: Record<Modo, string[]> = {
  playtest: ['anim', 'ofic', 'brux'],
  livre: ['anim', 'ofic', 'brux'],
  krampus: ['anim', 'ofic', 'brux'],
  higan: ['maq', 'ofic', 'brux'],
  vigilia: ['maq', 'tec', 'brux'],
};
/** A ficha é medieval? Muda perícias, itens e a loja. */
export const medi = (f: F) => f.era === 3 || (!f.era && f.modo === 'vigilia');
const fora = (f: F) =>
  f.era === 4 ? [] : f.era === 3 ? FORA.vigilia : f.era === 1 ? FORA.playtest : FORA[f.modo];
export const usaP = (f: F, k: string) =>
  !f.oc.includes(k) && (!fora(f).includes(k) || f.per[k] > 4);
export const nP = (f: F, k: string) =>
  (f.ren[k] || nmP(k, lnF(f))) + (k === 'apt' && f.apt ? ` (${f.apt})` : '');
/** As perícias que aparecem na ficha, com as inventadas junto. */
const doisP = (n: string, f: F) =>
  lnF(f) === 1 && f.nv > 5 ? n.replace(/^(Aptidão|Ofício) \((.+)\)$/, '$1: $2') : n;
export const perDe = (f: F): Lp[] =>
  [
    ...PER.filter((p) => usaP(f, p[0])).map((p) => ({
      k: p[0],
      n: doisP(nP(f, p[0]), f),
      a: f.atp[p[0]] ?? p[3],
      d: f.per[p[0]] ?? 4,
    })),
    ...f.px.map((q) => ({ k: 'x_' + q.id, n: doisP(q.n || 'Perícia', f), a: q.a, d: q.d })),
  ].sort((a, b) => a.n.localeCompare(b.n, 'pt'));
/** Uma perícia só, inclusive as que a ficha não mostra. */
export const perK = (f: F, k: string): Lp => {
  const q = f.px.find((z) => 'x_' + z.id === k);
  if (q) return { k, n: q.n, a: q.a, d: q.d };
  const p = PER.find((z) => z[0] === k) ?? PER[13];
  return { k: p[0], n: nP(f, p[0]), a: f.atp[p[0]] ?? p[3], d: f.per[p[0]] ?? 4 };
};
export const nAt = (f: F, k: Ak) => f.rot[k] || { f: 'Físico', m: 'Mente', e: 'Emoção' }[k],
  nBar = (f: F, k: 'pv' | 'pd') => f.rot[k] || k.toUpperCase();
export const carga = (s: F) => s.it.reduce((t, i) => t + (i.n ? i.e : 0), 0),
  ehImp = (h: { n: string }) => /^ímpeto$/i.test(h.n.trim());
/** A barra só esvazia no descanso, quando o texto diz isso. */
export const ateDesc = (h: Hx) => /some[m]? (só )?no descanso/i.test(h.x);
export const fimCena = <T extends F>(s: T): T => ({
  ...s,
  imp: s.hab.some((h) => /fervilhante/i.test(h.n)) ? Math.min(1, s.impM) : 0,
  tmp: { f: 0, m: 0, e: 0 },
  pav: false,
  con: [],
  zp: 0,
  zd: 0,
  /* quem caiu e sobreviveu acorda com 1 PV */ pv:
    s.t === 'a' && s.pv === 0 && !s.les.some((q) => /^Morte(:| súbita)/.test(q)) ? 1 : s.pv,
  hab: s.hab.map((h) => (h.bar && !ateDesc(h) ? { ...h, bar: { ...h.bar, v: 0 } } : h)),
});
/** O descanso esvazia até o que passa de uma cena para outra. */
export const descansa = <T extends F>(s: T): T => {
  const z = fimCena(s);
  return { ...z, hab: z.hab.map((h) => (h.bar ? { ...h, bar: { ...h.bar, v: 0 } } : h)) };
};
export function pdr(p: Record<string, number>) {
  const r = per0();
  for (const k in p) r[k] = p[k] as Dd;
  return r;
}
/** Quanto a pessoa já subiu, em passos a partir do d4 ou do d6. */
export const passosP = (f: F) => perDe(f).reduce((t, p) => t + DDC.indexOf(p.d), 0),
  passosA = (f: F) => (['f', 'm', 'e'] as const).reduce((t, k) => t + DDC.indexOf(f.at[k]) - 1, 0);
/** Troca a fase do chefe: PV cheio da fase nova. */
export const naFase = (c: C, i: number): C =>
  c.fas[i] ? { ...c, fn: i, pv: c.fas[i].pv, pvM: c.fas[i].pv } : c;
/** A criatura vestida de ficha de jogador, com ações e estratégia entre as habilidades. */
export const comoS = (c: C): S => {
  const uma = c.est.filter(Boolean).length < 2,
    es = c.est
      .map((z, i) => (z ? (uma ? z : `*Rodada ${i + 1}.* ${z}${/[.!?]$/.test(z) ? '' : '.'}`) : ''))
      .filter(Boolean);
  return {
    ...c,
    t: 'a',
    jog: '',
    perf: c.cat || 'Criatura',
    ocup: c.ele,
    voc: '',
    vis: {
      ...c.vis,
      l: c.vis.l === 4 ? 1 : c.vis.l === 5 ? (c.modo === 'vigilia' ? 3 : 1) : c.vis.l,
      cor: corF(c),
    },
    hist: [c.desc, c.hist].filter(Boolean).join('\n'),
    pa: c.rd,
    hab: [
      ...(es.length ? [{ id: 'est', n: 'Estratégia', x: es.join('\n') }] : []),
      ...c.ac.map((a) => {
        const p = a.t ? perK(c, a.t) : null;
        return {
          id: 'ac_' + a.id,
          n: a.n || 'Ação',
          x: `${p ? `[${p.d}]+[${atT(c, p.a)}] *${p.n}.* ` : ''}${a.x}`,
          t: { c: 'Corpo a corpo', d: 'À distância', r: 'Reação' }[a.f ?? ''] ?? 'Ação',
        };
      }),
      ...c.hab,
      ...(c.en ? [{ id: 'en', n: nomeEn(c), x: c.en }] : []),
    ],
  };
};
/* ---------- a mesa ---------- */
export interface Pt {
  id: string;
  n: string;
  pv: number;
  pvM: number;
  pd: number;
  pdM: number;
  c: string;
  cr: C | null;
  ok: boolean;
  con: string;
  fid: string;
  ag: S | null;
  /** altura, de 0 a 3 */ al?: number;
  /** quem está carregando */ lev?: string;
  /** sumiu levando alguém */ su?: boolean;
}
/** Uma linha da tabela: perícia, dificuldade, o que revela, e a trava. */
export interface Li {
  id: string;
  p: string;
  pn: string;
  dt: number;
  x: string;
  con: string;
  e: boolean;
  /** pista-chave */ ch?: boolean;
}
export interface Lo {
  id: string;
  n: string;
  x: string;
  num: string;
  ic: string;
  li: Li[];
  fe: { id: string; n: string; x: string; e: boolean }[];
  fim: string;
  ok: boolean;
  des: string;
}
export type Kd = 'arr' | 'des' | 'hat' | 'has' | 'alc' | 'equ' | 'esc' | 'sus' | 'est';
/** Desafio de acesso. on: em qual ponto de interesse. mp: meta. mt: limite de falhas ou tentativas. nd: quantos dados ou passos. dr: quanto o jeito rápido sobe a DT. qd: dano da queda. um: cada perícia só uma vez. ok: 1 vencido, 2 perdido. */
export interface Df {
  id: string;
  k: Kd;
  n: string;
  on: string;
  dt: number;
  mp: number;
  mt: number;
  nd: number;
  dd: Dd;
  sen: number[];
  per: [string, string][];
  x: string;
  dr: number;
  qd: string;
  um: boolean;
  pk: string;
  pt: number;
  fa: number;
  ok: 0 | 1 | 2;
  log: string[];
}
/** Perseguição: L guarda cada pessoa: pontos, fôlego, esforços, se já agiu e se foi pega. */
export interface Lp1 {
  pa: number;
  fo: number;
  es: number;
  fez: boolean;
  fora: boolean;
  u: string;
}
export interface Pg {
  n: string;
  x: string;
  dt: number;
  me: number[];
  da: string;
  mo: 'cai' | 'pega' | 'dano';
  cab: boolean;
  rod: number;
  fim: boolean;
  L: Record<string, Lp1>;
}
/** Furtividade: dados de esconderijo de cada um, em qual área está e quanto avançou. */
export interface Lf1 {
  e: { d: Dd; v: number }[];
  ini: boolean;
  ar: number;
  av: number;
  ne: number;
  fez: boolean;
  u: string;
}
export interface Fu {
  n: string;
  x: string;
  pe: Dd;
  de: number;
  ar: [string, number][];
  mk: number;
  dn: string;
  rod: number;
  nd: number;
  ult: string;
  fim: boolean;
  alvo: string;
  L: Record<string, Lf1>;
}
export interface Mesa {
  /** missão da pessoa que está valendo */ mk?: string;
  /** clima da cena */ cl?: {
    n: string;
    c: string;
    v: string;
    o: string;
    h: string;
    e: string;
    j: boolean;
  } | null;
  /** eventos já usados e o que está valendo na investigação */ ev?: string[];
  /** o que a tela dos jogadores mostra */ jg?: {
    cr: boolean;
    rel: boolean;
    pis: boolean;
    msg: string;
  };
  /** dano esperando o fim da fase */ dn: {
    id: string;
    a: string;
    n: number;
    ar: boolean;
    x: string;
  }[];
  /** o que já aconteceu */ log: string[];
  /** relógios */ rel: { id: string; n: string; v: number; m: number }[];
  /** pistas soltas */ sol: { id: string; n: string; x: string; ok: boolean }[];
  df: Df[];
  pg: Pg | null;
  fu: Fu | null;
  pt: Pt[];
  rod: number;
  fase: number;
  lo: Lo[];
  ri: number;
  amb: number;
  not: string;
  mis: number;
  ato: number;
}
export const MESA0: Mesa = {
  mk: '',
  cl: null,
  ev: [],
  jg: { cr: true, rel: false, pis: true, msg: '' },
  dn: [],
  log: [],
  rel: [],
  sol: [],
  df: [],
  pg: null,
  fu: null,
  pt: [],
  rod: 1,
  fase: 0,
  lo: [],
  ri: 1,
  amb: 0,
  not: '',
  mis: -1,
  ato: 0,
};
export const novoLo = (o: Partial<Lo> = {}): Lo => ({
    id: uid(),
    n: '',
    x: '',
    num: '',
    ic: 'lupa',
    li: [],
    fe: [],
    fim: '',
    des: '',
    ok: false,
    ...o,
  }),
  novaLi = (o: Partial<Li> = {}): Li => ({
    id: uid(),
    p: 'perc',
    pn: '',
    dt: 7,
    x: '',
    con: '',
    e: false,
    ...o,
  });
const KD: Kd[] = ['arr', 'des', 'hat', 'has', 'alc', 'equ', 'esc', 'sus', 'est'],
  dano = (v: unknown, d: string) =>
    typeof v === 'string' && /^\d{0,2}d\d{1,2}(\+\d{1,2})?$|^\d{1,2}$/.test(v) ? v : d;
export const lerDf = (x: unknown): Df => {
  const o = ob(x);
  return {
    id: id(o),
    k: KD.includes(o.k as Kd) ? (o.k as Kd) : 'arr',
    n: tx(o.n, 80),
    on: tx(o.on, 100),
    dt: N(o.dt, 1, 40, 7),
    mp: N(o.mp, 1, 200, 10),
    mt: N(o.mt, 1, 30, 3),
    nd: N(o.nd, 1, 10, 3),
    dd: dd(o.dd, 6),
    sen: ar(o.sen, 10).map((q) => N(q, 1, 20, 1)),
    per: ar(o.per, 8).map((q): [string, string] => {
      const l = Array.isArray(q) ? q : [];
      return [tx(l[0], 200), tx(l[1], 200)];
    }),
    x: tx(o.x, 600),
    dr: N(o.dr, 0, 9, 3),
    qd: dano(o.qd, '1d4'),
    um: !!o.um,
    pk: tx(o.pk, 12),
    pt: N(o.pt, 0, 999, 0),
    fa: N(o.fa, 0, 99, 0),
    ok: N(o.ok, 0, 2, 0) as 0,
    log: tl(o.log, 12),
  };
};
const lerPg = (x: unknown): Pg | null => {
  const o = ob(x);
  if (!Array.isArray(o.me)) return null;
  return {
    n: tx(o.n, 80),
    x: tx(o.x, 600),
    dt: N(o.dt, 1, 40, 10),
    me: ar(o.me, 12).map((q) => N(q, 0, 200, 0)),
    da: dano(o.da, '1d6'),
    mo: ['cai', 'pega', 'dano'].includes(o.mo as string) ? (o.mo as 'cai') : 'dano',
    cab: !!o.cab,
    rod: N(o.rod, 1, 13, 1),
    fim: !!o.fim,
    L: Object.fromEntries(
      Object.entries(ob(o.L))
        .slice(0, 20)
        .map(([k, v]) => {
          const q = ob(v);
          return [
            k,
            {
              pa: N(q.pa, 0, 500, 0),
              fo: N(q.fo, 0, 20, 0),
              es: N(q.es, 0, 20, 0),
              fez: !!q.fez,
              fora: !!q.fora,
              u: tx(q.u, 160),
            },
          ];
        }),
    ),
  };
};
const lerFu = (x: unknown): Fu | null => {
  const o = ob(x);
  if (!Array.isArray(o.ar)) return null;
  return {
    n: tx(o.n, 80),
    x: tx(o.x, 600),
    pe: dd(o.pe, 6),
    de: N(o.de, 1, 40, 10),
    ar: ar(o.ar, 8).map((q): [string, number] => {
      const l = Array.isArray(q) ? q : [];
      return [tx(l[0], 60), N(l[1], 1, 30, 3)];
    }),
    mk: N(o.mk, 0, 9, 0),
    dn: o.dn ? dano(o.dn, '1d6') : '',
    rod: N(o.rod, 1, 99, 1),
    nd: N(o.nd, 0, 20, 0),
    ult: tx(o.ult, 400),
    fim: !!o.fim,
    alvo: tx(o.alvo, 20),
    L: Object.fromEntries(
      Object.entries(ob(o.L))
        .slice(0, 20)
        .map(([k, v]) => {
          const q = ob(v);
          return [
            k,
            {
              e: ar(q.e, 12).map((w) => {
                const z = ob(w);
                return { d: dd(z.d, 6), v: N(z.v, 1, 20, 1) };
              }),
              ini: !!q.ini,
              ar: N(q.ar, 0, 8, 0),
              av: N(q.av, 0, 30, 0),
              ne: N(q.ne, 0, 20, 0),
              fez: !!q.fez,
              u: tx(q.u, 160),
            },
          ];
        }),
    ),
  };
};
const kp = (v: unknown) => (PER.some((p) => p[0] === v) ? (v as string) : 'perc');
export function lerMesa(x: unknown): Mesa {
  const o = ob(x),
    vel = ar(o.pi, 60),
    lo = ar(o.lo, 80).map((q): Lo => {
      const l = ob(q);
      return {
        id: id(l),
        n: tx(l.n, 100),
        x: tx(l.x, 900),
        num: tx(l.num, 4),
        ic: tx(l.ic, 12) || 'lupa',
        li: ar(l.li, 40).map((w) => {
          const z = ob(w);
          return {
            id: id(z),
            p: kp(z.p),
            pn: tx(z.pn, 40),
            dt: N(z.dt, 0, 40, 7),
            x: tx(z.x, 900),
            con: tx(z.con, 160),
            e: !!z.e,
            ...(z.ch ? { ch: true } : {}),
          };
        }),
        fe: ar(l.fe, 12).map((w) => {
          const z = ob(w);
          return { id: id(z), n: tx(z.n, 60), x: tx(z.x, 600), e: !!z.e };
        }),
        fim: tx(l.fim, 900),
        des: tx(l.des, 900),
        ok: !!l.ok,
      };
    });
  if (vel.length)
    lo.push(
      novoLo({
        n: 'Pistas da cena',
        li: vel.map((q) => {
          const l = ob(q);
          return novaLi({
            p: kp(l.p),
            dt: N(l.dt, 1, 40, 7),
            x: `${l.n ? `*${tx(l.n, 100)}.* ` : ''}${tx(l.x, 600)}`,
            e: !!l.e,
          });
        }),
      }),
    );
  const jg = ob(o.jg),
    cl = ob(o.cl);
  return {
    mk: tx(o.mk, 20),
    cl: o.cl
      ? {
          n: tx(cl.n, 60),
          c: hex(cl.c) || '#8d9aa6',
          v: tx(cl.v, 400),
          o: tx(cl.o, 400),
          h: tx(cl.h, 400),
          e: tx(cl.e, 400),
          j: cl.j !== false,
        }
      : null,
    ev: tl(o.ev, 20),
    jg: { cr: jg.cr !== false, rel: !!jg.rel, pis: jg.pis !== false, msg: tx(jg.msg, 600) },
    dn: ar(o.dn, 60).map((w) => {
      const z = ob(w);
      return { id: id(z), a: tx(z.a, 40), n: N(z.n, 0, 999, 0), ar: !!z.ar, x: tx(z.x, 160) };
    }),
    log: tl(o.log, 60),
    rel: ar(o.rel, 24).map((w) => {
      const z = ob(w),
        m = N(z.m, 2, 12, 6);
      return { id: id(z), n: tx(z.n, 60), m, v: N(z.v, 0, m, 0) };
    }),
    sol: ar(o.sol, 60).map((w) => {
      const z = ob(w);
      return { id: id(z), n: tx(z.n, 80), x: tx(z.x, 1500), ok: !!z.ok };
    }),
    df: ar(o.df, 60).map(lerDf),
    pg: lerPg(o.pg),
    fu: lerFu(o.fu),
    pt: ar(o.pt, 40).map((q) => {
      const l = ob(q),
        M = N(l.pvM, 1, 999, 10),
        ag = l.ag ? lerF(l.ag) : null,
        P = N(l.pdM, 0, 999, 0);
      return {
        id: id(l),
        n: tx(l.n, 60),
        pvM: M,
        pv: N(l.pv, 0, M, M),
        pdM: P,
        pd: N(l.pd, 0, P, P),
        c: hex(l.c) || '#b83417',
        cr: l.cr ? lerC(l.cr) : null,
        ok: !!l.ok,
        con: tx(l.con, 120),
        fid: tx(l.fid, 80),
        ag: ag?.t === 'a' ? ag : null,
        ...(l.al ? { al: N(l.al, 0, 3, 0) } : {}),
        ...(l.lev ? { lev: tx(l.lev, 40) } : {}),
        ...(l.su ? { su: true } : {}),
      };
    }),
    rod: N(o.rod, 1, 99, 1),
    fase: N(o.fase, 0, 2, 0),
    lo,
    ri: N(o.ri, 1, 99, 1),
    amb: N(o.amb, 0, 3, 0),
    not: tx(o.not, 20000),
    mis: N(o.mis, -1, 40, -1),
    ato: N(o.ato, 0, 9, 0),
  };
}
export const poeC = (m: Mesa, c: C): Mesa => {
  const n = m.pt.filter((p) => p.cr?.nome === c.nome).length;
  return {
    ...m,
    pt: [
      ...m.pt,
      {
        id: uid(),
        n: n ? `${c.nome} ${n + 1}` : c.nome || 'Criatura',
        pv: c.pvM,
        pvM: c.pvM,
        pd: c.pdM,
        pdM: c.pdM,
        c: corU(c),
        cr: { ...c, pv: c.pvM, pd: c.pdM, img: IMG0 },
        ok: false,
        con: '',
        fid: '',
        ag: null,
      },
    ],
  };
};
