import { afterEach, describe, expect, it, vi } from 'vitest';
import { setMotion } from './motion';
import { animateNavigation, screenOf } from './page-transition';

const router = undefined as never;
const start = vi.fn((update: () => Promise<void>) => {
  const done = update();
  return { ready: done, finished: done };
});
const nav = (to: string) => {
  const navigate = vi.fn((path: string) => {
    window.location.hash = path;
  });
  animateNavigation(navigate, to, router);
  return navigate;
};

afterEach(() => {
  setMotion(true);
  start.mockClear();
  document.body.innerHTML = '';
  window.location.hash = '';
  Reflect.deleteProperty(document, 'startViewTransition');
});

describe('troca de tela', () => {
  it('trocar de parte dentro da campanha é a mesma tela', () => {
    expect(screenOf('/campanhas/c1/historia/nota')).toBe(screenOf('/campanhas/c1'));
    expect(screenOf('/fichas')).not.toBe(screenOf('/fichas/f1'));
  });

  it('navega sem animar quando não há suporte', () => {
    expect(nav('/fichas')).toHaveBeenCalledOnce();
  });

  it('com as animações desligadas, só navega', () => {
    Object.assign(document, { startViewTransition: start });
    setMotion(false);
    expect(nav('/fichas')).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  it('o retrato do cartão aberto leva o nome da transição e o devolve no fim', async () => {
    Object.assign(document, { startViewTransition: start });
    document.body.innerHTML =
      '<main><a data-ficha="f1"><i data-retrato></i></a><a data-ficha="f2"><i data-retrato></i></a></main>';
    const [first, second] = [...document.querySelectorAll<HTMLElement>('[data-retrato]')];
    const names = () =>
      [first, second].map((e) => e?.style.getPropertyValue('view-transition-name'));
    start.mockImplementationOnce((update) => {
      expect(names()).toEqual(['', 'retrato']);
      const done = update();
      return { ready: done, finished: done };
    });
    expect(nav('/fichas/f2')).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(names()).toEqual(['', '']));
    await vi.waitFor(() => expect(document.documentElement.dataset.troca).toBeUndefined());
  });
});
