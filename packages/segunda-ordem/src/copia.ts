/* Cópia de tudo: fichas, criaturas, mesa e o que a pessoa criou (habilidades, itens, vocações, elementos, visuais). */
import { loja } from './loja';
const P = 'op2:',
  SO = [
    'op2:hab',
    'op2:itens',
    'op2:vocs',
    'op2:conj',
    'op2:ele',
    'op2:visuais',
    'op2:tipos',
    'op2:visual',
    'op2:tema',
    'op2:ord',
    'op2:camps',
    'op2:missoes',
    'op2:npcs',
  ];
const le = (k: string): unknown => {
  try {
    return JSON.parse(loja.getItem(k) ?? 'null');
  } catch {
    return null;
  }
};
/** O que vai no arquivo além das fichas. Os fundos ficam uma vez só. */
export function extras() {
  const c: Record<string, unknown> = {},
    bg: Record<string, string> = {};
  SO.forEach((k) => {
    const v = le(k);
    if (v !== null) c[k.slice(4)] = v;
  });
  try {
    for (let i = 0; i < loja.length; i++) {
      const k = loja.key(i)!;
      if (k.startsWith('op2:bg:')) bg[k.slice(7)] = loja.getItem(k)!;
    }
  } catch {
    /**/
  }
  return { criados: c, fundos: bg };
}
const obj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
/** Junta sem apagar o que já existe. Repetidos entram uma vez. */
const junta = (a: unknown, b: unknown): unknown => {
  if (Array.isArray(a) && Array.isArray(b)) {
    const t = new Set(a.map((q) => JSON.stringify(q))),
      ids = new Set(a.map((q) => (obj(q) && typeof q.id === 'string' ? q.id : '')));
    return [
      ...a,
      ...b.filter(
        (q) => !t.has(JSON.stringify(q)) && !(obj(q) && typeof q.id === 'string' && ids.has(q.id)),
      ),
    ];
  }
  if (obj(a) && obj(b)) {
    const n: Record<string, unknown> = { ...b, ...a };
    Object.keys(a).forEach((k) => {
      if (k in b) n[k] = junta(a[k], b[k]);
    });
    return n;
  }
  return a ?? b;
};
export function devolveFundos(o: unknown) {
  if (!obj(o)) return true;
  try {
    Object.entries(o).forEach(([k, v]) => {
      if (
        /^[a-z0-9]+$/.test(k) &&
        typeof v === 'string' &&
        v.startsWith('data:image/') &&
        !loja.getItem('op2:bg:' + k)
      )
        loja.setItem('op2:bg:' + k, v);
    });
    return true;
  } catch {
    return false;
  }
}
export function devolveCriados(o: unknown) {
  if (!obj(o)) return true;
  try {
    SO.forEach((k) => {
      const v = o[k.slice(4)];
      if (v === undefined || v === null) return;
      const a = le(k);
      loja.setItem(k, JSON.stringify(k === P + 'visual' ? (a ?? v) : junta(a, v)));
    });
    return true;
  } catch {
    return false;
  }
}
