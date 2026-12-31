/* Condições: o que cada uma muda nas rolagens. Os textos são um resumo das regras do playtest. */
import type { Ak, Dd } from './base';
import type { F } from './tipos';
export interface Cn {
  k: string;
  a?: Ak;
  /** rodadas que faltam; 0 é até o fim da cena */ r: number;
}
export interface Cd {
  k: string;
  n: string;
  x: string;
  t: string;
  /** passos por perícia */ p?: Record<string, number>;
  /** passos em ataque */ q?: number;
  /** perde o turno */ nao?: boolean;
  /** passos no atributo */ at?: number;
  fo?: number;
}
const L = (k: string, n: string, t: string, x: string, o: Partial<Cd> = {}): Cd => ({
  k,
  n,
  t,
  x,
  ...o,
});
export const COND: Cd[] = [
  L(
    'agarrado',
    'Agarrado',
    'Corpo',
    'Não sai do lugar e só ataca com arma pequena. Um passo a menos para atacar.',
    { q: -1 },
  ),
  L(
    'caido',
    'Caído',
    'Corpo',
    'Um passo a menos para atacar de perto. Quem ataca você de perto tem um passo a mais.',
    { p: { luta: -1 } },
  ),
  L('lento', 'Lento', 'Corpo', 'Dois passos a menos em Acrobacia, Atletismo e Luta.', {
    p: { acro: -2, atle: -2, luta: -2 },
  }),
  L(
    'paralisado',
    'Paralisado',
    'Corpo',
    'Só faz o que depende da mente. Quem ataca você soma d10.',
  ),
  L('indefeso', 'Indefeso', 'Corpo', 'Quem ataca você soma d10.'),
  L('atordoado', 'Atordoado', 'Mente', 'Não age.', { nao: true }),
  L(
    'confuso',
    'Confuso',
    'Mente',
    'No começo da rodada, role d6. 1: fica parado. 2: ajuda um inimigo. 3: derruba o que segura. 4: anda sem rumo. 5: ataca quem estiver perto. 6: passou.',
  ),
  L(
    'distraido',
    'Distraído',
    'Mente',
    'Não age, e tem dois passos a menos em Percepção. Passa se alguém atacar ou sacudir você.',
    { nao: true, p: { perc: -2 } },
  ),
  L('dominado', 'Dominado', 'Mente', 'Quem causou isso decide o que você faz.', { nao: true }),
  L('influenciado', 'Influenciado', 'Mente', 'Vê com bons olhos quem causou isso.'),
  L('alquebrado', 'Alquebrado', 'Mente', 'Toda vez que perde PD, perde mais 1.'),
  L(
    'cego',
    'Cego',
    'Sentidos',
    'Dois passos a menos para atacar e em Acrobacia, Atletismo e Percepção.',
    { q: -2, p: { acro: -2, atle: -2, perc: -2 } },
  ),
  L('ofuscado', 'Ofuscado', 'Sentidos', 'Um passo a menos para atacar e em Percepção.', {
    q: -1,
    p: { perc: -1 },
  }),
  L('surdo', 'Surdo', 'Sentidos', 'Dois passos a menos em Percepção.', { p: { perc: -2 } }),
  L(
    'invisivel',
    'Invisível',
    'Sentidos',
    'Os outros têm dois passos a menos para atacar ou perceber você.',
  ),
  L('enfraquecido', 'Enfraquecido', 'Saúde', 'Um atributo desce um passo.', { at: -1 }),
  L('debilitado', 'Debilitado', 'Saúde', 'Um atributo desce dois passos.', { at: -2 }),
  L(
    'fatigado',
    'Fatigado',
    'Saúde',
    'Físico desce um passo, e você tem dois dados de fôlego a menos.',
    { fo: 2 },
  ),
  L('exausto', 'Exausto', 'Saúde', 'Físico desce dois passos, e você fica sem fôlego.', { fo: 99 }),
  L('fustigado', 'Fustigado', 'Saúde', 'Perde 1d6 PV no fim de cada rodada: fogo, veneno, ácido.'),
  L('envenenado', 'Envenenado', 'Saúde', 'O efeito depende do veneno.'),
  L('doente', 'Doente', 'Saúde', 'O efeito depende da doença.'),
  L(
    'inconsciente',
    'Inconsciente',
    'Saúde',
    'Caído, indefeso e sem agir. Acorda se recuperar 1 PV.',
    { nao: true, p: { luta: -1 } },
  ),
  L('moribundo', 'Moribundo', 'Saúde', 'Testa Vigor no fim de cada rodada.', { nao: true }),
];
export const cdD = (k: string) => COND.find((q) => q.k === k);
export const temC = (f: F, k: string) => (f.con ?? []).some((q) => q.k === k);
/** Quanto as condições baixam um atributo. */
export const enfr = (f: F, a: Ak) =>
  (f.con ?? []).reduce(
    (t, q) =>
      t +
      (q.k === 'fatigado'
        ? a === 'f'
          ? -1
          : 0
        : q.k === 'exausto'
          ? a === 'f'
            ? -2
            : 0
          : q.a === a
            ? (cdD(q.k)?.at ?? 0)
            : 0),
    0,
  );
/** O que pesa num teste desta perícia, com o nome de cada condição. */
export function penas(f: F, k: string): [string, number][] {
  return (f.con ?? []).flatMap((q) => {
    const c = cdD(q.k);
    if (!c) return [];
    const n = Math.min(c.p?.[k] ?? 0, k === 'luta' || k === 'pont' ? (c.q ?? 0) : 0);
    return n ? [[c.n, n] as [string, number]] : [];
  });
}
export const naoAge = (f: F) =>
  (f.con ?? [])
    .map((q) => cdD(q.k))
    .filter((c) => c?.nao)
    .map((c) => c!.n);
export const pedeA = (k: string) => k === 'enfraquecido' || k === 'debilitado';
export const nomeC = (q: Cn) =>
  (cdD(q.k)?.n ?? q.k) + (q.a ? ` (${{ f: 'Físico', m: 'Mente', e: 'Emoção' }[q.a]})` : '');
/** Põe uma condição. Fatigado duas vezes vira exausto, e enfraquecido duas vezes vira debilitado. */
export function poeCn(l: Cn[], n: Cn): Cn[] {
  const ig = (q: Cn) => q.k === n.k && q.a === n.a;
  if (l.some(ig)) {
    if (n.k === 'fatigado')
      return [...l.filter((q) => !ig(q) && q.k !== 'exausto'), { k: 'exausto', r: n.r }];
    if (n.k === 'enfraquecido') return [...l.filter((q) => !ig(q)), { ...n, k: 'debilitado' }];
    return l.map((q) => (ig(q) ? n : q));
  }
  return [...l, n];
}
/** Fim da rodada: conta o tempo, tira o que acabou e aplica o dano recorrente. */
export function viraRod<T extends F>(f: T): { f: T; av: string[] } {
  const av: string[] = [],
    l = f.con ?? [];
  if (!l.length) return { f, av };
  let pv = f.pv;
  if (l.some((q) => q.k === 'fustigado') && pv > 0) {
    const d = 1 + Math.floor(Math.random() * 6);
    pv = Math.max(0, pv - d);
    av.push(`${f.nome || 'Alguém'} perde ${d} PV, fustigado`);
  }
  if (l.some((q) => q.k === 'moribundo')) av.push(`${f.nome || 'Alguém'} precisa testar Vigor`);
  const con = l
    .map((q) => (q.r > 0 ? { ...q, r: q.r - 1 || -1 } : q))
    .filter((q) => {
      if (q.r === -1) av.push(`${f.nome || 'Alguém'}: passou ${nomeC(q).toLowerCase()}`);
      return q.r !== -1;
    });
  return { f: { ...f, con, pv }, av };
}
export type { Dd };
