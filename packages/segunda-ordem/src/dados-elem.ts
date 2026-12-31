/* Elementos: os cinco do jogo, os sete do Mysterium e os que a pessoa cria, com cor e símbolo. */
import { loja } from './loja';
import { useSyncExternalStore } from 'react';
import { ORD, UMB } from './dados-umbral';
/** s: nome de um símbolo daqui, ou uma imagem. */
export interface El {
  n: string;
  c: string;
  s: string;
}
const K = 'op2:ele',
  LIM = 40,
  bom = (q: unknown): El | null => {
    const o = q as Partial<El> | null;
    return o && typeof o.n === 'string' && o.n.trim() && /^#[0-9a-f]{6}$/i.test(String(o.c))
      ? {
          n: o.n.trim().slice(0, 30),
          c: String(o.c),
          s:
            typeof o.s === 'string' &&
            (o.s.length < 24 || (/^data:image\//.test(o.s) && o.s.length < 90000))
              ? o.s
              : 'Estrela',
        }
      : null;
  };
/** Símbolos provisórios de antes, que os de verdade substituem. */
const VELHO: Record<string, string> = {
  Hemogeia: 'Coração',
  Talasso: 'Onda',
  Entropia: 'Espiral',
  Abscôndito: 'Olho',
  Catáclise: 'Estilhaço',
  Vetor: 'Circuito',
  Parallax: 'Falha',
};
let meus: El[] = (() => {
  try {
    const l = JSON.parse(loja.getItem(K) ?? '[]');
    return Array.isArray(l)
      ? l
          .map(bom)
          .filter((q): q is El => !!q && VELHO[q.n] !== q.s)
          .slice(0, LIM)
      : [];
  } catch {
    return [];
  }
})();
const OF: El[] = ORD.map(({ n, c, s }) => ({ n, c, s })),
  MY: El[] = UMB.map(({ n, c, s }) => ({ n, c, s })),
  ouve = new Set<() => void>();
export const lista = () => meus,
  doJogo = (): El[] => OF.map((q) => acha(q.n)!),
  doMyst = (): El[] => MY.map((q) => acha(q.n)!),
  soMeus = (): El[] => meus.filter((q) => !fixoE(q.n)),
  todosE = (): El[] => [...doJogo(), ...doMyst(), ...soMeus()];
export const acha = (n: string) =>
  meus.find((q) => q.n === n) ?? OF.find((q) => q.n === n) ?? MY.find((q) => q.n === n);
/** Já vem com a ficha. */
export const fixoE = (n: string) => OF.some((q) => q.n === n) || MY.some((q) => q.n === n);
export const oficial = (n: string) => OF.some((q) => q.n === n);
/** Guarda a lista. Devolve se coube. */
export function grava(l: El[]) {
  meus = l
    .map(bom)
    .filter((q): q is El => !!q)
    .slice(0, LIM);
  let ok = true;
  try {
    loja.setItem(K, JSON.stringify(meus));
  } catch {
    ok = false;
  }
  ouve.forEach((f) => f());
  return ok;
}
/** Junta os que vieram num arquivo, sem trocar os que já existem. */
export const junta = (x: unknown) => {
  const l = (Array.isArray(x) ? x : []).map(bom).filter((q): q is El => !!q && !acha(q.n));
  if (l.length) grava([...meus, ...l]);
};
export const useElem = () =>
  useSyncExternalStore((f) => {
    ouve.add(f);
    return () => {
      ouve.delete(f);
    };
  }, lista);
/** Os elementos criados que estas fichas usam, para irem junto no arquivo. */
export const usados = (l: { ele?: string; rit?: { e: string }[]; it?: { el?: string }[] }[]) => {
  const n = new Set(
      l.flatMap((f) => [
        f.ele ?? '',
        ...(f.rit ?? []).map((r) => r.e),
        ...(f.it ?? []).map((r) => r.el ?? ''),
      ]),
    ),
    e = meus.filter((q) => n.has(q.n));
  return e.length ? { elementos: e } : {};
};
