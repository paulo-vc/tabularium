// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SegundaOrdem } from './App';
import { arte, lePacote, nomeDaArte, poePacote } from './arte';
import { sorteia } from './dados-mesa';
import { cheio, doTexto, emTexto, leveza } from './guarda';
import { capaDe } from './capa';
import { poeR, useR } from './Rascunho';
import { lerMesa, vazia, type F } from './tipos';
import { abreLoja, loja } from './loja';
import { OFI } from './oficiais';
import { duas } from './teste';
import { vultoDe } from './vulto';

const FOTO = 'data:image/webp;base64,AAAA';
const MENOR = 'data:image/webp;base64,CCCC';
const RETRATO = 'data:image/webp;base64,BBBB';
/** Uma imagem que falta é o mesmo que nenhuma. */
const semAlt = (v: unknown): unknown =>
  JSON.parse(
    JSON.stringify(v, (k, q: unknown) => ((k === 'u' && q === '') || k === 'alt' ? undefined : q)),
  );
const PRONTAS = OFI.flatMap((g) => g.l);

afterEach(() => poePacote({}));

describe('guardar a ficha em texto', () => {
  it('as 18 prontas voltam iguais', () => {
    expect(PRONTAS).toHaveLength(18);
    for (const f of PRONTAS) {
      const { pv, pvM, pd, pdM, imp, impM } = f;
      const volta = doTexto(emTexto(f), '', { pv, pvM, pd, pdM, imp, impM });
      // O que é nome de grupo da lista não faz parte da ficha.
      expect(semAlt({ ...volta, ori: '' }), f.nome).toEqual(semAlt({ ...f, ori: '' }));
    }
  });

  it('a imagem da pessoa vai no retrato, e a do pacote só pelo nome', () => {
    poePacote({ alan: FOTO });
    const f = PRONTAS[0];
    const propria = emTexto({ ...f, img: { ...f.img, u: RETRATO } });
    expect(propria).not.toContain(RETRATO);
    expect(doTexto(propria, MENOR, {})?.img.u).toBe(MENOR);
    const doPacote = emTexto({ ...f, img: { ...f.img, u: FOTO } });
    expect(doPacote).toContain('arte:alan');
    expect(doTexto(doPacote, '', {})?.img.u).toBe(FOTO);
    poePacote({});
    expect(doTexto(doPacote, MENOR, {})?.img.u).toBe(MENOR);
  });

  it('quem não tem as imagens guarda a ficha sem apagar as artes', () => {
    const imagens = { alan: FOTO, item: MENOR };
    poePacote(imagens);
    const f = PRONTAS[0];
    const it0 = { id: 'x', n: 'Faca', e: 1, x: '', u: MENOR } as (typeof f)['it'][number];
    const comArte = emTexto({
      ...f,
      it: [it0],
      img: { ...f.img, u: FOTO, alt: { u: MENOR, w: 1, h: 1 } },
    });
    poePacote({});
    for (const retrato of ['', RETRATO]) {
      const lida = doTexto(comArte, retrato, {});
      if (!lida || lida.t !== 'a') throw new Error('não leu');
      const salva = emTexto({ ...lida, nome: 'Outro' }, comArte);
      expect(JSON.parse(salva)).toMatchObject({
        nome: 'Outro',
        it: [{ u: 'arte:item' }],
        img: { u: 'arte:alan', alt: { u: 'arte:item' } },
      });
    }
  });

  it('texto vazio ou pela metade não vira ficha', () => {
    expect(doTexto('', '', {})).toBeNull();
    expect(doTexto('{"t":"a","no', '', {})).toBeNull();
    expect(doTexto('3', '', {})).toBeNull();
  });
});

describe('arquivo de imagens', () => {
  it('aceita só imagens, e só deste arquivo', () => {
    const texto = JSON.stringify({
      app: 'segunda-ordem',
      arte: { alan: FOTO, ruim: 'https://exemplo.com/a.png', 'NOME!': FOTO },
    });
    expect(lePacote(texto)).toEqual({ alan: FOTO });
    expect(lePacote('{"app":"outra","arte":{"alan":"x"}}')).toBeNull();
    expect(lePacote('oi')).toBeNull();
  });

  it('troca a imagem pelo nome e o nome pela imagem', () => {
    poePacote({ alan: FOTO });
    expect(arte('alan')).toBe(FOTO);
    expect(nomeDaArte(FOTO)).toBe('alan');
    const guardado = leveza([{ u: FOTO, v: RETRATO }]);
    expect(guardado).toEqual([{ u: 'arte:alan', v: RETRATO }]);
    expect(cheio(guardado)).toEqual([{ u: FOTO, v: RETRATO }]);
  });

  it('sem ele, há uma silhueta para pessoa e outra para criatura', () => {
    expect(vultoDe('heitor')[0]).toBeTruthy();
    expect(vultoDe('monstro')[0]).toBeTruthy();
    expect(vultoDe('monstro')[0]).not.toBe(vultoDe('heitor')[0]);
  });
});

it('o dano do crítico soma os dois maiores dados', () => {
  expect(duas({ v: [6, 6, 2] } as Parameters<typeof duas>[0])).toBe(12);
  expect(duas({ v: [2, 8, 8] } as Parameters<typeof duas>[0])).toBe(16);
});

it('o dado cai em todas as faces, e em nenhuma outra', () => {
  const faces = new Set(Array.from({ length: 400 }, () => sorteia(6)));
  expect([...faces].sort()).toEqual([1, 2, 3, 4, 5, 6]);
});

it('a loja avisa cada mudança a quem guarda', () => {
  const avisos: [string, string | null][] = [];
  abreLoja([['a', '1']], (chave, valor) => avisos.push([chave, valor]));
  expect(loja.getItem('a')).toBe('1');
  loja.setItem('b', '2');
  loja.removeItem('a');
  expect(loja.length).toBe(1);
  expect(avisos).toEqual([
    ['b', '2'],
    ['a', null],
  ]);
});

it('cada ficha tem o próprio rascunho', () => {
  const nada = () => undefined;
  const { result, rerender } = renderHook(() => useR());
  abreLoja([], nada);
  act(() => poeR({ f: { ...vazia('Executor'), nome: 'Zeca' }, k: 'kra', p: 2 }));
  expect(result.current?.f.nome).toBe('Zeca');
  const doZeca = loja.getItem('op2:rasc') ?? '';
  abreLoja([], nada);
  rerender();
  expect(result.current).toBeNull();
  abreLoja([['op2:rasc', doZeca]], nada);
  rerender();
  expect(result.current).toMatchObject({ p: 2, f: { nome: 'Zeca' } });
});

describe('a capa na lista de fichas', () => {
  const capa = (vis: object, resto: object = {}) => capaDe(JSON.stringify({ ...resto, vis }));
  it('usa a cor e a letra que a pessoa escolheu', () => {
    expect(capa({ l: 6, cor: '#1f7dff' })).toMatchObject({
      cor: '#1f7dff',
      letra: 'Shippori Mincho',
      tinge: true,
    });
    expect(capa({ l: 6, fn: 'cin' }).letra).toBe('Cinzel');
  });
  it('sem cor escolhida, vale a do tema ou a do perfil', () => {
    expect(capa({ l: 7 })).toMatchObject({ cor: '#c89250', tinge: false });
    expect(capa({ l: 1 }, { perf: 'Analista' }).cor).not.toBe(capa({ l: 1 }).cor);
  });
  it('o cenário fica com as cores dele', () => {
    const rua = capa({ l: 1, cen: 'rua', cor: '#1f7dff' });
    expect(rua.tinge).toBe(false);
    expect(rua.fundo).not.toBe(capa({ l: 1 }).fundo);
  });
  it('ficha em branco ou estragada tem a capa comum', () => {
    const comum = capaDe('');
    expect(comum.fundo).toBeTruthy();
    for (const ruim of ['{', 'null', '{"vis":{"l":99,"cen":"toString","fn":"constructor"}}'])
      expect(capaDe(ruim)).toEqual(comum);
    expect(capa({ l: 1, cor: 'red;}', bg: 'https://fora.example/x.png' })).toEqual(comum);
  });
});

describe('a rodada na coluna do combate', () => {
  const FICHA = '7f0b7d0e-3c1b-4f59-9a50-0d8f3b1c2a44';
  const abre = (f: F) =>
    createElement(SegundaOrdem, {
      ponte: { modo: 'mestre', curta: true, mesa: [{ id: FICHA, f }] },
    });
  const guardada = () => lerMesa(JSON.parse(loja.getItem('op2:mesa') ?? 'null'));
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.stubGlobal('scrollTo', () => {});
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: () => Promise.resolve([]), ready: Promise.resolve() },
    });
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('põe a mesa na cena, passa de fase e zera quem agiu na rodada seguinte', () => {
    abreLoja([], () => {});
    render(abre(PRONTAS[0]));
    fireEvent.click(screen.getByRole('button', { name: `Pôr ${PRONTAS[0].nome}` }));
    expect(screen.queryByRole('button', { name: `Pôr ${PRONTAS[0].nome}` })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /falta agir/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Passar para: à distância/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Passar para: corpo a corpo/ }));
    expect(guardada()).toMatchObject({ rod: 1, fase: 2, pt: [{ ok: true }] });
    fireEvent.click(screen.getByRole('button', { name: 'Fechar a rodada' }));
    // A ligação com a ficha da mesa continua inteira depois de guardar.
    expect(guardada()).toMatchObject({
      rod: 2,
      fase: 0,
      pt: [{ ok: false, fid: `mesa:${FICHA}` }],
    });
  });

  it('segue os PV da ficha, e quem caiu continua na lista', () => {
    abreLoja([], () => {});
    const { rerender } = render(abre(PRONTAS[0]));
    fireEvent.click(screen.getByRole('button', { name: `Pôr ${PRONTAS[0].nome}` }));
    rerender(abre({ ...PRONTAS[0], pv: 0 }));
    expect(screen.getByText('Fora de combate')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Tirar ${PRONTAS[0].nome}` }));
    expect(guardada().pt).toEqual([]);
  });
});
