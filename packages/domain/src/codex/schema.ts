import { z } from 'zod';
import { IdSchema, LabelSchema } from '../schema/primitives';

/** Páginas que um códice pode ter. */
export const CODEX_PAGE_LIMIT = 200;
/** Tamanho do texto de uma página. O sistema inteiro ainda tem de caber numa mensagem da sessão. */
export const CODEX_BODY_LIMIT = 20_000;

/**
 * Página do códice do sistema: o que o autor quer que a mesa consulte (habilidades, regras,
 * itens, magias, condições…). O texto usa uma formatação simples (ver `parseCodexText`).
 * `gmOnly` esconde a página de quem não mestra o sistema; não é segredo de verdade: quem
 * abre o arquivo do sistema vê tudo.
 */
export const CodexPageSchema = z.object({
  id: IdSchema,
  title: LabelSchema,
  /** Agrupa as páginas na lista (ex.: "Habilidades", "Regras"). Sem categoria, ficam em "Geral". */
  category: z.string().trim().max(40).optional(),
  body: z.string().max(CODEX_BODY_LIMIT),
  gmOnly: z.boolean().optional(),
});
export type CodexPage = z.infer<typeof CodexPageSchema>;

/** Categoria das páginas sem categoria. */
export const CODEX_DEFAULT_CATEGORY = 'Geral';

/** Páginas agrupadas por categoria, na ordem em que cada categoria aparece primeiro. */
export function codexByCategory<T extends CodexPage>(
  pages: readonly T[],
): { category: string; pages: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const page of pages) {
    const category = page.category?.trim() || CODEX_DEFAULT_CATEGORY;
    const group = groups.get(category);
    if (group) group.push(page);
    else groups.set(category, [page]);
  }
  return [...groups].map(([category, items]) => ({ category, pages: items }));
}

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Busca no título, na categoria e no texto, ignorando acentos e maiúsculas. */
export function searchCodex<T extends CodexPage>(pages: readonly T[], query: string): T[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...pages];
  return pages.filter((page) => {
    const haystack = normalize(`${page.title} ${page.category ?? ''} ${page.body}`);
    return terms.every((term) => haystack.includes(term));
  });
}

/** Dois títulos são o mesmo, sem diferenciar acentos e maiúsculas. */
export const sameTitle = (a: string, b: string): boolean =>
  normalize(a.trim()) === normalize(b.trim());

/** A página com esse título (para os links `[[Título]]`), sem diferenciar acentos e maiúsculas. */
export function findCodexPage<T extends CodexPage>(
  pages: readonly T[],
  title: string,
): T | undefined {
  return pages.find((page) => sameTitle(page.title, title));
}

/**
 * Condições que o sistema descreve no códice (páginas da categoria "Condições"): viram as
 * sugestões ao marcar condições no combate, e cada uma abre a própria página.
 */
export function codexConditions(pages: readonly CodexPage[]): string[] {
  return pages
    .filter((page) => !page.gmOnly && normalize(page.category ?? '').trim() === 'condicoes')
    .map((page) => page.title.trim());
}

// ---------- Texto ----------

/** As marcas que envolvem um trecho: `**negrito**`, `*itálico*`, `~~riscado~~` e `==destaque==`. */
export type CodexWrap = 'negrito' | 'italico' | 'riscado' | 'destaque';

/** Trecho de uma linha: texto, texto com uma marca em volta, `código`, #tag ou link. */
export type CodexInline =
  | { kind: 'texto'; text: string }
  | { kind: CodexWrap; children: CodexInline[] }
  | { kind: 'codigo'; text: string }
  | { kind: 'tag'; name: string }
  | { kind: 'link'; title: string; label: string };

export type CodexBlock =
  | { kind: 'titulo'; level: 1 | 2 | 3; content: CodexInline[] }
  | { kind: 'paragrafo'; lines: CodexInline[][] }
  | {
      kind: 'lista';
      ordered: boolean;
      items: CodexInline[][];
      /** Quanto cada item está recuado (0: no começo da linha). */
      depths: number[];
      /** Em cada item, se é uma tarefa e se está feita; `null`: item comum. */
      checks: (boolean | null)[];
    }
  | { kind: 'tabela'; header: CodexInline[][]; rows: CodexInline[][][] }
  | { kind: 'citacao'; lines: CodexInline[][] }
  /** `> [!tipo] Título`: um quadro com ícone (leia, segredo, perigo…). */
  | { kind: 'quadro'; type: string; title: CodexInline[]; lines: CodexInline[][] }
  | { kind: 'linha' }
  /** `![[Página]]`: o texto de outra página, ali mesmo. */
  | { kind: 'pagina'; title: string };

/** Uma linha de separação: `---`. */
export const CODEX_RULE = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
/** Outra página mostrada ali: `![[Página]]`, sozinha na linha. */
export const CODEX_EMBED = /^\s*!\[\[([^\]|]{1,100})(?:\|[^\]]{1,100})?\]\]\s*$/;
/** O começo de um quadro: `> [!segredo] Título`. */
export const CODEX_CALLOUT = /^\s*>\s?\[!([\p{L}-]{1,20})\]\s*(.*)$/u;
/** Quantos níveis um item de lista está recuado, pelos espaços antes dele. */
export const codexDepth = (indent: string): number =>
  Math.min(4, Math.floor(indent.replace(/\t/g, '  ').length / 2));

/**
 * Formatação do códice, de propósito pequena (cabe na ajuda do editor):
 * - `# Título`, `## Subtítulo`, `### Menor`;
 * - `- item` (ou `* item`), `1. item` e `- [ ] tarefa`, com recuo de dois espaços para subitens;
 * - tabelas com `| a | b |` (a segunda linha, `|---|---|`, separa o cabeçalho);
 * - `> citação` (para destacar um trecho) e `> [!segredo] Título` (um quadro com ícone);
 * - `---` (uma linha) e `![[Outra página]]` sozinho (mostra o texto dela ali);
 * - `**negrito**`, `*itálico*`, `~~riscado~~`, `==destaque==`, `#tag` e `[[Outra página]]` (ou
 *   `[[Outra página|texto]]`);
 * - linha em branco separa parágrafos.
 * O resultado vira elementos da interface, nunca HTML: o texto vem de arquivos de terceiros.
 */
export function parseCodexText(text: string): CodexBlock[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const blocks: CodexBlock[] = [];
  let index = 0;
  const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
  const isSeparator = (line: string) => /^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(line);
  const bullet = /^(\s*)[-*]\s+(.*)$/;
  const numbered = /^(\s*)\d{1,3}[.)]\s+(.*)$/;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (line.trim() === '') {
      index++;
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const level = (heading[1]?.length ?? 1) as 1 | 2 | 3;
      blocks.push({ kind: 'titulo', level, content: parseInline(heading[2] ?? '') });
      index++;
      continue;
    }
    if (CODEX_RULE.test(line)) {
      blocks.push({ kind: 'linha' });
      index++;
      continue;
    }
    const embed = CODEX_EMBED.exec(line);
    if (embed) {
      blocks.push({ kind: 'pagina', title: (embed[1] ?? '').trim() });
      index++;
      continue;
    }
    if (isTableRow(line) && isSeparator(lines[index + 1] ?? '')) {
      const header = cells(line);
      const rows: CodexInline[][][] = [];
      index += 2;
      while (index < lines.length && isTableRow(lines[index] ?? '')) {
        const row = cells(lines[index] ?? '');
        // Cada linha com o número de colunas do cabeçalho.
        rows.push(header.map((_, column) => row[column] ?? []));
        index++;
      }
      blocks.push({ kind: 'tabela', header, rows });
      continue;
    }
    const list = bullet.test(line) ? bullet : numbered.test(line) ? numbered : null;
    if (list) {
      const items: CodexInline[][] = [];
      const depths: number[] = [];
      const checks: (boolean | null)[] = [];
      while (index < lines.length) {
        const current = lines[index] ?? '';
        const match = CODEX_RULE.test(current) ? null : list.exec(current);
        if (!match) break;
        const task = /^\[([ xX])\]\s+(.*)$/.exec(match[2] ?? '');
        items.push(parseInline(task?.[2] ?? match[2] ?? ''));
        depths.push(codexDepth(match[1] ?? ''));
        checks.push(task ? task[1] !== ' ' : null);
        index++;
      }
      blocks.push({ kind: 'lista', ordered: list === numbered, items, depths, checks });
      continue;
    }
    if (/^\s*>/.test(line)) {
      const callout = CODEX_CALLOUT.exec(line);
      if (callout) index++;
      const quoted: CodexInline[][] = [];
      while (index < lines.length && /^\s*>/.test(lines[index] ?? '')) {
        quoted.push(parseInline((lines[index] ?? '').replace(/^\s*>\s?/, '')));
        index++;
      }
      blocks.push(
        callout
          ? {
              kind: 'quadro',
              type: normalize(callout[1] ?? ''),
              title: parseInline((callout[2] ?? '').trim()),
              lines: quoted,
            }
          : { kind: 'citacao', lines: quoted },
      );
      continue;
    }
    // Parágrafo: até a linha em branco ou o começo de outro bloco.
    const paragraph: CodexInline[][] = [];
    while (index < lines.length) {
      const current = lines[index] ?? '';
      if (
        current.trim() === '' ||
        /^#{1,3}\s/.test(current) ||
        bullet.test(current) ||
        numbered.test(current) ||
        /^\s*>/.test(current) ||
        CODEX_RULE.test(current) ||
        CODEX_EMBED.test(current) ||
        (isTableRow(current) && isSeparator(lines[index + 1] ?? ''))
      ) {
        break;
      }
      paragraph.push(parseInline(current.trim()));
      index++;
    }
    blocks.push({ kind: 'paragrafo', lines: paragraph });
  }
  return blocks;
}

function cells(row: string): CodexInline[][] {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => parseInline(cell.trim()));
}

/** Um trecho e onde ele está na linha, com as marcas. O editor das notas usa as posições. */
export type CodexToken = { from: number; to: number } & (
  | { kind: 'texto' | 'codigo' }
  | { kind: CodexWrap; size: number; children: CodexToken[] }
  | { kind: 'tag'; name: string }
  | { kind: 'link'; title: string; label: string; labelFrom: number }
);

const PAIRS = [
  ['**', 'negrito'],
  ['~~', 'riscado'],
  ['==', 'destaque'],
] as const;
const TAG = /^#(\p{L}[\p{L}\p{N}_/-]{0,39})/u;

/** Os trechos de uma linha, de `from` a `to`. Marcas sem par ficam como texto. */
export function scanInline(text: string, from = 0, to = text.length): CodexToken[] {
  const result: CodexToken[] = [];
  let plain = from;
  let index = from;
  const add = (token: CodexToken) => {
    if (index > plain) result.push({ kind: 'texto', from: plain, to: index });
    result.push(token);
    index = token.to;
    plain = index;
  };
  /** Onde fecha uma marca aberta em `index`, se fechar dentro do trecho. */
  const closing = (mark: string, start: number) => {
    const end = text.indexOf(mark, start);
    return end > start && end + mark.length <= to ? end : -1;
  };
  while (index < to) {
    const rest = text.slice(index, to);
    const link = /^\[\[([^\]|]{1,100})(?:\|([^\]]{1,100}))?\]\]/.exec(rest);
    if (link) {
      const title = (link[1] ?? '').trim();
      add({
        kind: 'link',
        from: index,
        to: index + link[0].length,
        title,
        label: (link[2] ?? title).trim(),
        labelFrom: index + 2 + (link[2] === undefined ? 0 : (link[1] ?? '').length + 1),
      });
      continue;
    }
    const pair = PAIRS.find(([mark]) => rest.startsWith(mark));
    if (pair) {
      const [mark, kind] = pair;
      const start = index + 2;
      const end = closing(mark, start);
      // "a == b == c" não é destaque: fora do negrito, a marca encosta no texto.
      const tight =
        kind === 'negrito' || (/\S/.test(text[start] ?? '') && /\S/.test(text[end - 1] ?? ''));
      if (end >= 0 && tight) {
        add({ kind, from: index, to: end + 2, size: 2, children: scanInline(text, start, end) });
        continue;
      }
    }
    const mark = rest[0] ?? '';
    if (mark === '`') {
      const end = closing(mark, index + 1);
      if (end >= 0) {
        add({ kind: 'codigo', from: index, to: end + 1 });
        continue;
      }
    }
    const before = text[index - 1] ?? ' ';
    if (mark === '#' && (index === from || /[\s(]/.test(before))) {
      const name = TAG.exec(rest)?.[1]?.replace(/[/-]+$/, '');
      if (name) {
        add({ kind: 'tag', from: index, to: index + 1 + name.length, name });
        continue;
      }
    }
    if ((mark === '*' || mark === '_') && rest[1] !== mark && !/\s/.test(rest[1] ?? ' ')) {
      const end = closing(mark, index + 1);
      // `_` no meio de palavras (nomes_assim) não é itálico; nem "2 * 3" (espaço junto da marca).
      const wordBefore = mark === '_' && /\w/.test(before);
      if (end >= 0 && !wordBefore && !/\s/.test(text[end - 1] ?? '')) {
        add({
          kind: 'italico',
          from: index,
          to: end + 1,
          size: 1,
          children: scanInline(text, index + 1, end),
        });
        continue;
      }
    }
    index++;
  }
  if (to > plain) result.push({ kind: 'texto', from: plain, to });
  return result;
}

/** Trechos de uma linha. Marcas sem par ficam como texto. */
export function parseInline(text: string): CodexInline[] {
  const read = (tokens: CodexToken[]): CodexInline[] =>
    tokens.map((token) => {
      switch (token.kind) {
        case 'texto':
          return { kind: 'texto', text: text.slice(token.from, token.to) };
        case 'codigo':
          return { kind: 'codigo', text: text.slice(token.from + 1, token.to - 1) };
        case 'tag':
          return { kind: 'tag', name: token.name };
        case 'link':
          return { kind: 'link', title: token.title, label: token.label };
        default:
          return { kind: token.kind, children: read(token.children) };
      }
    });
  return read(scanInline(text));
}

/** O texto de um trecho, sem as marcas. */
export const inlineText = (parts: readonly CodexInline[]): string =>
  parts
    .map((part) => {
      switch (part.kind) {
        case 'texto':
        case 'codigo':
          return part.text;
        case 'tag':
          return `#${part.name}`;
        case 'link':
          return part.label;
        default:
          return inlineText(part.children);
      }
    })
    .join('');
