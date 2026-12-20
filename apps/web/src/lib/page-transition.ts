import type { AroundNavHandler } from 'wouter';
import { canAnimate } from './motion';

/** Espera a tela nova terminar de se montar: as páginas leem o banco antes de desenhar. */
const QUIET = 50;
const LIMIT = 500;

const currentPath = () => window.location.hash.replace(/^#/, '') || '/';

/** Só os dois primeiros trechos contam: trocar de parte dentro da campanha não anima. */
export const screenOf = (path: string): string =>
  (path.split('?')[0] ?? '').split('/').filter(Boolean).slice(0, 2).join('/');

const sheetOf = (path: string) => /^\/fichas\/([^/]+)$/.exec(path)?.[1];

function settled(): Promise<void> {
  return new Promise((resolve) => {
    const main = document.querySelector('main');
    if (!main) return resolve();
    let idle = 0;
    const done = () => {
      observer.disconnect();
      window.clearTimeout(idle);
      window.clearTimeout(limit);
      resolve();
    };
    const wait = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(() => main.firstElementChild && done(), QUIET);
    };
    const observer = new MutationObserver(wait);
    observer.observe(main, { childList: true, subtree: true });
    const limit = window.setTimeout(done, LIMIT);
    wait();
  });
}

/** O retrato do cartão desta ficha: é ele que vira o retrato da folha, e o contrário. */
function markPortrait(id: string | undefined): HTMLElement | undefined {
  if (!id) return undefined;
  const portrait = document.querySelector<HTMLElement>(
    `[data-ficha="${CSS.escape(id)}"] [data-retrato]`,
  );
  portrait?.style.setProperty('view-transition-name', 'retrato');
  return portrait ?? undefined;
}

/** Anima a troca de tela com View Transitions; sem suporte, ou sem animações, só troca. */
export const animateNavigation: AroundNavHandler = (navigate, to, options) => {
  const from = currentPath();
  if (screenOf(from) === screenOf(to)) return navigate(to, options);
  const go = () => {
    navigate(to, options);
    document.documentElement.scrollTop = 0;
  };
  if (typeof document.startViewTransition !== 'function' || !canAnimate()) return go();

  const root = document.documentElement;
  const leaving = markPortrait(sheetOf(to));
  let arriving: HTMLElement | undefined;
  const transition = document.startViewTransition(async () => {
    go();
    await settled();
    leaving?.style.removeProperty('view-transition-name');
    arriving = markPortrait(sheetOf(from));
    // Cada ficha própria entra do seu jeito (a maré, o corte).
    const entrance = document.querySelector<HTMLElement>('main [data-entrada]')?.dataset.entrada;
    root.dataset.troca = entrance ?? 'tela';
  });
  // Uma troca por cima da outra interrompe a primeira; a navegação vale do mesmo jeito.
  transition.ready.catch(() => undefined);
  void transition.finished
    .catch(() => undefined)
    .then(() => {
      arriving?.style.removeProperty('view-transition-name');
      delete root.dataset.troca;
    });
};
