import { wordCount } from '@tabula/domain';
import {
  BoldIcon,
  HeadingIcon,
  HighlighterIcon,
  ItalicIcon,
  Link2Icon,
  ListIcon,
  ListTodoIcon,
  MegaphoneIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { CALLOUTS } from '@/components/codex/callouts';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { StoryEditorHandle } from './editor/StoryEditor';
import type { TextMark } from './text-marks';

const MARKS: { kind: TextMark; label: string; icon: LucideIcon }[] = [
  { kind: 'titulo', label: 'Subtítulo', icon: HeadingIcon },
  { kind: 'negrito', label: 'Negrito', icon: BoldIcon },
  { kind: 'italico', label: 'Itálico', icon: ItalicIcon },
  { kind: 'destaque', label: 'Destaque', icon: HighlighterIcon },
  { kind: 'lista', label: 'Lista', icon: ListIcon },
  { kind: 'tarefa', label: 'Tarefa', icon: ListTodoIcon },
];

/** Os botões de formatação do editor das notas, e quantas palavras o texto tem. */
export function FormatToolbar({
  editor,
  body,
  children,
}: {
  editor: RefObject<StoryEditorHandle | null>;
  body: string;
  /** Outros botões, depois dos de formatação. */
  children?: ReactNode;
}) {
  const words = wordCount(body);
  return (
    <div
      role="toolbar"
      aria-label="Formatação"
      className="bg-background sticky top-14 z-[5] -mx-1 flex items-center gap-0.5 overflow-x-auto border-b px-1 py-1 [scrollbar-width:none] md:top-0 in-data-[slot=dialog-content]:top-0 in-data-[slot=dialog-content]:bg-popover [&>*]:shrink-0"
    >
      {MARKS.map(({ kind, label, icon }) => (
        <Tool key={kind} label={label} icon={icon} onClick={() => editor.current?.mark(kind)} />
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" aria-label="Quadro" title="Quadro">
            <MegaphoneIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-52" onCloseAutoFocus={(event) => event.preventDefault()}>
          {CALLOUTS.map(({ type, label, icon: Icon }) => {
            const block = `> [!${type}]\n> `;
            return (
              <DropdownMenuItem
                key={type}
                onSelect={() => editor.current?.insertBlock(block, block.length)}
              >
                <Icon /> {label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button size="sm" variant="ghost" onClick={() => editor.current?.startLink()}>
        <Link2Icon /> Ligar
      </Button>
      {children}
      <span className="text-muted-foreground ml-auto pr-1 pl-3 font-mono text-xs @max-md:hidden">
        {words === 1 ? '1 palavra' : `${words} palavras`}
      </span>
    </div>
  );
}

export function Tool({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <Button size="icon-sm" variant="ghost" aria-label={label} title={label} onClick={onClick}>
      <Icon />
    </Button>
  );
}
