import { notesLinkingTo, STORY_BODY_LIMIT, type StoryColumn, type StoryNote } from '@tabula/domain';
import { CheckIcon, Link2Icon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { CodexText } from '@/components/codex/CodexText';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

/** Tipos sugeridos; o Mestre pode escrever outros. */
const CATEGORIES = ['Cena', 'Pessoa', 'Lugar', 'Facção', 'Item', 'Segredo'];
/** Pausa na digitação até gravar. */
const SAVE_DELAY = 400;
const OFF_BOARD = 'fora';

/** Uma nota aberta: leitura, com as ligações levando às outras, ou escrita. */
export function StoryNoteView({
  campaignId,
  note,
  notes,
  columns,
  writing,
  onWriting,
  onOpen,
  onDeleted,
}: {
  campaignId: string;
  note: StoryNote;
  notes: readonly StoryNote[];
  columns: readonly StoryColumn[];
  writing: boolean;
  onWriting: (writing: boolean) => void;
  /** Abre outra nota (`writing`: recém-criada, pronta para escrever). */
  onOpen: (noteId: string, writing?: boolean) => void;
  onDeleted: () => void;
}) {
  const { story } = useServices();
  const [removing, setRemoving] = useState(false);
  const citing = notesLinkingTo(notes, note);
  const column = columns.find((c) => c.id === note.place?.column);

  const createLinked = async (title: string) => {
    const created = await story.create(campaignId, { title });
    if (created.ok) onOpen(created.value.id, true);
    else toast.error('Não foi possível criar a nota', { description: created.error.message });
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-2">
        {!writing && (
          <>
            <h2 className="font-heading min-w-0 text-2xl tracking-wide wrap-anywhere uppercase">
              {note.title}
            </h2>
            {note.category && <Badge variant="secondary">{note.category}</Badge>}
            {column && <Badge variant="outline">{column.name}</Badge>}
          </>
        )}
        <div className="ml-auto flex gap-1">
          <Button
            size="sm"
            variant={writing ? 'default' : 'outline'}
            onClick={() => onWriting(!writing)}
          >
            {writing ? <CheckIcon /> : <PencilIcon />} {writing ? 'Pronto' : 'Escrever'}
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Apagar ${note.title}`}
            onClick={() => setRemoving(true)}
          >
            <Trash2Icon />
          </Button>
        </div>
      </header>

      {writing ? (
        <NoteForm campaignId={campaignId} note={note} notes={notes} columns={columns} />
      ) : note.body.trim() ? (
        <CodexText
          text={note.body}
          pages={notes}
          onOpenPage={(page) => onOpen(page.id)}
          onMissingPage={(title) => void createLinked(title)}
        />
      ) : (
        <p className="text-muted-foreground text-sm">Nota em branco.</p>
      )}

      {citing.length > 0 && (
        <section aria-label="Citada em" className="space-y-1.5 border-t pt-3">
          <h3 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Citada em
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {citing.map((other) => (
              <Button key={other.id} size="sm" variant="outline" onClick={() => onOpen(other.id)}>
                {other.title}
              </Button>
            ))}
          </div>
        </section>
      )}

      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar "{note.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {column
                ? 'A nota e o cartão dela no quadro são apagados deste aparelho.'
                : 'A nota é apagada deste aparelho.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                onDeleted();
                void story.delete(campaignId, note.id);
              }}
            >
              Apagar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** Escrita da nota. Grava sozinha: ao parar de digitar, ao sair do campo e ao fechar. */
function NoteForm({
  campaignId,
  note,
  notes,
  columns,
}: {
  campaignId: string;
  note: StoryNote;
  notes: readonly StoryNote[];
  columns: readonly StoryColumn[];
}) {
  const { story } = useServices();
  const base = useId();
  const text = useRef<HTMLTextAreaElement>(null);
  const [title, setTitle] = useState(note.title);
  const [category, setCategory] = useState(note.category ?? '');
  const [body, setBody] = useState(note.body);
  // O que ainda não foi gravado, para não se perder ao trocar de aba ou fechar a janela.
  const unsaved = useRef<{ title?: string; category?: string; body?: string }>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useRef(async () => {});
  useEffect(() => {
    flush.current = async () => {
      clearTimeout(timer.current);
      const { title: newTitle, ...changes } = unsaved.current;
      unsaved.current = {};
      if (Object.keys(changes).length > 0) await story.update(campaignId, note.id, changes);
      if (newTitle === undefined) return;
      const renamed = await story.rename(campaignId, note.id, newTitle);
      if (renamed.ok) return;
      toast.error('O título não mudou', { description: renamed.error.message });
      setTitle(note.title);
    };
  });
  useEffect(() => {
    const save = () => void flush.current();
    // Fechar ou esconder o app também grava.
    document.addEventListener('visibilitychange', save);
    return () => {
      document.removeEventListener('visibilitychange', save);
      save();
    };
  }, []);

  const later = (changes: { category?: string; body?: string }) => {
    unsaved.current = { ...unsaved.current, ...changes };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush.current(), SAVE_DELAY);
  };

  const insertLink = (target: string) => {
    const at = text.current?.selectionStart ?? body.length;
    const end = text.current?.selectionEnd ?? at;
    const link = `[[${target}]]`;
    const next = `${body.slice(0, at)}${link}${body.slice(end)}`;
    if (next.length > STORY_BODY_LIMIT) return;
    setBody(next);
    later({ body: next });
    requestAnimationFrame(() => {
      text.current?.focus();
      text.current?.setSelectionRange(at + link.length, at + link.length);
    });
  };

  const categories = [
    ...new Set([...CATEGORIES, ...notes.flatMap((n) => (n.category ? [n.category] : []))]),
  ];
  const others = notes.filter((n) => n.id !== note.id);

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor={`${base}-titulo`}>Título</Label>
        <Input
          id={`${base}-titulo`}
          value={title}
          maxLength={100}
          onChange={(event) => {
            setTitle(event.target.value);
            // Só grava ao sair do campo: a troca mexe nas ligações das outras notas.
            unsaved.current.title = event.target.value;
          }}
          onBlur={() => void flush.current()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') text.current?.focus();
          }}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor={`${base}-tipo`}>Tipo</Label>
          <Input
            id={`${base}-tipo`}
            value={category}
            maxLength={40}
            list={`${base}-tipos`}
            placeholder="ex.: Cena, Pessoa, Lugar"
            onChange={(event) => {
              setCategory(event.target.value);
              later({ category: event.target.value });
            }}
          />
          <datalist id={`${base}-tipos`}>
            {categories.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${base}-coluna`}>No quadro</Label>
          <Select
            value={columns.find((c) => c.id === note.place?.column)?.id ?? OFF_BOARD}
            onValueChange={(value) =>
              void story.move(campaignId, note.id, value === OFF_BOARD ? null : value)
            }
          >
            <SelectTrigger id={`${base}-coluna`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={OFF_BOARD}>Fora do quadro</SelectItem>
              {columns.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${base}-texto`}>Texto</Label>
          {others.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost">
                  <Link2Icon /> Ligar a outra nota
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="max-h-72 max-w-72"
                onCloseAutoFocus={(event) => event.preventDefault()}
              >
                {others.map((other) => (
                  <DropdownMenuItem key={other.id} onSelect={() => insertLink(other.title)}>
                    <span className="truncate">{other.title}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <Textarea
          ref={text}
          id={`${base}-texto`}
          value={body}
          rows={14}
          maxLength={STORY_BODY_LIMIT}
          className="leading-relaxed"
          placeholder="O que acontece, quem está lá, o que os jogadores podem descobrir…"
          onChange={(event) => {
            setBody(event.target.value);
            later({ body: event.target.value });
          }}
          onBlur={() => void flush.current()}
        />
        <p className="text-muted-foreground text-xs">
          Salva sozinho. <code className="text-foreground"># Título</code>,{' '}
          <code className="text-foreground">- lista</code>,{' '}
          <code className="text-foreground">**negrito**</code> e{' '}
          <code className="text-foreground">[[Nome da nota]]</code> para ligar a outra.
        </p>
      </div>
    </div>
  );
}
