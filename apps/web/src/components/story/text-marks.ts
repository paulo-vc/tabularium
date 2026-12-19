export type TextMark = 'titulo' | 'negrito' | 'italico' | 'destaque' | 'lista' | 'tarefa';

const AROUND = { negrito: '**', italico: '*', destaque: '==' } as const;
const BEFORE = { titulo: '## ', lista: '- ', tarefa: '- [ ] ' } as const;

/**
 * Formata o trecho selecionado: negrito, itálico e destaque em volta dele; título, lista e tarefa
 * no começo das linhas. Repetir desfaz. @returns o texto e a nova seleção.
 */
export function applyMark(
  text: string,
  from: number,
  to: number,
  mark: TextMark,
): { text: string; from: number; to: number } {
  if (mark === 'negrito' || mark === 'italico' || mark === 'destaque') {
    const around = AROUND[mark];
    const size = around.length;
    const before = text.slice(0, from);
    const chosen = text.slice(from, to);
    const after = text.slice(to);
    const stars = /\*+$/.exec(before)?.[0].length ?? 0;
    // `**` também termina em `*`: itálico só está posto com 1 ou 3 asteriscos.
    const marked = {
      negrito: stars >= 2,
      italico: stars % 2 === 1,
      destaque: before.endsWith('=='),
    }[mark];
    if (marked && after.startsWith(around)) {
      return {
        text: before.slice(0, -size) + chosen + after.slice(size),
        from: from - size,
        to: to - size,
      };
    }
    return {
      text: before + around + chosen + around + after,
      from: from + size,
      to: to + size,
    };
  }
  const prefix = BEFORE[mark];
  const start = text.lastIndexOf('\n', from - 1) + 1;
  const nextBreak = text.indexOf('\n', to);
  const end = nextBreak < 0 ? text.length : nextBreak;
  const lines = text.slice(start, end).split('\n');
  // Uma tarefa também começa com "- ": pedir lista só tira a caixa dela.
  const isTask = (line: string) => /^- \[[ xX]\] /.test(line);
  const marked = lines.every(
    (line) => line.startsWith(prefix) && !(mark === 'lista' && isTask(line)),
  );
  const next = lines
    .map((line) =>
      marked ? line.slice(prefix.length) : prefix + line.replace(/^(#+|- \[[ xX]\]|-) /, ''),
    )
    .join('\n');
  const cursor = start + next.length;
  return {
    text: text.slice(0, start) + next + text.slice(end),
    from: from === to ? cursor : start,
    to: cursor,
  };
}
