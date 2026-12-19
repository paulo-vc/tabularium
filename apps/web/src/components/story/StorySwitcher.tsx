import {
  foldText,
  notesInColumn,
  storyTitleProblem,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import { BookTextIcon, PlusIcon, type LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { campaignPath } from '@/lib/campaign-path';
import { cn } from '@/lib/utils';
import { storyKind } from './story-kinds';

const SHOWN = 12;

interface Choice {
  key: string;
  label: string;
  detail?: string | undefined;
  icon: LucideIcon;
  run: () => void | Promise<void>;
}

/** Busca rápida (Ctrl+O): vai a uma nota ou capítulo pelo nome, ou cria a nota que falta. */
export function StorySwitcher({
  campaignId,
  notes,
  outline,
  onClose,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  outline: StoryOutline;
  onClose: () => void;
}) {
  const { story } = useServices();
  const [, navigate] = useLocation();
  const base = useId();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(0);

  const wanted = foldText(query.trim());
  const go = (part: 'escrever' | 'capitulo', id: string) => {
    navigate(campaignPath(campaignId, 'historia', part, id));
    onClose();
  };
  const choices: Choice[] = [
    // Sem nada escrito, as mexidas por último.
    ...(wanted
      ? notes.filter((note) => foldText(note.title).includes(wanted))
      : [...notes].sort((a, b) => b.updatedAt - a.updatedAt)
    ).map((note) => ({
      key: note.id,
      label: note.title,
      detail: note.category,
      icon: storyKind(note.category).icon,
      run: () => go('escrever', note.id),
    })),
    ...outline.chapters
      .filter((chapter) => wanted && foldText(chapter.name).includes(wanted))
      .map((chapter) => ({
        key: chapter.id,
        label: chapter.name,
        detail: `Capítulo, ${notesInColumn(notes, chapter.id, 'chapter').length} notas`,
        icon: BookTextIcon,
        run: () => go('capitulo', chapter.id),
      })),
  ]
    .sort((a, b) =>
      wanted
        ? Number(foldText(b.label).startsWith(wanted)) -
          Number(foldText(a.label).startsWith(wanted))
        : 0,
    )
    .slice(0, SHOWN);
  if (wanted && !storyTitleProblem(notes, query)) {
    choices.push({
      key: 'criar',
      label: `Criar "${query.trim()}"`,
      icon: PlusIcon,
      run: async () => {
        const created = await story.create(campaignId, { title: query.trim() });
        if (created.ok) go('escrever', created.value.id);
        else toast.error('Não foi possível criar a nota', { description: created.error.message });
      },
    });
  }
  const current = Math.min(picked, choices.length - 1);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="top-[15dvh] translate-y-0 gap-2 p-2 sm:max-w-lg"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Ir para uma nota</DialogTitle>
          <DialogDescription>Busca pelo nome das notas e dos capítulos</DialogDescription>
        </DialogHeader>
        <Input
          role="combobox"
          aria-label="Nome da nota"
          aria-expanded={choices.length > 0}
          aria-controls={`${base}-lista`}
          aria-activedescendant={choices[current] ? `${base}-${current}` : undefined}
          placeholder="Nome da nota…"
          autoComplete="off"
          maxLength={100}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPicked(0);
          }}
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (step && choices.length > 0) {
              event.preventDefault();
              setPicked((current + step + choices.length) % choices.length);
            } else if (event.key === 'Enter') {
              event.preventDefault();
              void choices[current]?.run();
            }
          }}
        />
        <ul
          id={`${base}-lista`}
          role="listbox"
          aria-label="Notas"
          className="max-h-[50dvh] overflow-y-auto"
        >
          {choices.map(({ key, label, detail, icon: Icon, run }, index) => (
            <li
              key={key}
              id={`${base}-${index}`}
              role="option"
              aria-selected={index === current}
              className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm pointer-coarse:py-3',
                index === current && 'bg-accent',
              )}
              onPointerMove={() => setPicked(index)}
              onClick={() => void run()}
            >
              <Icon aria-hidden className="text-muted-foreground size-4 shrink-0" />
              <span className="truncate">{label}</span>
              {detail && (
                <span className="text-muted-foreground ml-auto shrink-0 text-xs">{detail}</span>
              )}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
