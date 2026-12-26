import {
  MURAL_TEXT_LIMIT,
  notesForGm,
  searchStory,
  storyExcerpt,
  type CodexPage,
  type SheetNote,
} from '@tabula/domain';
import {
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  PinIcon,
  PlusIcon,
  SearchIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { createElement, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { CodexText } from '@/components/codex/CodexText';
import { usePinToMural } from '@/components/mural/use-mural';
import { isPhoneApp } from '@/lib/open-external';
import { preloadStoryEditor } from '@/components/story/lazy-editor';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { NOTE_KINDS, OTHER_NOTE } from './note-kinds';
import { SheetNoteDialog, type OpenSheetNote } from './SheetNoteDialog';

/** As anotações da ficha: cartões por tipo, com busca. Privadas até mostrar ao Mestre. */
export function SheetNotes({
  sheetId,
  notes,
  codex,
  campaignId,
}: {
  sheetId: string;
  notes: readonly SheetNote[];
  /** Páginas do sistema que as anotações podem citar. */
  codex: readonly CodexPage[];
  /** A campanha em que a ficha joga: há um Mestre a quem mostrar e um mural. */
  campaignId: string | undefined;
}) {
  const { sheetNotes } = useServices();
  const inCampaign = campaignId !== undefined;
  // No celular, o mural é só para ver.
  const canPin = inCampaign && !isPhoneApp();
  const pinToMural = usePinToMural(campaignId);
  const pin = (note: Pick<SheetNote, 'id' | 'title' | 'body' | 'category'>) =>
    void pinToMural({
      kind: note.category === 'Pessoa' ? 'pessoa' : 'pista',
      title: note.title,
      text: storyExcerpt(note.body, MURAL_TEXT_LIMIT),
      source: note.id,
    });
  useEffect(preloadStoryEditor, []);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<string | null>(null);
  const [open, setOpen] = useState<OpenSheetNote | null>(null);
  const sent = useMemo(() => new Set(notesForGm(notes).map((note) => note.id)), [notes]);
  const shown = useMemo(
    () => findNotes(notes, query).filter((note) => kind === null || note.category === kind),
    [notes, query, kind],
  );

  const add = async () => {
    const fresh = NOTE_KINDS.find((k) => k.name === kind)?.fresh;
    const created = await sheetNotes.create(sheetId, {
      ...(kind ? { category: kind } : {}),
      ...(fresh ? { fresh } : {}),
    });
    if (created.ok) {
      setQuery('');
      setOpen({ id: created.value.id, fresh: true });
    } else {
      toast.error('Não foi possível criar a anotação', { description: created.error.message });
    }
  };

  return (
    <section aria-label="Anotações" className="space-y-3">
      <div className="flex items-center gap-2">
        {notes.length > 0 && (
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              type="search"
              aria-label="Procurar nas anotações"
              placeholder="Buscar ou #tag"
              value={query}
              className="pl-8"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        )}
        <Button onClick={() => void add()}>
          <PlusIcon /> Anotação
        </Button>
      </div>
      {notes.length > 0 && (
        <div
          role="group"
          aria-label="Tipo"
          className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&>*]:shrink-0"
        >
          {[null, ...NOTE_KINDS.map(({ name }) => name)].map((name) => (
            <Button
              key={name ?? 'todos'}
              size="sm"
              variant={kind === name ? 'secondary' : 'outline'}
              aria-pressed={kind === name}
              onClick={() => setKind(name)}
            >
              {name ?? 'Todos'}
            </Button>
          ))}
        </div>
      )}

      {notes.length === 0 ? (
        <Empty>
          Nenhuma anotação ainda.
          {inCampaign && ' Só você vê o que escrever. Depois, mostre ao Mestre o que quiser.'}
        </Empty>
      ) : shown.length === 0 ? (
        <Empty>Nada encontrado.</Empty>
      ) : (
        <Cards>
          {shown.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onOpen={() => setOpen({ id: note.id, fresh: false })}
              status={inCampaign && <Visibility note={note} sent={sent.has(note.id)} />}
              footer={
                inCampaign && (
                  <>
                    <ShareButton sheetId={sheetId} note={note} size="sm" />
                    {canPin && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-muted-foreground hover:text-foreground ml-auto"
                        aria-label={`Fixar ${note.title} no mural`}
                        title="Fixar no mural"
                        onClick={() => pin(note)}
                      >
                        <PinIcon />
                      </Button>
                    )}
                  </>
                )
              }
            />
          ))}
        </Cards>
      )}

      <SheetNoteDialog
        sheetId={sheetId}
        notes={notes}
        codex={codex}
        open={open}
        onOpen={setOpen}
        onTag={(tag) => {
          setOpen(null);
          setKind(null);
          setQuery(`#${tag}`);
        }}
        onPin={canPin ? pin : undefined}
        share={(note) => inCampaign && <ShareButton sheetId={sheetId} note={note} size="default" />}
      />
    </section>
  );
}

/** O que o jogador mostrou ao Mestre, só para ler. */
export function SharedSheetNotes({ notes }: { notes: readonly SheetNote[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = notes.find((note) => note.id === openId);
  return (
    <section aria-label="Anotações">
      <Cards>
        {findNotes(notes, '').map((note) => (
          <NoteCard key={note.id} note={note} onOpen={() => setOpenId(note.id)} />
        ))}
      </Cards>
      <Dialog open={open !== undefined} onOpenChange={(next) => !next && setOpenId(null)}>
        {open && (
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl tracking-wide wrap-anywhere uppercase">
                {open.title}
              </DialogTitle>
              <DialogDescription>{open.category ?? 'Anotação'}</DialogDescription>
            </DialogHeader>
            <CodexText text={open.body} pages={notes} onOpenPage={(page) => setOpenId(page.id)} />
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

/** As mais novas primeiro; numa busca, antes as que têm o termo no título. */
function findNotes(notes: readonly SheetNote[], query: string): SheetNote[] {
  const newest = [...notes].sort((a, b) => b.createdAt - a.createdAt);
  if (!query.trim()) return newest;
  const byId = new Map(notes.map((note) => [note.id, note]));
  return searchStory(newest, query).flatMap(({ note }) => byId.get(note.id) ?? []);
}

const Cards = ({ children }: { children: ReactNode }) => (
  <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
    {children}
  </ul>
);

const Empty = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground rounded-md border border-dashed px-4 py-10 text-center text-sm text-balance">
    {children}
  </p>
);

function NoteCard({
  note,
  onOpen,
  status,
  footer,
}: {
  note: SheetNote;
  onOpen: () => void;
  status?: ReactNode;
  footer?: ReactNode;
}) {
  const icon = NOTE_KINDS.find((kind) => kind.name === note.category)?.icon ?? OTHER_NOTE;
  return (
    <li className="bg-card flex flex-col rounded-md border">
      <button
        type="button"
        className="hover:bg-accent/50 flex flex-1 flex-col gap-1.5 rounded-md p-3 text-left"
        onClick={onOpen}
      >
        <span className="text-muted-foreground flex w-full items-center justify-between gap-2 text-xs">
          <span className="flex min-w-0 items-center gap-1.5">
            {createElement(icon, { 'aria-hidden': true, className: 'size-3.5 shrink-0' })}
            <span className="truncate">{note.category ?? 'Sem tipo'}</span>
          </span>
          {status}
        </span>
        <span className="font-heading text-lg leading-tight tracking-wide wrap-anywhere uppercase">
          {note.title}
        </span>
        <span className="text-muted-foreground line-clamp-5 text-sm whitespace-pre-line wrap-anywhere">
          {storyExcerpt(note.body, 300)}
        </span>
      </button>
      {footer && <div className="flex items-center px-1.5 pb-1.5">{footer}</div>}
    </li>
  );
}

function Visibility({ note, sent }: { note: SheetNote; sent: boolean }) {
  if (!note.shared) {
    return (
      <span className="flex shrink-0 items-center gap-1">
        <LockIcon aria-hidden className="size-3.5" /> Só eu
      </span>
    );
  }
  return sent ? (
    <span className="text-foreground flex shrink-0 items-center gap-1">
      <EyeIcon aria-hidden className="size-3.5" /> Mestre vê
    </span>
  ) : (
    <span
      className="text-foreground flex shrink-0 items-center gap-1"
      title="Há texto demais nas anotações mostradas, e esta não chega ao Mestre. Esconda ou encurte alguma."
    >
      <TriangleAlertIcon aria-hidden className="size-3.5" /> Não coube
    </span>
  );
}

function ShareButton({
  sheetId,
  note,
  size,
}: {
  sheetId: string;
  note: SheetNote;
  size: 'sm' | 'default';
}) {
  const { sheetNotes } = useServices();
  return (
    <Button
      size={size}
      variant={size === 'sm' ? 'ghost' : 'outline'}
      className={cn(size === 'sm' && 'text-muted-foreground hover:text-foreground')}
      onClick={() =>
        void sheetNotes.share(sheetId, note.id, !note.shared).then((result) => {
          if (!result.ok) {
            toast.error('A anotação não foi mostrada', { description: result.error.message });
          }
        })
      }
    >
      {note.shared ? <EyeOffIcon /> : <EyeIcon />}
      {note.shared ? 'Esconder do Mestre' : 'Mostrar ao Mestre'}
    </Button>
  );
}
