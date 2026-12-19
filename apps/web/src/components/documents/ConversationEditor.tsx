import {
  DOCUMENT_BODY_LIMIT,
  formatConversation,
  parseConversation,
  type ConversationMessage,
} from '@tabula/domain';
import { ArrowLeftRightIcon, PlusIcon, XIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Row extends ConversationMessage {
  key: string;
}

const newRow = (message: ConversationMessage): Row => ({ ...message, key: crypto.randomUUID() });
const EMPTY: ConversationMessage = { text: '', mine: false };

/**
 * As mensagens do modelo de celular, uma por linha: à esquerda as do contato, à direita as de
 * quem tem o aparelho. Enter passa para a próxima; colar várias linhas cria várias mensagens.
 */
export function ConversationEditor({
  body,
  onChange,
}: {
  body: string;
  onChange: (body: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>(() => {
    const messages = parseConversation(body);
    return (messages.length > 0 ? messages : [EMPTY]).map(newRow);
  });
  // A linha recém-criada recebe o cursor quando aparecer.
  const [focus, setFocus] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (focus) list.current?.querySelector<HTMLInputElement>(`[data-linha="${focus}"]`)?.focus();
  }, [focus]);

  const apply = (next: Row[], focused?: string) => {
    const text = formatConversation(next);
    if (text.length > DOCUMENT_BODY_LIMIT) return;
    setRows(next);
    if (focused) setFocus(focused);
    onChange(text);
  };
  const change = (key: string, changes: Partial<ConversationMessage>) =>
    apply(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  const insert = (after: number, messages: readonly ConversationMessage[]) => {
    const added = messages.map(newRow);
    apply([...rows.slice(0, after + 1), ...added, ...rows.slice(after + 1)], added.at(-1)?.key);
  };
  const remove = (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    if (next.length === 0) next.push(newRow(EMPTY));
    apply(next, next[Math.max(0, index - 1)]?.key);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-medium">Mensagens</legend>
      <ul ref={list} className="space-y-1.5">
        {rows.map((row, index) => (
          <li key={row.key} className={cn('flex items-center gap-1', row.mine ? 'pl-8' : 'pr-8')}>
            <Input
              data-linha={row.key}
              aria-label={`Mensagem ${index + 1}, ${row.mine ? 'de quem tem o celular' : 'do contato'}`}
              value={row.text}
              autoComplete="off"
              enterKeyHint="next"
              className={cn('min-w-0 flex-1', row.mine && 'bg-accent dark:bg-accent')}
              onChange={(event) => change(row.key, { text: event.target.value })}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Enter') {
                  event.preventDefault();
                  insert(index, [{ text: '', mine: row.mine }]);
                } else if (event.key === 'Backspace' && !row.text && rows.length > 1) {
                  event.preventDefault();
                  remove(index);
                }
              }}
              onPaste={(event) => {
                const pasted = event.clipboardData.getData('text');
                if (!pasted.trim().includes('\n')) return;
                event.preventDefault();
                insert(index, parseConversation(pasted));
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label={`Trocar o lado da mensagem ${index + 1}`}
              title={row.mine ? 'Passar para o contato' : 'Passar para quem tem o celular'}
              onClick={() => change(row.key, { mine: !row.mine })}
            >
              <ArrowLeftRightIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label={`Apagar a mensagem ${index + 1}`}
              onClick={() => remove(index)}
            >
              <XIcon />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={() => insert(rows.length - 1, [{ text: '', mine: !rows.at(-1)?.mine }])}
      >
        <PlusIcon /> Mensagem
      </Button>
    </fieldset>
  );
}
