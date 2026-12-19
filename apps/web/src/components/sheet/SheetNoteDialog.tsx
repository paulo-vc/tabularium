import {
  findCodexPage,
  renameLinks,
  storyTags,
  type CodexPage,
  type SheetNote,
} from '@tabula/domain';
import { PinIcon, Trash2Icon } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { CodexPageDialog } from '@/components/codex/CodexPageDialog';
import type { EditorLibrary } from '@/components/story/editor/library';
import type { StoryEditorHandle } from '@/components/story/editor/StoryEditor';
import { FormatToolbar } from '@/components/story/FormatToolbar';
import { LazyStoryEditor } from '@/components/story/lazy-editor';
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
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAutosave } from '@/components/use-autosave';
import { NOTE_KINDS } from './note-kinds';

const NO_KIND = 'nenhum';

export interface OpenSheetNote {
  id: string;
  /** Recém-criada: começa pelo título. */
  fresh: boolean;
}

interface NoteViewProps {
  sheetId: string;
  notes: readonly SheetNote[];
  codex: readonly CodexPage[];
  onOpen: (note: OpenSheetNote | null) => void;
  /** Mostra as anotações com esta tag. */
  onTag: (tag: string) => void;
  /** O botão de mostrar ao Mestre, quando há um. */
  share: (note: SheetNote) => ReactNode;
  /** Fixa a anotação, como está escrita agora, no mural da campanha. */
  onPin: ((note: SheetNote) => void) | undefined;
}

/** Uma anotação da ficha aberta, sempre pronta para mexer. */
export function SheetNoteDialog({
  open,
  ...props
}: NoteViewProps & { open: OpenSheetNote | null }) {
  const note = open ? props.notes.find((n) => n.id === open.id) : undefined;
  return (
    <Dialog open={note !== undefined} onOpenChange={(next) => !next && props.onOpen(null)}>
      {note && open && (
        <DialogContent
          className="max-h-[85dvh] overflow-y-auto pt-12 sm:max-w-2xl"
          onOpenAutoFocus={(event) => !open.fresh && event.preventDefault()}
          // O primeiro Esc fecha a lista de sugestões do texto, não a anotação.
          onEscapeKeyDown={(event) => {
            if (document.querySelector('.cm-tooltip-autocomplete')) event.preventDefault();
          }}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>{note.title}</DialogTitle>
            <DialogDescription>Anotação da ficha</DialogDescription>
          </DialogHeader>
          <NoteView key={note.id} note={note} fresh={open.fresh} {...props} />
        </DialogContent>
      )}
    </Dialog>
  );
}

function NoteView({
  sheetId,
  note,
  notes,
  codex,
  fresh,
  onOpen,
  onTag,
  share,
  onPin,
}: NoteViewProps & { note: SheetNote; fresh: boolean }) {
  const { sheetNotes } = useServices();
  const editor = useRef<StoryEditorHandle>(null);
  const wanted = useRef(false);
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [removing, setRemoving] = useState(false);
  const [consulted, setConsulted] = useState<CodexPage | null>(null);

  const { hold, later, flush } = useAutosave<{ title: string; body: string }>(
    async ({ title: newTitle, body: newBody }) => {
      if (newBody !== undefined) await sheetNotes.update(sheetId, note.id, { body: newBody });
      if (newTitle === undefined || newTitle.trim() === note.title) return;
      const renamed = await sheetNotes.rename(sheetId, note.id, newTitle);
      if (renamed.ok) {
        // A anotação pode citar a si mesma: o texto aberto acompanha.
        editor.current?.rewrite((text) => renameLinks(text, note.title, newTitle.trim()));
        return;
      }
      toast.error('O título não mudou', { description: renamed.error.message });
      setTitle(note.title);
    },
  );

  const actions = useRef({ onOpen, onTag });
  useEffect(() => {
    actions.current = { onOpen, onTag };
  });
  const library = useMemo<EditorLibrary>(
    () => ({
      // As anotações primeiro: um título repetido leva a elas.
      pages: [...notes, ...codex.map((page) => ({ ...page, category: 'Códice' }))],
      tags: [...new Set(notes.flatMap((n) => storyTags(n.body)))],
      onOpenPage: (page) => {
        const own = findCodexPage(notes, page.title);
        if (own) actions.current.onOpen({ id: own.id, fresh: false });
        else setConsulted(findCodexPage(codex, page.title) ?? null);
      },
      onMissingPage: (missing) =>
        void sheetNotes.create(sheetId, { title: missing }).then((created) => {
          if (created.ok) actions.current.onOpen({ id: created.value.id, fresh: true });
          else {
            toast.error('Não foi possível criar a anotação', {
              description: created.error.message,
            });
          }
        }),
      onTag: (tag) => actions.current.onTag(tag),
    }),
    [notes, codex, sheetNotes, sheetId],
  );

  return (
    <div className="@container min-w-0">
      <header className="flex items-start gap-2">
        <Input
          aria-label="Título"
          value={title}
          maxLength={100}
          autoFocus={fresh}
          autoComplete="off"
          className="font-heading h-auto min-w-0 flex-1 border-transparent bg-transparent px-0 py-0.5 text-2xl tracking-wide uppercase md:text-3xl dark:bg-transparent"
          onFocus={(event) => fresh && event.target.select()}
          onChange={(event) => {
            setTitle(event.target.value);
            // Só grava ao sair do campo: a troca mexe nas ligações das outras anotações.
            hold({ title: event.target.value });
          }}
          onBlur={flush}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            if (editor.current) {
              editor.current.focus();
            } else {
              // O editor ainda não chegou: o que se digita agora não pode cair no título.
              wanted.current = true;
              event.currentTarget.blur();
            }
          }}
        />
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-muted-foreground mt-1"
          aria-label={`Apagar ${note.title}`}
          title="Apagar a anotação"
          onClick={() => setRemoving(true)}
        >
          <Trash2Icon />
        </Button>
      </header>
      <div className="mt-2 mb-3 flex flex-wrap items-center gap-2">
        <Select
          value={note.category ?? NO_KIND}
          onValueChange={(next) =>
            void sheetNotes.update(sheetId, note.id, { category: next === NO_KIND ? '' : next })
          }
        >
          <SelectTrigger aria-label="Tipo" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_KIND}>Sem tipo</SelectItem>
            {NOTE_KINDS.map(({ name }) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {share(note)}
        {onPin && (
          <Button
            variant="outline"
            onClick={() => onPin({ ...note, title: title.trim() || note.title, body })}
          >
            <PinIcon /> Fixar no mural
          </Button>
        )}
      </div>
      <FormatToolbar editor={editor} body={body} />
      <Suspense fallback={<div className="nota-editor" />}>
        <LazyStoryEditor
          ref={editor}
          wanted={wanted}
          initialText={note.body}
          label="Texto"
          hint="Escreva aqui. [[ liga a outra anotação, # põe uma tag."
          library={library}
          onChange={(text) => {
            setBody(text);
            later({ body: text });
          }}
          onBlur={flush}
        />
      </Suspense>

      <CodexPageDialog page={consulted} pages={codex} onClose={() => setConsulted(null)} />
      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar "{note.title}"?</AlertDialogTitle>
            <AlertDialogDescription>A anotação é apagada da ficha.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                onOpen(null);
                void sheetNotes.delete(sheetId, note.id);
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
