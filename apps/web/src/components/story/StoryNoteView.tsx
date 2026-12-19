import {
  notesLinkingTo,
  STORY_BODY_LIMIT,
  wordCount,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import {
  BoldIcon,
  CheckIcon,
  HeadingIcon,
  ImageIcon,
  ImageOffIcon,
  ItalicIcon,
  Link2Icon,
  ListIcon,
  PencilIcon,
  Trash2Icon,
  type LucideIcon,
} from 'lucide-react';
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
import { StoryImage, StoryImageDialog } from './StoryImage';
import { applyMark, type TextMark } from './text-marks';
import { STORY_KINDS, STORY_TEMPLATES } from './story-kinds';

/** Pausa na digitação até gravar. */
const SAVE_DELAY = 400;
const NOWHERE = 'fora';

/** Uma nota aberta: leitura, com as ligações levando às outras, ou escrita. */
export function StoryNoteView({
  campaignId,
  note,
  notes,
  outline,
  writing,
  onWriting,
  onOpen,
  onDeleted,
}: {
  campaignId: string;
  note: StoryNote;
  notes: readonly StoryNote[];
  outline: StoryOutline;
  writing: boolean;
  onWriting: (writing: boolean) => void;
  /** Abre outra nota (`writing`: recém-criada, pronta para escrever). */
  onOpen: (noteId: string, writing?: boolean) => void;
  onDeleted: () => void;
}) {
  const { story } = useServices();
  const [removing, setRemoving] = useState(false);
  const citing = notesLinkingTo(notes, note);
  const column = outline.columns.find((c) => c.id === note.place?.column);
  const chapter = outline.chapters.find((c) => c.id === note.chapter?.column);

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
            {chapter && <Badge variant="outline">{chapter.name}</Badge>}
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

      {!writing && note.image && (
        <StoryImage
          campaignId={campaignId}
          imageId={note.image}
          className="max-h-72 w-full rounded-md object-contain"
        />
      )}

      {writing ? (
        <NoteForm campaignId={campaignId} note={note} notes={notes} outline={outline} />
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
              {column || chapter || note.spot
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

/** Escrita da nota. Grava sozinha: ao parar de digitar, ao sair do campo e ao fechar. */
function NoteForm({
  campaignId,
  note,
  notes,
  outline,
}: {
  campaignId: string;
  note: StoryNote;
  notes: readonly StoryNote[];
  outline: StoryOutline;
}) {
  const { story } = useServices();
  const base = useId();
  const text = useRef<HTMLTextAreaElement>(null);
  const [title, setTitle] = useState(note.title);
  const [category, setCategory] = useState(note.category ?? '');
  const [body, setBody] = useState(note.body);
  const [choosing, setChoosing] = useState(false);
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

  const replaceBody = (next: string, from: number, to = from) => {
    if (next.length > STORY_BODY_LIMIT) return;
    setBody(next);
    later({ body: next });
    requestAnimationFrame(() => {
      text.current?.focus();
      text.current?.setSelectionRange(from, to);
    });
  };
  const selection = (): [number, number] => [
    text.current?.selectionStart ?? body.length,
    text.current?.selectionEnd ?? body.length,
  ];
  const mark = (kind: TextMark) => {
    const marked = applyMark(body, ...selection(), kind);
    replaceBody(marked.text, marked.from, marked.to);
  };
  const insertLink = (target: string) => {
    const [from, to] = selection();
    const link = `[[${target}]]`;
    replaceBody(`${body.slice(0, from)}${link}${body.slice(to)}`, from + link.length);
  };
  const startFrom = (kind: string, template: string) => {
    if (!category.trim()) {
      setCategory(kind);
      later({ category: kind });
    }
    // O cursor fica logo abaixo do primeiro título.
    replaceBody(template, template.indexOf('\n') + 1);
  };

  const categories = [
    ...new Set([
      ...STORY_KINDS.map((kind) => kind.name),
      ...notes.flatMap((n) => (n.category ? [n.category] : [])),
    ]),
  ];
  const others = notes.filter((n) => n.id !== note.id);
  const words = wordCount(body);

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
      <div className="grid gap-3 sm:grid-cols-3">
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
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-0.5">
          <Label htmlFor={`${base}-texto`} className="mr-auto">
            Texto
          </Label>
          {MARKS.map(({ kind, label, icon: Icon }) => (
            <Button
              key={kind}
              size="icon-sm"
              variant="ghost"
              aria-label={label}
              title={label}
              onClick={() => mark(kind)}
            >
              <Icon />
            </Button>
          ))}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={note.image ? 'Trocar a imagem' : 'Pôr uma imagem'}
            title={note.image ? 'Trocar a imagem' : 'Pôr uma imagem'}
            onClick={() => setChoosing(true)}
          >
            <ImageIcon />
          </Button>
          {note.image && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Tirar a imagem"
              title="Tirar a imagem"
              onClick={() => void story.illustrate(campaignId, note.id, null)}
            >
              <ImageOffIcon />
            </Button>
          )}
          {others.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost">
                  <Link2Icon /> Ligar a outra nota
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="max-h-72 w-64"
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
          maxLength={STORY_BODY_LIMIT}
          className="min-h-72 leading-relaxed"
          placeholder="O que acontece, quem está lá, o que os jogadores podem descobrir…"
          onChange={(event) => {
            setBody(event.target.value);
            later({ body: event.target.value });
          }}
          onBlur={() => void flush.current()}
          onKeyDown={(event) => {
            if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
            const shortcut = { b: 'negrito', i: 'italico' } as const;
            const kind = shortcut[event.key.toLowerCase() as 'b' | 'i'];
            if (!kind) return;
            event.preventDefault();
            mark(kind);
          }}
        />
        {!body.trim() && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground text-xs">Começar com um modelo:</span>
            {STORY_TEMPLATES.map(({ kind, text: template }) => (
              <Button
                key={kind}
                size="sm"
                variant="outline"
                onClick={() => startFrom(kind, template)}
              >
                {kind}
              </Button>
            ))}
          </div>
        )}
        <p className="text-muted-foreground text-xs">
          {words === 1 ? '1 palavra' : `${words} palavras`}. Salva sozinho.{' '}
          <code className="text-foreground"># Título</code>,{' '}
          <code className="text-foreground">- lista</code>,{' '}
          <code className="text-foreground">**negrito**</code> e{' '}
          <code className="text-foreground">[[Nome da nota]]</code> para ligar a outra.
        </p>
      </div>
      {choosing && (
        <StoryImageDialog
          campaignId={campaignId}
          onClose={() => setChoosing(false)}
          onPick={(image) => void story.illustrate(campaignId, note.id, image.id)}
        />
      )}
    </div>
  );
}

const MARKS: { kind: TextMark; label: string; icon: LucideIcon }[] = [
  { kind: 'titulo', label: 'Subtítulo', icon: HeadingIcon },
  { kind: 'negrito', label: 'Negrito', icon: BoldIcon },
  { kind: 'italico', label: 'Itálico', icon: ItalicIcon },
  { kind: 'lista', label: 'Lista', icon: ListIcon },
];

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
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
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
