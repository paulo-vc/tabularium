import {
  closestCenter,
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  codexByCategory,
  notesInColumn,
  type Issue,
  type Result,
  type StoryChapter,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import { EllipsisVerticalIcon, PlusIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { NameInput } from './NameInput';
import { storyKind } from './story-kinds';

/** O que está aberto ao lado do índice. */
export type StoryPage =
  { kind: 'nota'; id: string; writing: boolean } | { kind: 'capitulo'; id: string };

const LOOSE = 'capitulo:';
const dropId = (chapterId: string) => `${LOOSE}${chapterId}`;

/** A linha debaixo do dedo; senão, o capítulo; fora do índice, o que estiver mais perto. */
const collision: CollisionDetection = (args) => {
  const under = pointerWithin(args);
  const rows = under.filter(({ id }) => !String(id).startsWith(LOOSE));
  return rows.length > 0 ? rows : under.length > 0 ? under : closestCenter(args);
};

/**
 * Índice da história: os capítulos com as notas na ordem e, embaixo, as notas fora deles, por
 * tipo. As notas são arrastadas de um lugar para outro.
 */
export function StoryIndex({
  campaignId,
  notes,
  outline,
  current,
  onOpen,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  outline: StoryOutline;
  current: StoryPage | null;
  onOpen: (page: StoryPage) => void;
}) {
  const { story } = useServices();
  const { chapters } = outline;
  const [adding, setAdding] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const loose = notes.filter((n) => !chapters.some((c) => c.id === n.chapter?.column));

  const sensors = useSensors(
    // Uma pequena distância antes de arrastar mantém os cliques funcionando.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // No toque, segurar um instante: deslizar o dedo continua rolando a tela.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDraggingId(null);
    if (!over || over.id === active.id) return;
    const overId = String(over.id);
    const chapter =
      chapters.find((c) => dropId(c.id) === overId)?.id ??
      (overId === LOOSE ? null : notes.find((n) => n.id === overId)?.chapter?.column) ??
      null;
    const index = chapter
      ? notesInColumn(notes, chapter, 'chapter').findIndex((n) => n.id === overId)
      : -1;
    void story.moveToChapter(campaignId, String(active.id), chapter, index < 0 ? undefined : index);
  };

  const report = async (change: Promise<Result<unknown, Issue>>) => {
    const result = await change;
    if (!result.ok) {
      toast.error('Não foi possível mudar os capítulos', { description: result.error.message });
    }
    return result.ok;
  };

  const row = (note: StoryNote, siblings?: readonly StoryNote[]) => (
    <NoteRow
      key={note.id}
      note={note}
      siblings={siblings}
      chapters={chapters}
      current={current?.kind === 'nota' && current.id === note.id}
      onOpen={() => onOpen({ kind: 'nota', id: note.id, writing: false })}
      onMove={(chapter, index) => void story.moveToChapter(campaignId, note.id, chapter, index)}
    />
  );
  const dragging = notes.find((n) => n.id === draggingId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={({ active }) => setDraggingId(String(active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDraggingId(null)}
    >
      <div className="space-y-4">
        {chapters.map((chapter, position) => (
          <Chapter
            key={chapter.id}
            chapter={chapter}
            notes={notesInColumn(notes, chapter.id, 'chapter')}
            first={position === 0}
            last={position === chapters.length - 1}
            current={current?.kind === 'capitulo' && current.id === chapter.id}
            onOpen={() => onOpen({ kind: 'capitulo', id: chapter.id })}
            onAdd={(title) =>
              report(story.create(campaignId, { title, category: 'Cena', chapter: chapter.id }))
            }
            onRename={(name) => report(story.renameChapter(campaignId, chapter.id, name))}
            onShift={(step) => void report(story.moveChapter(campaignId, chapter.id, step))}
            onDelete={() => void report(story.deleteChapter(campaignId, chapter.id))}
            row={row}
          />
        ))}
        {adding ? (
          <NameInput
            label="Nome do capítulo"
            maxLength={100}
            onSave={(name) => report(story.addChapter(campaignId, name))}
            onClose={() => setAdding(false)}
          />
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground w-full justify-start"
            aria-label="Novo capítulo"
            onClick={() => setAdding(true)}
          >
            <PlusIcon /> Capítulo
          </Button>
        )}
        {(loose.length > 0 || dragging) && (
          <Loose divided={chapters.length > 0}>
            {codexByCategory(loose).map((group) => (
              <section key={group.category} className="space-y-0.5">
                <h3 className="text-muted-foreground px-2 text-xs font-medium tracking-wide uppercase">
                  {group.category}
                </h3>
                <ul>{group.pages.map((note) => row(note))}</ul>
              </section>
            ))}
          </Loose>
        )}
      </div>
      <DragOverlay>
        {dragging && (
          <div className="bg-popover cursor-grabbing truncate rounded-md border px-3 py-1.5 text-sm shadow-lg">
            {dragging.title}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

/** As notas que não estão em nenhum capítulo. */
function Loose({ divided, children }: { divided: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: LOOSE });
  return (
    <section
      ref={setNodeRef}
      aria-label="Fora dos capítulos"
      className={cn(
        'min-h-12 space-y-3 rounded-md',
        divided && 'border-t pt-4',
        isOver && 'bg-accent/50',
      )}
    >
      {children}
    </section>
  );
}

function Chapter({
  chapter,
  notes,
  first,
  last,
  current,
  onOpen,
  onAdd,
  onRename,
  onShift,
  onDelete,
  row,
}: {
  chapter: StoryChapter;
  notes: readonly StoryNote[];
  first: boolean;
  last: boolean;
  current: boolean;
  onOpen: () => void;
  onAdd: (title: string) => Promise<boolean>;
  onRename: (name: string) => Promise<boolean>;
  onShift: (step: -1 | 1) => void;
  onDelete: () => void;
  row: (note: StoryNote, siblings: readonly StoryNote[]) => ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dropId(chapter.id) });
  const [editing, setEditing] = useState<'nome' | 'cena' | null>(null);
  return (
    <section
      ref={setNodeRef}
      aria-label={chapter.name}
      className={cn('rounded-md', isOver && 'bg-accent/50')}
    >
      {editing === 'nome' ? (
        <NameInput
          label="Nome do capítulo"
          initial={chapter.name}
          maxLength={100}
          onSave={onRename}
          onClose={() => setEditing(null)}
        />
      ) : (
        <div className="flex items-center">
          <button
            type="button"
            aria-current={current ? 'page' : undefined}
            title="Ler o capítulo inteiro"
            className={cn(
              'font-heading hover:bg-accent min-w-0 flex-1 rounded-md px-2 py-1 text-left text-lg leading-tight font-semibold tracking-wide wrap-anywhere pointer-coarse:py-2',
              current && 'md:bg-accent',
            )}
            onClick={onOpen}
          >
            {chapter.name}
          </button>
          <Button
            size="icon-sm"
            variant="ghost"
            className="text-muted-foreground"
            aria-label={`Nova cena em ${chapter.name}`}
            title="Nova cena"
            onClick={() => setEditing('cena')}
          >
            <PlusIcon />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={`Opções do capítulo ${chapter.name}`}
              >
                <EllipsisVerticalIcon />
              </Button>
            </DropdownMenuTrigger>
            {/* O foco fica com o campo do nome, se ele abrir. */}
            <DropdownMenuContent
              align="end"
              className="w-60"
              onCloseAutoFocus={(event) => event.preventDefault()}
            >
              <DropdownMenuItem onSelect={() => setEditing('nome')}>Renomear</DropdownMenuItem>
              <DropdownMenuItem disabled={first} onSelect={() => onShift(-1)}>
                Mover para cima
              </DropdownMenuItem>
              <DropdownMenuItem disabled={last} onSelect={() => onShift(1)}>
                Mover para baixo
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                {notes.length > 0 ? 'Apagar capítulo (as notas ficam)' : 'Apagar capítulo'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      <SortableContext items={notes.map((note) => note.id)} strategy={verticalListSortingStrategy}>
        <ul aria-label={`Cenas de ${chapter.name}`} className="ml-2 border-l pl-1.5">
          {notes.map((note) => row(note, notes))}
        </ul>
      </SortableContext>
      {editing === 'cena' && (
        <div className="mt-1 ml-2 pl-1.5">
          <NameInput
            label="Título da cena"
            maxLength={100}
            keepOpen
            onSave={onAdd}
            onClose={() => setEditing(null)}
          />
        </div>
      )}
    </section>
  );
}

function NoteRow({
  note,
  siblings,
  chapters,
  current,
  onOpen,
  onMove,
}: {
  note: StoryNote;
  /** As notas do capítulo dela, na ordem; sem isto, está fora dos capítulos. */
  siblings?: readonly StoryNote[] | undefined;
  chapters: readonly StoryChapter[];
  current: boolean;
  onOpen: () => void;
  onMove: (chapter: string | null, index?: number) => void;
}) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
  });
  const { icon: Icon } = storyKind(note.category);
  const chapter = siblings && note.chapter?.column;
  const index = siblings?.findIndex((n) => n.id === note.id) ?? -1;
  const others = chapters.filter((c) => c.id !== chapter);
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'group/nota hover:bg-accent flex items-center rounded-md select-none',
        current && 'md:bg-accent md:font-medium',
        isDragging && 'opacity-40',
      )}
    >
      <button
        type="button"
        aria-current={current ? 'page' : undefined}
        className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-sm pointer-coarse:py-2.5"
        onClick={onOpen}
        {...listeners}
      >
        <Icon className="text-muted-foreground size-3.5 shrink-0" />
        <span className="truncate">{note.title}</span>
      </button>
      {/* O que o arrasto faz, também pelo menu (teclado e leitor de tela). */}
      {chapters.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="icon-sm"
              variant="ghost"
              className="text-muted-foreground shrink-0 opacity-0 group-focus-within/nota:opacity-100 group-hover/nota:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100"
              aria-label={`Mover ${note.title}`}
            >
              <EllipsisVerticalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-80 w-60">
            {chapter && siblings && (
              <>
                <DropdownMenuItem
                  disabled={index === 0}
                  onSelect={() => onMove(chapter, index - 1)}
                >
                  Subir
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={index === siblings.length - 1}
                  onSelect={() => onMove(chapter, index + 1)}
                >
                  Descer
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            {others.map((other) => (
              <DropdownMenuItem key={other.id} onSelect={() => onMove(other.id)}>
                <span className="truncate">Para {other.name}</span>
              </DropdownMenuItem>
            ))}
            {chapter && (
              <DropdownMenuItem onSelect={() => onMove(null)}>Tirar do capítulo</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}
