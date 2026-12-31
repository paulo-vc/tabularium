/* As habilidades que a pessoa criou, guardadas para usar em outras fichas. */
import { loja } from './loja';
import { lerF, type Hx } from './tipos';
const K = 'op2:hab';
export const minhas = (): Hx[] => {
  try {
    const l = JSON.parse(loja.getItem(K) ?? '[]');
    return Array.isArray(l)
      ? (lerF({ t: 'a', nome: '', perf: 'x', hab: l.slice(0, 24) })?.hab ?? []).concat(
          l.length > 24
            ? (lerF({ t: 'a', nome: '', perf: 'x', hab: l.slice(24, 48) })?.hab ?? [])
            : [],
        )
      : [];
  } catch {
    return [];
  }
};
export const gravaMinhas = (l: Hx[]) => {
  try {
    loja.setItem(K, JSON.stringify(l.slice(0, 48)));
  } catch {
    /**/
  }
};
