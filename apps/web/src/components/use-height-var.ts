import { useCallback } from 'react';

/** Quem ocupa cada variável agora, com a altura de cada um. */
const heights = new Map<string, Map<HTMLElement, number>>();

function setHeight(name: string, element: HTMLElement, height: number) {
  const all = heights.get(name) ?? new Map<HTMLElement, number>();
  heights.set(name, all);
  if (height > 0) all.set(element, height);
  else all.delete(element);
  const root = document.documentElement;
  if (all.size > 0) root.style.setProperty(name, `${Math.max(...all.values())}px`);
  else root.style.removeProperty(name);
}

/**
 * Guarda a altura do elemento numa variável CSS da página enquanto ele estiver à vista: o que
 * fica fixo na tela (chat, avisos, música) se arruma por ela. @returns o `ref` do elemento.
 */
export function useHeightVar(name: `--${string}`) {
  return useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      const update = () => setHeight(name, element, element.offsetHeight);
      const observer = new ResizeObserver(update);
      observer.observe(element);
      update();
      return () => {
        observer.disconnect();
        setHeight(name, element, 0);
      };
    },
    [name],
  );
}
