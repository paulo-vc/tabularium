import {
  findCodexPage,
  inlineText,
  parseInline,
  scanInline,
  type CodexToken,
} from '../codex/schema';
import { linkedTitles, type StoryNote } from './schema';

/**
 * O que as notas da história dizem umas das outras, tirado só do texto: tags, citações, menções
 * sem ligação, títulos e o grafo. Nada disto é gravado.
 */

/** Sem acentos e maiúsculas, com o mesmo tamanho: as posições valem no texto original. */
export const foldText = (text: string): string =>
  [...text.normalize('NFC')]
    .map((char) => {
      const plain = (char.normalize('NFD')[0] ?? char).toLowerCase();
      return plain.length === char.length ? plain : char;
    })
    .join('');

/** A linha sem a marca do começo (título, lista, tarefa, citação). */
const LINE_MARK =
  /^\s*(?:#{1,3}\s+|>\s?(?:\[![\p{L}-]+\]\s*)?|(?:[-*]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s+)?)/u;
/** Uma linha como se lê, sem marcas de formatação. */
const plainLine = (line: string): string =>
  inlineText(parseInline(line.replace(/^\s*!(?=\[\[)/, '').replace(LINE_MARK, ''))).trim();

/** O começo de um texto, sem os títulos e as marcas: para mostrar num cartão. */
export const storyExcerpt = (body: string, size = 160): string =>
  body
    .split('\n')
    .filter(
      (line) =>
        line.trim() && !/^#{1,3}\s/.test(line) && !/^\s*(?:\|[\s:|-]+\||-{3,})\s*$/.test(line),
    )
    .map(plainLine)
    // Só a marca (o começo de um quadro sem título): nada a mostrar.
    .filter(Boolean)
    .join('\n')
    .slice(0, size);

/** Um pedaço do texto em volta da posição `at`, em palavras inteiras. */
function around(text: string, at: number, size = 110): string {
  if (text.length <= size) return text;
  const start = Math.max(0, Math.min(at - Math.floor(size / 3), text.length - size));
  const cut = text.slice(start, start + size);
  const head = start > 0 ? `…${cut.replace(/^\S*\s/, '')}` : cut;
  return start + size < text.length ? `${head.replace(/\s\S*$/, '')}…` : head;
}

// ---------- Tags ----------

/** As #tags de um texto, uma vez cada, na ordem. */
export function storyTags(body: string): string[] {
  const found = new Map<string, string>();
  const visit = (tokens: readonly CodexToken[]) => {
    for (const token of tokens) {
      if (token.kind === 'tag' && !found.has(foldText(token.name))) {
        found.set(foldText(token.name), token.name);
      } else if ('children' in token) visit(token.children);
    }
  };
  if (body.includes('#')) for (const line of body.split('\n')) visit(scanInline(line));
  return [...found.values()];
}

/** Todas as tags das notas e em quantas cada uma está, em ordem alfabética. */
export function countStoryTags(notes: readonly StoryNote[]): { tag: string; count: number }[] {
  const tags = new Map<string, { tag: string; count: number }>();
  for (const note of notes) {
    for (const tag of storyTags(note.body)) {
      const known = tags.get(foldText(tag));
      if (known) known.count++;
      else tags.set(foldText(tag), { tag, count: 1 });
    }
  }
  return [...tags.values()].sort((a, b) => a.tag.localeCompare(b.tag, 'pt-BR'));
}

/** A nota tem esta tag, ou uma dentro dela (`#culto` vale para `#culto/lider`). */
export const hasStoryTag = (note: StoryNote, tag: string): boolean =>
  storyTags(note.body).some((own) => `${foldText(own)}/`.startsWith(`${foldText(tag)}/`));

// ---------- Busca ----------

export interface StoryMatch {
  note: StoryNote;
  /** O trecho onde o termo aparece, se não for no título. */
  excerpt?: string;
}

/**
 * Busca no título, no tipo e no texto, com todos os termos; `#tag` filtra pela tag. As notas com o
 * termo no título vêm antes.
 */
export function searchStory(notes: readonly StoryNote[], query: string): StoryMatch[] {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const tags = words.filter((word) => /^#./.test(word)).map((word) => word.slice(1));
  const terms = words.filter((word) => !word.startsWith('#')).map(foldText);
  const matches = notes.flatMap((note): (StoryMatch & { inTitle: boolean })[] => {
    if (!tags.every((tag) => hasStoryTag(note, tag))) return [];
    const title = foldText(note.title);
    const everywhere = `${title}\n${foldText(note.category ?? '')}\n${foldText(note.body)}`;
    if (!terms.every((term) => everywhere.includes(term))) return [];
    const missing = terms.find((term) => !title.includes(term));
    if (missing === undefined) return [{ note, inTitle: terms.length > 0 }];
    const line = note.body
      .split('\n')
      .map(plainLine)
      .find((text) => foldText(text).includes(missing));
    return [
      {
        note,
        inTitle: false,
        ...(line ? { excerpt: around(line, foldText(line).indexOf(missing)) } : {}),
      },
    ];
  });
  return matches
    .sort((a, b) => Number(b.inTitle) - Number(a.inTitle))
    .map(({ inTitle: _, ...match }) => match);
}

// ---------- Títulos dentro da nota ----------

export interface StoryHeading {
  level: number;
  text: string;
  /** A linha do texto, a partir de 0. */
  line: number;
}

/** Os títulos de um texto, para o sumário. */
export const storyHeadings = (body: string): StoryHeading[] =>
  body.split('\n').flatMap((line, index) => {
    const heading = /^(#{1,3})\s+(.*\S)/.exec(line);
    return heading ? [{ level: heading[1]?.length ?? 1, text: plainLine(line), line: index }] : [];
  });

// ---------- Citações e menções ----------

/** Um lugar de outra nota que fala desta. */
export interface StoryPassage {
  note: StoryNote;
  excerpt: string;
}

/** As notas que citam esta com `[[Título]]`, com o trecho de cada uma. */
export function storyCitations(notes: readonly StoryNote[], target: StoryNote): StoryPassage[] {
  const title = foldText(target.title);
  const cites = (text: string) => linkedTitles(text).some((linked) => foldText(linked) === title);
  return notes.flatMap((note) => {
    if (note.id === target.id || !cites(note.body)) return [];
    const line = note.body.split('\n').find(cites) ?? '';
    return [{ note, excerpt: around(plainLine(line), 0, 160) }];
  });
}

/** Onde o título aparece escrito sem ligação, como palavra inteira. */
function mentionAt(body: string, title: string): number {
  const wanted = foldText(title);
  if (wanted.length < 3) return -1;
  // O que já está dentro de uma ligação não conta; o tamanho não muda.
  const text = foldText(body).replace(/\[\[[^\]]*\]\]/g, (link) => ' '.repeat(link.length));
  const word = /[\p{L}\p{N}]/u;
  for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + 1)) {
    if (!word.test(text[at - 1] ?? '') && !word.test(text[at + wanted.length] ?? '')) return at;
  }
  return -1;
}

/** As notas que escrevem o título desta sem ligar a ela. */
export function storyMentions(notes: readonly StoryNote[], target: StoryNote): StoryPassage[] {
  return notes.flatMap((note) => {
    if (note.id === target.id) return [];
    const body = note.body.normalize('NFC');
    const at = mentionAt(body, target.title);
    if (at < 0) return [];
    const start = body.lastIndexOf('\n', at - 1) + 1;
    const end = body.indexOf('\n', at);
    const line = plainLine(body.slice(start, end < 0 ? undefined : end));
    return [
      {
        note,
        excerpt: around(line, Math.max(0, foldText(line).indexOf(foldText(target.title))), 160),
      },
    ];
  });
}

/** Liga a primeira menção a um título, mantendo o jeito como foi escrita. */
export function linkStoryMention(body: string, title: string): string {
  const text = body.normalize('NFC');
  const at = mentionAt(text, title);
  if (at < 0) return body;
  const written = text.slice(at, at + title.length);
  const link = written === title ? `[[${title}]]` : `[[${title}|${written}]]`;
  return text.slice(0, at) + link + text.slice(at + title.length);
}

// ---------- Grafo ----------

export interface StoryGraphNode {
  id: string;
  title: string;
  /** `falta`: citada, mas ainda não escrita. */
  kind: 'nota' | 'falta' | 'tag';
  category?: string | undefined;
  /** Quantas ligações chegam ou saem. */
  degree: number;
}
export interface StoryGraph {
  nodes: StoryGraphNode[];
  edges: { from: string; to: string }[];
}

/** As notas e tudo o que as liga: citações do texto, fios do canvas e, com `tags`, as tags. */
export function storyGraph(
  notes: readonly StoryNote[],
  { tags = false }: { tags?: boolean } = {},
): StoryGraph {
  const nodes = new Map<string, StoryGraphNode>(
    notes.map((note) => [
      note.id,
      { id: note.id, title: note.title, kind: 'nota', category: note.category, degree: 0 },
    ]),
  );
  const edges = new Map<string, { from: string; to: string }>();
  const join = (from: string, node: Omit<StoryGraphNode, 'degree'>) => {
    const key = [from, node.id].sort().join(' ');
    if (from === node.id || edges.has(key)) return;
    if (!nodes.has(node.id)) nodes.set(node.id, { ...node, degree: 0 });
    edges.set(key, { from, to: node.id });
    for (const id of [from, node.id]) {
      const end = nodes.get(id);
      if (end) end.degree++;
    }
  };
  for (const note of notes) {
    for (const title of linkedTitles(note.body)) {
      const target = findCodexPage(notes, title);
      if (target) join(note.id, { id: target.id, title: target.title, kind: 'nota' });
      else join(note.id, { id: `falta:${foldText(title)}`, title, kind: 'falta' });
    }
    for (const thread of note.threads ?? []) {
      const target = notes.find((other) => other.id === thread.to);
      if (target) join(note.id, { id: target.id, title: target.title, kind: 'nota' });
    }
    if (tags) {
      for (const tag of storyTags(note.body)) {
        join(note.id, { id: `tag:${foldText(tag)}`, title: `#${tag}`, kind: 'tag' });
      }
    }
  }
  return { nodes: [...nodes.values()], edges: [...edges.values()] };
}
