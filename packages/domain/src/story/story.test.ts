import { describe, expect, it } from 'vitest';
import {
  linkedTitles,
  moveStoryNote,
  notesInColumn,
  notesLinkingTo,
  renameLinks,
  setStoryThread,
  storyCanvasLinks,
  storyTitleProblem,
  wordCount,
  type StoryNote,
} from './schema';

const note = (id: string, place?: [string, number], body = ''): StoryNote => ({
  id,
  title: `Nota ${id}`,
  body,
  ...(place ? { place: { column: place[0], order: place[1] } } : {}),
  createdAt: 1,
  updatedAt: 1,
});

/** Aplica o movimento e devolve os cartões de cada coluna. */
function after(notes: StoryNote[], ...move: [string, string | null, number?]) {
  const changed = moveStoryNote(notes, ...move);
  const next = notes.map((n) => changed.find((c) => c.id === n.id) ?? n);
  const ids = (column: string) =>
    notesInColumn(next, column)
      .map((n) => n.id)
      .join('');
  return [ids('x'), ids('y')];
}

describe('quadro da história', () => {
  const notes = [
    note('a', ['x', 0]),
    note('b', ['x', 1]),
    note('c', ['x', 2]),
    note('d', ['y', 0]),
  ];

  it('move dentro da coluna e entre colunas, na posição pedida', () => {
    expect(after(notes, 'a', 'x', 2)).toEqual(['bca', 'd']);
    expect(after(notes, 'c', 'x', 0)).toEqual(['cab', 'd']);
    expect(after(notes, 'b', 'y', 0)).toEqual(['ac', 'bd']);
    expect(after(notes, 'b', 'y')).toEqual(['ac', 'db']);
    expect(after([...notes, note('e')], 'e', 'y')).toEqual(['abc', 'de']);
  });

  it('tira do quadro sem apagar a nota', () => {
    expect(after(notes, 'b', null)).toEqual(['ac', 'd']);
    expect(moveStoryNote(notes, 'b', null)[0]).not.toHaveProperty('place');
  });

  it('só devolve o que mudou', () => {
    expect(moveStoryNote(notes, 'a', 'x', 0)).toEqual([]);
    expect(moveStoryNote(notes, 'some', 'x', 0)).toEqual([]);
    expect(moveStoryNote(notes, 'c', 'x', 1).map((n) => n.id)).toEqual(['c', 'b']);
  });
});

describe('capítulos', () => {
  it('a nota muda de capítulo sem sair da coluna do quadro', () => {
    const notes = [
      { ...note('a', ['x', 0]), chapter: { column: 'c1', order: 0 } },
      { ...note('b'), chapter: { column: 'c2', order: 0 } },
    ];
    const changed = moveStoryNote(notes, 'a', 'c2', 0, 'chapter');
    expect(notesInColumn(changed, 'c2', 'chapter').map((n) => n.id)).toEqual(['a', 'b']);
    expect(changed[0]?.place).toEqual({ column: 'x', order: 0 });
    expect(moveStoryNote(notes, 'a', null, undefined, 'chapter')[0]).not.toHaveProperty('chapter');
  });

  it('conta as palavras sem as marcas de formatação', () => {
    expect(wordCount('# A chegada\n- **Dona Marta** abre a porta-balcão.\n')).toBe(7);
    expect(wordCount(' \n')).toBe(0);
    expect(wordCount('- [x] Separar o mapa')).toBe(3);
  });
});

describe('canvas', () => {
  const pinned = (id: string, body = ''): StoryNote => ({
    ...note(id, undefined, body),
    spot: { x: 0, y: 0 },
  });

  it('mostra os fios e, sem repetir o par, as ligações do texto', () => {
    const a = { ...pinned('a', 'Ver [[Nota b]] e [[Nota c]].'), threads: [{ to: 'b' }] };
    const c = pinned('c', 'Volta para [[Nota a]].');
    expect(storyCanvasLinks([a, pinned('b'), c])).toEqual([
      { from: 'a', to: 'b', label: undefined, kind: 'fio' },
      { from: 'a', to: 'c', kind: 'texto' },
    ]);
  });

  it('não mostra fio para nota apagada ou fora do canvas', () => {
    const a = { ...pinned('a'), threads: [{ to: 'b' }, { to: 'sumiu' }] };
    expect(storyCanvasLinks([a, note('b')])).toEqual([]);
  });

  it('põe, escreve e tira um fio, seja qual for a ponta', () => {
    const notes = [pinned('a'), pinned('b')];
    const [linked] = setStoryThread(notes, 'a', 'b', {});
    expect(linked?.threads).toEqual([{ to: 'b' }]);
    const withThread = [linked as StoryNote, pinned('b')];
    const [named] = setStoryThread(withThread, 'b', 'a', { label: ' irmãos ' });
    expect(named).toMatchObject({ id: 'a', threads: [{ to: 'b', label: 'irmãos' }] });
    const [cut] = setStoryThread(withThread, 'b', 'a', null);
    expect(cut).not.toHaveProperty('threads');
    expect(setStoryThread(notes, 'a', 'a', {})).toEqual([]);
    expect(setStoryThread(notes, 'a', 'sumiu', {})).toEqual([]);
  });
});

describe('ligações entre notas', () => {
  it('acha os títulos citados e quem cita uma nota, sem diferenciar acentos', () => {
    expect(linkedTitles('Ver [[A capela]] e [[Dona Marta|ela]], não [isto].')).toEqual([
      'A capela',
      'Dona Marta',
    ]);
    const target = { ...note('a'), title: 'Estação' };
    const citing = note('b', undefined, 'Fica perto da [[estacao]].');
    expect(notesLinkingTo([target, citing, note('c')], target)).toEqual([citing]);
  });

  it('acompanha a troca de título e mantém o texto próprio da ligação', () => {
    expect(renameLinks('[[marta]], [[Marta|a velha]] e [[Martha]]', 'Marta', 'Dona $& Marta')).toBe(
      '[[Dona $& Marta]], [[Dona $& Marta|a velha]] e [[Martha]]',
    );
  });

  it('recusa título vazio, repetido ou que quebraria a ligação', () => {
    const notes = [note('a')];
    expect(storyTitleProblem(notes, ' ')).toMatch(/Dê um título/);
    expect(storyTitleProblem(notes, 'nota A')).toMatch(/Já existe/);
    expect(storyTitleProblem(notes, 'nota A', 'a')).toBeNull();
    expect(storyTitleProblem(notes, 'x]]')).toMatch(/não pode ter/);
  });
});
