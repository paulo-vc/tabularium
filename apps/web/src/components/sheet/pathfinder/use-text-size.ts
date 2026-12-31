import { useSyncExternalStore } from 'react';

/** O tamanho do texto, em %. É deste aparelho: vale para todas as fichas, em qualquer tema. */
export const TEXT_SIZES = [
  [100, 'Menor'],
  [115, 'Normal'],
  [130, 'Maior'],
  [145, 'Bem maior'],
] as const;
export type TextSize = (typeof TEXT_SIZES)[number][0];
const KEY = 'tabularium:pathfinder:texto';
const NORMAL: TextSize = 115;

const listeners = new Set<() => void>();
let chosen: TextSize | undefined;

function read(): TextSize {
  try {
    const saved = Number(localStorage.getItem(KEY));
    chosen ??= TEXT_SIZES.find(([size]) => size === saved)?.[0];
  } catch {
    // Sem armazenamento, fica o tamanho normal.
  }
  return chosen ?? NORMAL;
}
export function setTextSize(size: TextSize) {
  chosen = size;
  try {
    localStorage.setItem(KEY, String(size));
  } catch {
    // Vale até fechar o app.
  }
  for (const listener of listeners) listener();
}
export const useTextSize = () =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, read);
