import { describe, expect, it } from 'vitest';
import {
  linkedTitles,
  moveStoryNote,
  notesInColumn,
  notesLinkingTo,
  renameLinks,
  storyTitleProblem,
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
