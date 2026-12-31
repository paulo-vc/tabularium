/* O que acontece com PV ou PD em zero. Resumo das regras do playtest, com outras palavras. */
import { pat, type Ak } from './base';
import { D, type F } from './tipos';
import { poeCn, type Cn } from './dados-cond';
/** a e b: o que precisa sair no d20. p e at: quanto muda o total dos testes. */
export interface Qd {
  a: number;
  b: number;
  n: string;
  x: string;
  p?: Record<string, number>;
  at?: Partial<Record<Ak, number>>;
  pv?: number;
  pd?: number;
  cn?: Cn;
  pav?: boolean;
  fim?: boolean;
  /** pode repetir */ rep?: boolean;
  /** só até o fim da cena, não fica anotado */ so?: boolean;
}
export const LES: Qd[] = [
  { a: 1, b: 4, n: 'Morte súbita', x: 'O ferimento mata na hora.', fim: true },
  {
    a: 5,
    b: 10,
    n: 'Morte lenta',
    x: 'Recupera 1 PV e ainda faz uma última ação. Morre no fim da rodada seguinte.',
    pv: 1,
    fim: true,
  },
  { a: 11, b: 11, n: 'Laceração', x: 'O PV máximo desce 2. Esta pode repetir.', rep: true },
  { a: 12, b: 12, n: 'Olho ferido', x: '−1 em Percepção e Pontaria.', p: { perc: -1, pont: -1 } },
  {
    a: 13,
    b: 13,
    n: 'Mão ou braço ferido',
    x: 'Só segura um item por vez. O que pede duas mãos fica um passo mais difícil.',
  },
  { a: 14, b: 14, n: 'Perna ferida', x: 'Dois passos a menos para se mover e em perseguições.' },
  { a: 15, b: 15, n: 'Tendão rompido', x: '−2 em Acrobacia.', p: { acro: -2 } },
  { a: 16, b: 16, n: 'Músculo rasgado', x: '−2 em Atletismo.', p: { atle: -2 } },
  { a: 17, b: 17, n: 'Órgão ferido', x: '−2 em Vigor.', p: { vig: -2 } },
  { a: 18, b: 18, n: 'Dano sensorial', x: '−2 em Percepção.', p: { perc: -2 } },
  {
    a: 19,
    b: 19,
    n: 'Cicatriz horrível',
    x: '−2 em Persuasão e +1 em Intimidar.',
    p: { pers: -2, inti: 1 },
  },
  {
    a: 20,
    b: 99,
    n: 'Adrenalina',
    x: 'Recupera 1 PV e não fica com nada.',
    pv: 1,
    rep: true,
    so: true,
  },
];
export const TRA: Qd[] = [
  { a: 1, b: 5, n: 'Colapso total', x: 'A mente não volta. A pessoa sai do jogo.', fim: true },
  { a: 6, b: 6, n: 'Estresse pós-traumático', x: 'Todo dano emocional que levar é 1 maior.' },
  { a: 7, b: 7, n: 'Mente abalada', x: '−1 em testes de Mente.', at: { m: -1 } },
  { a: 8, b: 8, n: 'Emoção abalada', x: '−1 em testes de Emoção.', at: { e: -1 } },
  { a: 9, b: 9, n: 'Determinação quebrada', x: 'O PD máximo desce 2.' },
  { a: 10, b: 10, n: 'Retraimento', x: '−2 em Persuasão e Intuição.', p: { pers: -2, intu: -2 } },
  {
    a: 11,
    b: 13,
    n: 'Apavorado',
    x: 'Dado de Pavor até o fim da cena.',
    pav: true,
    rep: true,
    so: true,
  },
  {
    a: 14,
    b: 15,
    n: 'Fúria cega',
    x: 'Gasta a próxima ação atacando alguém ao acaso.',
    rep: true,
    so: true,
  },
  {
    a: 16,
    b: 17,
    n: 'Confusão',
    x: 'Fica confuso até o fim da cena.',
    cn: { k: 'confuso', r: 0 },
    rep: true,
    so: true,
  },
  {
    a: 18,
    b: 19,
    n: 'Choque',
    x: 'Perde a próxima ação.',
    cn: { k: 'atordoado', r: 1 },
    rep: true,
    so: true,
  },
  { a: 20, b: 99, n: 'Resistência', x: 'Recupera 1 PD.', pd: 1, rep: true, so: true },
];
export const faixa = (q: Qd) =>
  q.b > 90 ? `${q.a} ou mais` : q.a === q.b ? `${q.a}` : `${q.a} a ${q.b}`;
/** Bônus do patamar no d20. */
export const bonP = (f: F) => pat(f.nv);
/** Morreu pelas regras. Tirar a linha das lesões desfaz. */
export const MORTE = 'Morte: falha crítica no teste de lesão.',
  morto = (f: F) => f.les.some((q) => /^Morte(:| súbita)/.test(q));
const tem = (l: string[], n: string) => l.some((q) => q.toLowerCase().startsWith(n.toLowerCase()));
/** Rola na tabela. O que a pessoa já tem é rolado de novo. */
export function rolaQ(f: F, k: 'pv' | 'pd'): { q: Qd; v: number; b: number } {
  const T = k === 'pv' ? LES : TRA,
    l = k === 'pv' ? f.les : f.tra,
    b = bonP(f);
  let v = 1,
    q = T[0];
  for (let i = 0; i < 60; i++) {
    v = D(20);
    q = T.find((z) => v + b >= z.a && v + b <= z.b)!;
    if (q.rep || q.fim || !tem(l, q.n)) break;
  }
  return { q, v, b };
}
/** Aplica na ficha: anota, baixa o máximo, põe condição. */
export function levaQ<T extends F>(f: T, k: 'pv' | 'pd', q: Qd): T {
  const les = k === 'pv' && !q.so ? [...f.les, `${q.n}: ${q.x}`].slice(-12) : f.les,
    tra = k === 'pd' && !q.so ? [...f.tra, `${q.n}: ${q.x}`].slice(-12) : f.tra,
    pvM = q.n === 'Laceração' ? Math.max(1, f.pvM - 2) : f.pvM,
    pdM = q.n === 'Determinação quebrada' ? Math.max(0, f.pdM - 2) : f.pdM;
  let con =
    k === 'pv'
      ? f.con.filter((z) => z.k !== 'moribundo' && !(q.pv && z.k === 'inconsciente'))
      : f.con;
  if (k === 'pv' && !q.pv) con = poeCn(con, { k: 'inconsciente', r: 0 });
  if (q.cn) con = poeCn(con, q.cn);
  return {
    ...f,
    les,
    tra,
    pvM,
    pdM,
    pv: Math.min(pvM, Math.max(f.pv, q.pv ?? 0)),
    pd: Math.min(pdM, Math.max(f.pd, q.pd ?? 0)),
    pav: f.pav || !!q.pav,
    con,
  };
}
/** O que as lesões e os traumas anotados mudam no total de um teste. */
export function sequela(f: F, k: string, a: Ak): [string, number][] {
  const r: [string, number][] = [],
    v = (l: string[], T: Qd[]) =>
      T.forEach((q) => {
        const n = (q.p?.[k] ?? 0) + (q.at?.[a] ?? 0);
        if (n && tem(l, q.n)) r.push([q.n, n]);
      });
  v(f.les, LES);
  v(f.tra, TRA);
  return r;
}
