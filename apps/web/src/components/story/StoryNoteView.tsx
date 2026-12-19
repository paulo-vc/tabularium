import {
  findCodexPage,
  renameLinks,
  wordCount,
  type CodexPage,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import {
  BoldIcon,
  HeadingIcon,
  HighlighterIcon,
  ImageIcon,
  ImageOffIcon,
  ItalicIcon,
  Link2Icon,
  ListIcon,
  ListTodoIcon,
  MegaphoneIcon,
  Trash2Icon,
  type LucideIcon,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { CALLOUTS } from '@/components/codex/callouts';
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
import type { EditorLibrary } from './editor/library';
import type { StoryEditorHandle } from './editor/StoryEditor';
import { STORY_KINDS, STORY_TEMPLATES } from './story-kinds';
import { useStoryHub } from './story-hub';
import { StoryImage, StoryImageDialog } from './StoryImage';
import { StoryNotePanel } from './StoryNotePanel';
import type { TextMark } from './text-marks';

// O editor é pesado, e só o Mestre que abre uma nota precisa dele.
const StoryEditor = lazy(() => import('./editor/StoryEditor'));

/** Pausa na digitação até gravar. */
const SAVE_DELAY = 400;
const NOWHERE = 'fora';

/**
 * Uma nota aberta: título, tipo, lugar e texto, sempre prontos para mexer. Grava sozinha: ao
 * parar de digitar, ao sair do campo e ao fechar.
 */
export function StoryNoteView({
  campaignId,
  note,
  notes,
  outline,
  fresh,
  onOpen,
  onDeleted,
}: {
  campaignId: string;
  note: StoryNote;
  notes: readonly StoryNote[];
  outline: StoryOutline;
  /** Recém-criada: começa pelo título. */
  fresh: boolean;
  /** Abre outra nota (`fresh`: acabou de ser criada). */
  onOpen: (noteId: string, fresh?: boolean) => void;
  onDeleted: () => void;
}) {
  const { story } = useServices();
  const hub = useStoryHub();
  const base = useId();
  const editor = useRef<StoryEditorHandle>(null);
  const [title, setTitle] = useState(note.title);
  const [category, setCategory] = useState(note.category ?? '');
  const [body, setBody] = useState(note.body);
  const [choosing, setChoosing] = useState(false);
  const [removing, setRemoving] = useState(false);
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
      if (newTitle === undefined || newTitle.trim() === note.title) return;
      const renamed = await story.rename(campaignId, note.id, newTitle);
      if (renamed.ok) {
        // A nota pode citar a si mesma: o texto aberto acompanha.
        editor.current?.rewrite((text) => renameLinks(text, note.title, newTitle.trim()));
        return;
      }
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
  const startFrom = (kind: string, template: string) => {
    if (!category.trim()) {
      setCategory(kind);
      later({ category: kind });
    }
    // O cursor fica logo abaixo do primeiro título, no fim da linha dele.
    const line = template.indexOf('\n') + 1;
    editor.current?.replace(template, template.indexOf('\n', line));
  };

  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  });
  const library = useMemo<EditorLibrary>(
    () => ({
      pages: hub.pages,
      tags: hub.tags,
      onOpenPage: (page: CodexPage) => {
        const found = findCodexPage(hub.pages, page.title);
        if (found?.from === 'nota') open.current(found.id);
        else if (found) hub.consult(found);
      },
      onMissingPage: (missing) =>
        void story.create(campaignId, { title: missing }).then((created) => {
          if (created.ok) open.current(created.value.id, true);
          else {
            toast.error('Não foi possível criar a nota', { description: created.error.message });
          }
        }),
      onTag: hub.searchTag,
    }),
    [hub, story, campaignId],
  );

  const categories = [
    ...new Set([
      ...STORY_KINDS.map((kind) => kind.name),
      ...notes.flatMap((n) => (n.category ? [n.category] : [])),
    ]),
  ];
  const words = wordCount(body);
  const placed = note.place || note.chapter || note.spot;

  return (
    <div className="@container">
      <header className="flex items-start gap-2">
        <Input
          aria-label="Título"
          value={title}
          maxLength={100}
          autoFocus={fresh}
          autoComplete="off"
          className="font-heading h-auto min-w-0 flex-1 border-transparent bg-transparent px-0 dark:bg-transparent py-0.5 text-2xl tracking-wide uppercase md:text-3xl"
          onFocus={(event) => fresh && event.target.select()}
          onChange={(event) => {
            setTitle(event.target.value);
            // Só grava ao sair do campo: a troca mexe nas ligações das outras notas.
            unsaved.current.title = event.target.value;
          }}
          onBlur={() => void flush.current()}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            editor.current?.focus();
          }}
        />
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-muted-foreground mt-1"
          aria-label={`Apagar ${note.title}`}
          title="Apagar a nota"
          onClick={() => setRemoving(true)}
        >
          <Trash2Icon />
        </Button>
      </header>

      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 @md:grid-cols-3">
        <div className="space-y-1 @max-md:col-span-2">
          <Label htmlFor={`${base}-tipo`} className="text-muted-foreground text-xs">
            Tipo
          </Label>
          <Input
            id={`${base}-tipo`}
            value={category}
            maxLength={40}
            autoComplete="off"
            list={`${base}-tipos`}
            placeholder="Cena, Pessoa, Lugar…"
            onChange={(event) => {
              setCategory(event.target.value);
              later({ category: event.target.value });
            }}
            onBlur={() => void flush.current()}
          />
          <datalist id={`${base}-tipos`}>
            {categories.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </div>
        <SlotSelect
          label="Capítulo"
          nowhere="Nenhum"
          options={outline.chapters}
          value={note.chapter?.column}
          onChange={(chapter) => void story.moveToChapter(campaignId, note.id, chapter)}
        />
        <SlotSelect
          label="Coluna"
          nowhere="Nenhuma"
          options={outline.columns}
          value={note.place?.column}
          onChange={(column) => void story.move(campaignId, note.id, column)}
        />
      </div>

      <div className="mt-4 gap-5 @3xl:flex">
        <div className="min-w-0 flex-1">
          <div
            role="toolbar"
            aria-label="Formatação"
            className="bg-background sticky top-14 z-[5] -mx-1 flex items-center gap-0.5 overflow-x-auto border-b px-1 py-1 [scrollbar-width:none] md:top-0 [&>*]:shrink-0"
          >
            {MARKS.map(({ kind, label, icon }) => (
              <Tool
                key={kind}
                label={label}
                icon={icon}
                onClick={() => editor.current?.mark(kind)}
              />
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-sm" variant="ghost" aria-label="Quadro" title="Quadro">
                  <MegaphoneIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-52"
                onCloseAutoFocus={(event) => event.preventDefault()}
              >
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
            <Tool
              label={note.image ? 'Trocar a imagem' : 'Pôr uma imagem'}
              icon={ImageIcon}
              onClick={() => setChoosing(true)}
            />
            {note.image && (
              <Tool
                label="Tirar a imagem"
                icon={ImageOffIcon}
                onClick={() => void story.illustrate(campaignId, note.id, null)}
              />
            )}
            <span className="text-muted-foreground ml-auto pr-1 pl-3 font-mono text-xs @max-md:hidden">
              {words === 1 ? '1 palavra' : `${words} palavras`}
            </span>
          </div>

          {note.image && (
            <StoryImage
              campaignId={campaignId}
              imageId={note.image}
              className="mt-3 max-h-72 w-full rounded-md object-contain"
            />
          )}
          <Suspense fallback={<div className="nota-editor" />}>
            <StoryEditor
              ref={editor}
              initialText={note.body}
              label="Texto"
              hint="Escreva aqui. [[ liga a outra nota, # põe uma tag."
              library={library}
              onChange={(text) => {
                setBody(text);
                later({ body: text });
              }}
              onBlur={() => void flush.current()}
            />
          </Suspense>
          {!body.trim() && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground text-xs">Começar com um modelo:</span>
              {STORY_TEMPLATES.map(({ kind, text }) => (
                <Button
                  key={kind}
                  size="sm"
                  variant="outline"
                  onClick={() => startFrom(kind, text)}
                >
                  {kind}
                </Button>
              ))}
            </div>
          )}
        </div>
        <StoryNotePanel
          campaignId={campaignId}
          note={note}
          body={body}
          notes={notes}
          onOpen={onOpen}
          onHeading={(line) => editor.current?.goToLine(line)}
        />
      </div>

      {choosing && (
        <StoryImageDialog
          campaignId={campaignId}
          onClose={() => setChoosing(false)}
          onPick={(image) => void story.illustrate(campaignId, note.id, image.id)}
        />
      )}
      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar "{note.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              {placed
                ? 'A nota é apagada deste aparelho e some do capítulo, do canvas e das colunas.'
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

const MARKS: { kind: TextMark; label: string; icon: LucideIcon }[] = [
  { kind: 'titulo', label: 'Subtítulo', icon: HeadingIcon },
  { kind: 'negrito', label: 'Negrito', icon: BoldIcon },
  { kind: 'italico', label: 'Itálico', icon: ItalicIcon },
  { kind: 'destaque', label: 'Destaque', icon: HighlighterIcon },
  { kind: 'lista', label: 'Lista', icon: ListIcon },
  { kind: 'tarefa', label: 'Tarefa', icon: ListTodoIcon },
];

function Tool({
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

/** Em que coluna ou capítulo a nota está. */
function SlotSelect({
  label,
  nowhere,
  options,
  value,
  onChange,
}: {
  label: string;
  /** Como se chama não estar em nenhum. */
  nowhere: string;
  options: readonly { id: string; name: string }[];
  value: string | undefined;
  onChange: (id: string | null) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1">
      <Label htmlFor={id} className="text-muted-foreground text-xs">
        {label}
      </Label>
      <Select
        value={options.find((option) => option.id === value)?.id ?? NOWHERE}
        onValueChange={(next) => onChange(next === NOWHERE ? null : next)}
      >
        <SelectTrigger id={id} className="w-full min-w-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NOWHERE}>{nowhere}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
