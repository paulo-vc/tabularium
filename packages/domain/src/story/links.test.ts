import { describe, expect, it } from 'vitest';
import { parseCodexText, parseInline, scanInline } from '../codex/schema';
import {
  countStoryTags,
  hasStoryTag,
  linkStoryMention,
  searchStory,
  storyCitations,
  storyExcerpt,
  storyGraph,
  storyHeadings,
  storyMentions,
  storyTags,
} from './links';
import type { StoryNote } from './schema';

const note = (title: string, body = '', more: Partial<StoryNote> = {}): StoryNote => ({
  id: title.toLowerCase().replace(/\W/g, '-'),
  title,
  body,
  createdAt: 1,
  updatedAt: 1,
  ...more,
});

describe('formatação das notas', () => {
  it('lê riscado, destaque, código e tags, e deixa contas e marcas soltas como texto', () => {
    expect(parseInline('~~não~~ ==sim== `1d6` #culto/lider')).toEqual([
      { kind: 'riscado', children: [{ kind: 'texto', text: 'não' }] },
      { kind: 'texto', text: ' ' },
      { kind: 'destaque', children: [{ kind: 'texto', text: 'sim' }] },
      { kind: 'texto', text: ' ' },
      { kind: 'codigo', text: '1d6' },
      { kind: 'texto', text: ' ' },
      { kind: 'tag', name: 'culto/lider' },
    ]);
    for (const plain of ['a == b == c', 'sala #3', 'cor#azul', '~~aberto', '**', '****']) {
      expect(parseInline(plain)).toEqual([{ kind: 'texto', text: plain }]);
    }
  });

  it('diz onde cada trecho está na linha', () => {
    const line = 'Ver **[[Marta|ela]]** já';
    const [, bold] = scanInline(line);
    expect(bold).toMatchObject({ kind: 'negrito', from: 4, to: 21 });
    const link = bold && 'children' in bold ? bold.children[0] : undefined;
    expect(link).toMatchObject({ kind: 'link', title: 'Marta', label: 'ela' });
    expect(link?.kind === 'link' && line.slice(link.labelFrom, link.to)).toBe('ela]]');
  });

  it('lê tarefas com recuo, quadros, linha e página embutida', () => {
    const blocks = parseCodexText(
      '- [ ] Achar a chave\n  - [x] Falar com Marta\n- solto\n---\n> [!Segredo] Só meu\n> Ela mente.\n\n![[A capela]]',
    );
    expect(blocks.map((block) => block.kind)).toEqual(['lista', 'linha', 'quadro', 'pagina']);
    expect(blocks[0]).toMatchObject({ depths: [0, 1, 0], checks: [false, true, null] });
    expect(blocks[2]).toMatchObject({ type: 'segredo', title: [{ text: 'Só meu' }] });
    expect(blocks[3]).toEqual({ kind: 'pagina', title: 'A capela' });
  });
});

describe('tags e busca', () => {
  const notes = [
    note('A capela', 'Sino quebrado. #culto #Pista'),
    note('Dona Marta', '**Líder** do #culto/lider.\n\nGuarda a chave da capela.'),
    note('O túnel', '# Entrada'),
  ];

  it('junta as tags sem diferenciar maiúsculas e filtra pela de fora', () => {
    expect(storyTags('#a e #A e **#b**')).toEqual(['a', 'b']);
    expect(countStoryTags(notes)).toEqual([
      { tag: 'culto', count: 1 },
      { tag: 'culto/lider', count: 1 },
      { tag: 'Pista', count: 1 },
    ]);
    expect(notes.map((n) => hasStoryTag(n, 'culto'))).toEqual([true, true, false]);
  });

  it('busca com trecho, título primeiro, e combina com a tag', () => {
    expect(searchStory(notes, 'capela')).toEqual([
      { note: notes[0] },
      { note: notes[1], excerpt: 'Guarda a chave da capela.' },
    ]);
    expect(searchStory(notes, '#culto lider').map((m) => m.note.title)).toEqual(['Dona Marta']);
    expect(searchStory(notes, '#nada')).toEqual([]);
  });
});

describe('resumo do cartão', () => {
  it('mostra o texto sem as marcas nem linhas vazias', () => {
    expect(storyExcerpt('> [!pista]\n> O **mapa** sumiu.\n\n- [ ] Voltar', 100)).toBe(
      'O mapa sumiu.\nVoltar',
    );
  });
});

describe('ligações entre as notas', () => {
  const marta = note('Dona Marta', 'Zeladora.');
  const notes = [
    marta,
    note('A capela', '## Quem\n- Guardada por [[Dona Marta|ela]].'),
    note('O bilhete', 'Assinado: dona marta, 1973.'),
    note('Outra', 'A madona martane não conta. [[Dona Marta]] já está ligada.'),
  ];

  it('mostra quem cita, com o trecho, e quem só menciona', () => {
    expect(storyCitations(notes, marta).map((p) => [p.note.title, p.excerpt])).toEqual([
      ['A capela', 'Guardada por ela.'],
      ['Outra', 'A madona martane não conta. Dona Marta já está ligada.'],
    ]);
    expect(storyMentions(notes, marta).map((p) => p.note.title)).toEqual(['O bilhete']);
  });

  it('liga a menção sem mudar o que está escrito', () => {
    expect(linkStoryMention('Assinado: dona marta, 1973.', 'Dona Marta')).toBe(
      'Assinado: [[Dona Marta|dona marta]], 1973.',
    );
    expect(linkStoryMention('Ação no Dique: São Jorge.', 'São Jorge')).toBe(
      'Ação no Dique: [[São Jorge]].',
    );
    expect(linkStoryMention('Nada aqui.', 'Dona Marta')).toBe('Nada aqui.');
  });

  it('monta o grafo com fios, notas que faltam e tags, sem repetir ligações', () => {
    const a = note('A', '[[B]] e [[b]] e [[Falta]] #x', { threads: [{ to: 'b' }] });
    const graph = storyGraph([a, note('B', '[[A]] #X')], { tags: true });
    expect(graph.nodes.map((n) => [n.title, n.kind, n.degree])).toEqual([
      ['A', 'nota', 3],
      ['B', 'nota', 2],
      ['Falta', 'falta', 1],
      ['#x', 'tag', 2],
    ]);
    expect(graph.edges).toHaveLength(4);
    expect(storyGraph([a]).nodes.map((n) => n.kind)).toEqual(['nota', 'falta', 'falta']);
  });

  it('acha os títulos do texto, com a linha', () => {
    expect(storyHeadings('# Um\ntexto\n## **Dois**\n#tag')).toEqual([
      { level: 1, text: 'Um', line: 0 },
      { level: 2, text: 'Dois', line: 2 },
    ]);
  });
});
