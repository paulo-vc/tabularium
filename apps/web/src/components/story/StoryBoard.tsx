import {
  closestCorners,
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
  type DragOverEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  findCodexPage,
  moveStoryNote,
  notesInColumn,
  STORY_COLUMN_LIMIT,
  type Issue,
  type Result,
  type StoryColumn,
  type StoryNote,
} from '@tabula/domain';
import { EllipsisVerticalIcon, PlusIcon } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { StoryNoteView } from './StoryNoteView';

const dropId = (columnId: string) => `coluna:${columnId}`;

/** O cartão debaixo do dedo; senão, a coluna; fora do quadro, o que estiver mais perto. */
const collision: CollisionDetection = (args) => {
  const under = pointerWithin(args);
  const cards = under.filter(({ id }) => !String(id).startsWith('coluna:'));
  return cards.length > 0 ? cards : under.length > 0 ? under : closestCorners(args);
};

const withChanges = (notes: readonly StoryNote[], changed: readonly StoryNote[]) =>
  notes.map((note) => changed.find((c) => c.id === note.id) ?? note);

/** Quadro da história: colunas com cartões. Cada cartão é uma nota e abre ela. */
export function StoryBoard({
  campaignId,
  notes,
  columns,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  columns: readonly StoryColumn[];
}) {
  const { story } = useServices();
  const [open, setOpen] = useState<{ id: string; writing: boolean } | null>(null);
  const [adding, setAdding] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  // Como fica o quadro durante o arrasto, e até o banco devolver a mudança.
  const [preview, setPreview] = useState<{
    of: readonly StoryNote[];
    notes: readonly StoryNote[];
  } | null>(null);
  const shown = preview?.of === notes ? preview.notes : notes;

  const sensors = useSensors(
    // Uma pequena distância antes de arrastar mantém os cliques funcionando.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // No toque, segurar um instante: deslizar o dedo continua rolando a tela.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  /** Coluna e posição apontadas pelo arrasto. */
  const target = ({ active, over }: DragOverEvent | DragEndEvent) => {
    if (!over) return null;
    const id = String(active.id);
    const overId = String(over.id);
    const column =
      columns.find((c) => dropId(c.id) === overId)?.id ??
      shown.find((n) => n.id === overId)?.place?.column;
    if (column === undefined) return null;
    const index = notesInColumn(shown, column).findIndex((n) => n.id === overId);
    return { id, column, index: index < 0 ? Infinity : index };
  };

  const onDragOver = (event: DragOverEvent) => {
    const to = target(event);
    // Dentro da mesma coluna, a própria lista abre o espaço.
    if (!to || shown.find((n) => n.id === to.id)?.place?.column === to.column) return;
    const changed = moveStoryNote(shown, to.id, to.column, to.index);
    setPreview({ of: notes, notes: withChanges(shown, changed) });
  };
  const onDragEnd = (event: DragEndEvent) => {
    setDraggingId(null);
    const to = target(event);
    if (!to) {
      setPreview(null);
      return;
    }
    const placed = withChanges(shown, moveStoryNote(shown, to.id, to.column, to.index));
    const index = notesInColumn(placed, to.column).findIndex((n) => n.id === to.id);
    setPreview({ of: notes, notes: placed });
    void story.move(campaignId, to.id, to.column, index);
  };

  const report = async (change: Promise<Result<unknown, Issue>>) => {
    const result = await change;
    if (!result.ok) {
      toast.error('Não foi possível mudar o quadro', { description: result.error.message });
    }
    return result.ok;
  };

  const offBoard = notes.filter((n) => !columns.some((c) => c.id === n.place?.column));
  /** Cartão novo. Com o título de uma nota fora do quadro, traz ela para a coluna. */
  const addCard = async (column: string, title: string) => {
    const existing = findCodexPage(offBoard, title);
    if (!existing) return report(story.create(campaignId, { title, column }));
    await story.move(campaignId, existing.id, column);
    return true;
  };

  const dragging = shown.find((n) => n.id === draggingId);
  const opened = open ? notes.find((n) => n.id === open.id) : undefined;

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={({ active }) => setDraggingId(String(active.id))}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setDraggingId(null);
          setPreview(null);
        }}
      >
        <div
          role="group"
          aria-label="Quadro da história"
          className={cn(
            'flex items-start gap-3 overflow-x-auto pb-2',
            // Encaixar nas colunas atrapalharia a rolagem automática do arrasto.
            !draggingId && 'max-sm:snap-x max-sm:snap-mandatory',
          )}
        >
          {columns.map((column, position) => (
            <Column
              key={column.id}
              column={column}
              cards={notesInColumn(shown, column.id)}
              columns={columns}
              position={position}
              suggestions={offBoard}
              onAdd={(title) => addCard(column.id, title)}
              onOpen={(id) => setOpen({ id, writing: false })}
              onMove={(id, to, index) => void story.move(campaignId, id, to, index)}
              onRename={(name) => report(story.renameColumn(campaignId, column.id, name))}
              onShift={(step) => void report(story.moveColumn(campaignId, column.id, step))}
              onDelete={() => void report(story.deleteColumn(campaignId, column.id))}
            />
          ))}
          {columns.length < STORY_COLUMN_LIMIT &&
            (adding ? (
              <div className="w-56 shrink-0 snap-center">
                <NameInput
                  label="Nome da coluna"
                  maxLength={40}
                  onSave={(name) => report(story.addColumn(campaignId, name))}
                  onClose={() => setAdding(false)}
                />
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground shrink-0"
                aria-label="Nova coluna"
                onClick={() => setAdding(true)}
              >
                <PlusIcon /> Coluna
              </Button>
            ))}
        </div>
        <DragOverlay>
          {dragging && (
            <div className="bg-popover rotate-1 cursor-grabbing rounded-md border px-3 py-2 text-sm shadow-lg">
              <CardFace note={dragging} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <Dialog open={opened !== undefined} onOpenChange={(next) => !next && setOpen(null)}>
        {opened && open && (
          <DialogContent
            className="max-h-[85dvh] overflow-y-auto pt-12 sm:max-w-2xl"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <DialogHeader className="sr-only">
              <DialogTitle>{opened.title}</DialogTitle>
              <DialogDescription>Nota da história</DialogDescription>
            </DialogHeader>
            <StoryNoteView
              key={opened.id}
              campaignId={campaignId}
              note={opened}
              notes={notes}
              columns={columns}
              writing={open.writing}
              onWriting={(writing) => setOpen({ id: opened.id, writing })}
              onOpen={(id, writing = false) => setOpen({ id, writing })}
              onDeleted={() => setOpen(null)}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

function Column({
  column,
  cards,
  columns,
  position,
  suggestions,
  onAdd,
  onOpen,
  onMove,
  onRename,
  onShift,
  onDelete,
}: {
  column: StoryColumn;
  cards: readonly StoryNote[];
  columns: readonly StoryColumn[];
  position: number;
  /** Notas fora do quadro, para trazer pelo título. */
  suggestions: readonly StoryNote[];
  onAdd: (title: string) => Promise<boolean>;
  onOpen: (noteId: string) => void;
  onMove: (noteId: string, column: string | null, index?: number) => void;
  onRename: (name: string) => Promise<boolean>;
  onShift: (step: -1 | 1) => void;
  onDelete: () => void;
}) {
  const { setNodeRef } = useDroppable({ id: dropId(column.id) });
  const [editing, setEditing] = useState<'nome' | 'cartao' | null>(null);
  return (
    <section
      ref={setNodeRef}
      aria-label={column.name}
      className="bg-card w-[78vw] max-w-72 shrink-0 snap-center space-y-2 rounded-lg border p-2.5 sm:w-52 sm:flex-1"
    >
      {editing === 'nome' ? (
        <NameInput
          label="Nome da coluna"
          initial={column.name}
          maxLength={40}
          onSave={onRename}
          onClose={() => setEditing(null)}
        />
      ) : (
        <header className="flex items-center gap-2 pl-1">
          <h3 className="font-heading min-w-0 truncate text-lg tracking-wide uppercase">
            {column.name}
          </h3>
          <span className="text-muted-foreground font-mono text-xs">{cards.length}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground ml-auto"
                aria-label={`Opções da coluna ${column.name}`}
              >
                <EllipsisVerticalIcon />
              </Button>
            </DropdownMenuTrigger>
            {/* O foco fica com o campo do nome, se ele abrir. */}
            <DropdownMenuContent align="end" onCloseAutoFocus={(event) => event.preventDefault()}>
              <DropdownMenuItem onSelect={() => setEditing('nome')}>Renomear</DropdownMenuItem>
              <DropdownMenuItem disabled={position === 0} onSelect={() => onShift(-1)}>
                Mover para a esquerda
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={position === columns.length - 1}
                onSelect={() => onShift(1)}
              >
                Mover para a direita
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={columns.length === 1}
                onSelect={onDelete}
              >
                {cards.length > 0 ? 'Apagar coluna (as notas ficam)' : 'Apagar coluna'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
      )}
      <SortableContext items={cards.map((note) => note.id)} strategy={verticalListSortingStrategy}>
        <ul className="min-h-12 space-y-2" aria-label={`Cartões de ${column.name}`}>
          {cards.map((note, index) => (
            <BoardCard
              key={note.id}
              note={note}
              index={index}
              last={index === cards.length - 1}
              column={column}
              columns={columns}
              onOpen={() => onOpen(note.id)}
              onMove={(to, at) => onMove(note.id, to, at)}
            />
          ))}
        </ul>
      </SortableContext>
      {editing === 'cartao' ? (
        <NameInput
          label="Título do cartão"
          maxLength={100}
          suggestions={suggestions.map((note) => note.title)}
          keepOpen
          onSave={onAdd}
          onClose={() => setEditing(null)}
        />
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground w-full justify-start"
          aria-label={`Novo cartão em ${column.name}`}
          onClick={() => setEditing('cartao')}
        >
          <PlusIcon /> Cartão
        </Button>
      )}
    </section>
  );
}

function BoardCard({
  note,
  index,
  last,
  column,
  columns,
  onOpen,
  onMove,
}: {
  note: StoryNote;
  index: number;
  last: boolean;
  column: StoryColumn;
  columns: readonly StoryColumn[];
  onOpen: () => void;
  onMove: (column: string | null, index?: number) => void;
}) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'bg-popover flex items-start rounded-md border select-none',
        isDragging && 'opacity-40',
      )}
    >
      {/* O arrasto sai só daqui: os toques no menu não podem começar um. */}
      <button
        type="button"
        className="min-w-0 flex-1 cursor-grab py-2 pl-3 text-left text-sm"
        onClick={onOpen}
        {...listeners}
      >
        <CardFace note={note} />
      </button>
      {/* O que o arrasto faz, também pelo menu (teclado e leitor de tela). */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon-sm"
            variant="ghost"
            className="text-muted-foreground shrink-0"
            aria-label={`Mover ${note.title}`}
          >
            <EllipsisVerticalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(column.id, index - 1)}>
            Subir
          </DropdownMenuItem>
          <DropdownMenuItem disabled={last} onSelect={() => onMove(column.id, index + 1)}>
            Descer
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {columns
            .filter((other) => other.id !== column.id)
            .map((other) => (
              <DropdownMenuItem key={other.id} onSelect={() => onMove(other.id)}>
                Para {other.name}
              </DropdownMenuItem>
            ))}
          <DropdownMenuItem onSelect={() => onMove(null)}>
            Tirar do quadro (a nota fica)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function CardFace({ note }: { note: StoryNote }) {
  return (
    <>
      <span className="block leading-snug wrap-anywhere">{note.title}</span>
      {note.category && (
        <span className="text-muted-foreground mt-1 block font-mono text-xs">{note.category}</span>
      )}
    </>
  );
}

/** Campo de um nome: Enter salva, Esc desiste, sair do campo salva o que foi escrito. */
function NameInput({
  label,
  initial = '',
  maxLength,
  suggestions = [],
  keepOpen = false,
  onSave,
  onClose,
}: {
  label: string;
  initial?: string;
  maxLength: number;
  suggestions?: readonly string[];
  /** Depois do Enter, continua aberto para o próximo. */
  keepOpen?: boolean;
  onSave: (name: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const list = useId();
  const [name, setName] = useState(initial);
  const saving = useRef(false);
  const save = async (stay: boolean) => {
    // Enter e a saída do campo podem vir juntos: vale um só.
    if (saving.current) return;
    const value = name.trim();
    if (!value || value === initial) {
      onClose();
      return;
    }
    saving.current = true;
    const saved = await onSave(value);
    saving.current = false;
    if (!saved) return;
    if (stay) setName('');
    else onClose();
  };
  return (
    <>
      <Input
        autoFocus
        aria-label={label}
        placeholder={label}
        value={name}
        maxLength={maxLength}
        list={suggestions.length > 0 ? list : undefined}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => void save(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void save(keepOpen);
          if (event.key === 'Escape') onClose();
        }}
      />
      {suggestions.length > 0 && (
        <datalist id={list}>
          {suggestions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
    </>
  );
}
