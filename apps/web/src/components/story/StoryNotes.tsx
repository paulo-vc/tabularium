import { codexByCategory, searchCodex, type StoryColumn, type StoryNote } from '@tabula/domain';
import { ArrowLeftIcon, NotebookPenIcon, PlusIcon, SearchIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { StoryNoteView } from './StoryNoteView';

/** As notas do Mestre: a lista por tipo, com busca, e a nota aberta ao lado. */
export function StoryNotes({
  campaignId,
  notes,
  columns,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  columns: readonly StoryColumn[];
}) {
  const { story } = useServices();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<{ id: string; writing: boolean } | null>(null);
  const groups = useMemo(() => codexByCategory(searchCodex(notes, query)), [notes, query]);
  // Em telas largas, sempre há uma nota aberta (a primeira da lista, de início).
  const shown = open ? notes.find((note) => note.id === open.id) : groups[0]?.pages[0];

  const create = async () => {
    const created = await story.create(campaignId);
    if (created.ok) setOpen({ id: created.value.id, writing: true });
    else toast.error('Não foi possível criar a nota', { description: created.error.message });
  };

  if (notes.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-12 text-center text-sm">
        <NotebookPenIcon className="size-6" />
        <p>Nenhuma nota ainda.</p>
        <p className="max-w-sm">
          Uma por cena, pessoa ou lugar. Uma nota pode levar a outra com [[Nome da nota]]. Só você
          vê.
        </p>
        <Button size="sm" onClick={() => void create()}>
          <PlusIcon /> Nova nota
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Notas da história" className={cn('space-y-3', open && 'max-md:hidden')}>
        <Button size="sm" className="w-full" onClick={() => void create()}>
          <PlusIcon /> Nova nota
        </Button>
        <div className="relative">
          <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            type="search"
            aria-label="Buscar nas notas"
            placeholder="Buscar nas notas"
            value={query}
            className="pl-8"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        {groups.length === 0 && (
          <p className="text-muted-foreground text-sm">Nada encontrado para "{query}".</p>
        )}
        {groups.map((group) => (
          <section key={group.category} className="space-y-1">
            <h3 className="text-muted-foreground px-2 text-xs font-medium tracking-wide uppercase">
              {group.category}
            </h3>
            <ul>
              {group.pages.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    aria-current={shown?.id === note.id ? 'page' : undefined}
                    className={cn(
                      'hover:bg-accent w-full truncate rounded-md px-2 py-1.5 text-left text-sm pointer-coarse:py-2.5',
                      shown?.id === note.id && 'md:bg-accent md:font-medium',
                    )}
                    onClick={() => setOpen({ id: note.id, writing: false })}
                  >
                    {note.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      {shown && (
        <article
          aria-label={shown.title}
          className={cn(
            'min-w-0 self-start rounded-lg border p-4 sm:p-5',
            !open && 'max-md:hidden',
          )}
        >
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground mb-3 flex items-center gap-1 text-sm md:hidden"
            onClick={() => setOpen(null)}
          >
            <ArrowLeftIcon className="size-4" /> Todas as notas
          </button>
          <StoryNoteView
            key={shown.id}
            campaignId={campaignId}
            note={shown}
            notes={notes}
            columns={columns}
            writing={open?.writing ?? false}
            onWriting={(writing) => setOpen({ id: shown.id, writing })}
            onOpen={(id, writing = false) => setOpen({ id, writing })}
            onDeleted={() => setOpen(null)}
          />
        </article>
      )}
    </div>
  );
}
