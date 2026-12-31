/* Fichas escondidas: não aparecem em lista nenhuma até a pessoa pedir. Volta a esconder ao recarregar. */
import { useSyncExternalStore } from 'react';
import type { F } from './tipos';
import { Ln } from './ui';
let v = false;
const o = new Set<() => void>();
export const useVeo = () =>
  useSyncExternalStore(
    (f) => {
      o.add(f);
      return () => {
        o.delete(f);
      };
    },
    () => v,
  );
export const semOc = <T extends { f: F }>(l: T[], veo: boolean) =>
  veo ? l : l.filter((q) => !q.f.ocu);
/** O botão só existe quando há alguma escondida. */
export function Escondidas({ l }: { l: { f: F }[] }) {
  const x = useVeo(),
    n = l.filter((q) => q.f.ocu).length;
  return n ? (
    <button
      type="button"
      className={`b s${x ? ' sel' : ''}`}
      aria-pressed={x}
      onClick={() => {
        v = !v;
        o.forEach((f) => f());
      }}
    >
      <Ln n={x ? 'some' : 'olho'} s={18} />
      {x ? 'Esconder de novo' : `Escondidas (${n})`}
    </button>
  ) : null;
}
