import {
  countStoryTags,
  findCodexPage,
  notesInColumn,
  searchStory,
  wordCount,
  type CodexPage,
  type StoryNote,
  type StoryOutline,
} from '@tabula/domain';
import { ArrowLeftIcon, ArrowRightIcon, NotebookPenIcon, PlusIcon, SearchIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { CodexText } from '@/components/codex/CodexText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { campaignPath, type CampaignPlace } from '@/lib/campaign-path';
import { cn } from '@/lib/utils';
import { NameInput } from './NameInput';
import { storyKind } from './story-kinds';
import { useStoryHub } from './story-hub';
import { StoryImage } from './StoryImage';
import { StoryIndex, type StoryPage } from './StoryIndex';
import { StoryNoteView } from './StoryNoteView';

/**
 * Onde o Mestre escreve: o índice por capítulos e, ao lado, a nota ou o capítulo aberto. O que
 * está aberto fica no endereço: voltar leva à nota de antes.
 */
export function StoryWriter({
  campaignId,
  notes,
  outline,
  place,
  query,
  onQuery,
}: {
  campaignId: string;
  notes: readonly StoryNote[];
  outline: StoryOutline;
  place: CampaignPlace;
  query: string;
  onQuery: (query: string) => void;
}) {
  const { story } = useServices();
  const [, navigate] = useLocation();
  const { chapters } = outline;
  const open: StoryPage | null = place.item
    ? { kind: place.part === 'capitulo' ? 'capitulo' : 'nota', id: place.item }
    : null;
  const go = (page: StoryPage | null) =>
    navigate(
      campaignPath(
        campaignId,
        'historia',
        page?.kind === 'capitulo' ? 'capitulo' : 'escrever',
        page?.id,
      ),
    );
  /** A nota que acabou de ser criada. */
  const [fresh, setFresh] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);
  const found = useMemo(() => (query.trim() ? searchStory(notes, query) : null), [notes, query]);

  // A ordem de leitura: capítulo por capítulo. As notas fora deles não entram.
  const reading = useMemo(
    () => chapters.flatMap((chapter) => notesInColumn(notes, chapter.id, 'chapter')),
    [notes, chapters],
  );
  const tags = useMemo(() => countStoryTags(notes), [notes]);
  // Em telas largas, sempre há algo aberto (o começo da história, de início).
  const first = reading[0] ?? notes[0];
  const page: StoryPage | null = open ?? (first ? { kind: 'nota', id: first.id } : null);
  const note = page?.kind === 'nota' ? notes.find((n) => n.id === page.id) : undefined;
  const chapter = page?.kind === 'capitulo' ? chapters.find((c) => c.id === page.id) : undefined;

  const openNote = (id: string, isFresh = false) => {
    setFresh(isFresh ? id : null);
    go({ kind: 'nota', id });
  };
  const create = async () => {
    const created = await story.create(campaignId);
    if (created.ok) openNote(created.value.id, true);
    else toast.error('Não foi possível criar a nota', { description: created.error.message });
  };

  if (notes.length === 0 && chapters.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-12 text-center text-sm">
        <NotebookPenIcon className="size-6" />
        <p className="text-foreground font-heading text-xl tracking-wide uppercase">
          Comece a história
        </p>
        <p className="max-w-sm">
          Divida em capítulos, com as cenas na ordem, ou anote pessoas e lugares soltos. Uma nota
          leva a outra com [[Nome da nota]]. Só você vê.
        </p>
        {naming ? (
          <div className="w-full max-w-xs">
            <NameInput
              label="Nome do capítulo"
              maxLength={100}
              onSave={async (name) => (await story.addChapter(campaignId, name)).ok}
              onClose={() => setNaming(false)}
            />
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" onClick={() => setNaming(true)}>
              <PlusIcon /> Primeiro capítulo
            </Button>
            <Button size="sm" variant="outline" onClick={() => void create()}>
              <PlusIcon /> Nova nota
            </Button>
          </div>
        )}
      </div>
    );
  }

  const at = note ? reading.findIndex((n) => n.id === note.id) : -1;
  const before = at > 0 ? reading[at - 1] : undefined;
  const after = at >= 0 ? reading[at + 1] : undefined;

  return (
    <div className="grid gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
      <nav aria-label="Índice da história" className={cn('space-y-3', open && 'max-md:hidden')}>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              type="search"
              aria-label="Buscar nas notas"
              placeholder="Buscar ou #tag"
              value={query}
              className="pl-8"
              onChange={(event) => onQuery(event.target.value)}
            />
          </div>
          <Button aria-label="Nova nota" onClick={() => void create()}>
            <PlusIcon /> Nota
          </Button>
        </div>
        {!found && (
          <StoryIndex
            campaignId={campaignId}
            notes={notes}
            outline={outline}
            current={page}
            onOpen={go}
          />
        )}
        {found?.length === 0 && (
          <p className="text-muted-foreground text-sm">Nada encontrado para "{query}".</p>
        )}
        {found && (
          <ul aria-label="Notas encontradas">
            {found.map(({ note: result, excerpt }) => {
              const { icon: Icon } = storyKind(result.category);
              return (
                <li key={result.id}>
                  <button
                    type="button"
                    className={cn(
                      'hover:bg-accent flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm pointer-coarse:py-2.5',
                      note?.id === result.id && 'md:bg-accent md:font-medium',
                    )}
                    onClick={() => openNote(result.id)}
                  >
                    <Icon className="text-muted-foreground size-3.5 shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate">{result.title}</span>
                      {excerpt && (
                        <span className="text-muted-foreground line-clamp-2 text-xs font-normal wrap-anywhere">
                          {excerpt}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {tags.length > 0 && (
          <section aria-label="Tags" className="flex flex-wrap gap-1 border-t px-2 pt-3">
            {tags.map(({ tag, count }) => {
              const chosen = query.trim().toLowerCase() === `#${tag.toLowerCase()}`;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={chosen}
                  className="texto-tag text-xs pointer-coarse:py-1.5"
                  onClick={() => onQuery(chosen ? '' : `#${tag}`)}
                >
                  #{tag} <span className="opacity-60">{count}</span>
                </button>
              );
            })}
          </section>
        )}
      </nav>

      {(note ?? chapter) && (
        <article
          aria-label={note?.title ?? chapter?.name}
          className={cn(
            'min-w-0 self-start rounded-lg border p-4 sm:p-6',
            !open && 'max-md:hidden',
          )}
        >
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground mb-3 flex items-center gap-1 text-sm md:hidden"
            onClick={() => go(null)}
          >
            <ArrowLeftIcon className="size-4" /> Índice
          </button>
          {note && page?.kind === 'nota' && (
            <>
              <StoryNoteView
                key={note.id}
                campaignId={campaignId}
                note={note}
                notes={notes}
                outline={outline}
                fresh={fresh === note.id}
                onOpen={openNote}
                onDeleted={() => go(null)}
              />
              {(before ?? after) && (
                <div className="mt-6 flex justify-between gap-2 border-t pt-3">
                  {before && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-w-0 shrink"
                      onClick={() => openNote(before.id)}
                    >
                      <ArrowLeftIcon /> <span className="truncate">{before.title}</span>
                    </Button>
                  )}
                  {after && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto min-w-0 shrink"
                      onClick={() => openNote(after.id)}
                    >
                      <span className="truncate">{after.title}</span> <ArrowRightIcon />
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
          {chapter && (
            <ChapterReading
              campaignId={campaignId}
              name={chapter.name}
              scenes={notesInColumn(notes, chapter.id, 'chapter')}
              onOpen={openNote}
            />
          )}
        </article>
      )}
    </div>
  );
}

/** O capítulo inteiro, uma cena depois da outra, para ler de uma vez. */
function ChapterReading({
  campaignId,
  name,
  scenes,
  onOpen,
}: {
  campaignId: string;
  name: string;
  scenes: readonly StoryNote[];
  onOpen: (noteId: string) => void;
}) {
  const { pages, consult, searchTag } = useStoryHub();
  const openPage = ({ title }: CodexPage) => {
    const page = findCodexPage(pages, title);
    if (page?.from === 'nota') onOpen(page.id);
    else if (page) consult(page);
  };
  const words = scenes.reduce((sum, scene) => sum + wordCount(scene.body), 0);
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="font-heading text-3xl tracking-wide wrap-anywhere uppercase">{name}</h2>
        <p className="text-muted-foreground font-mono text-xs">
          {scenes.length === 1 ? '1 nota' : `${scenes.length} notas`} ·{' '}
          {words === 1 ? '1 palavra' : `${words} palavras`}
        </p>
      </header>
      {scenes.length === 0 && (
        <p className="text-muted-foreground text-sm">
          Nada neste capítulo ainda. Use o + ao lado do nome dele, ou arraste uma nota para cá.
        </p>
      )}
      {scenes.map((scene) => (
        <section key={scene.id} aria-label={scene.title} className="space-y-2">
          <h3 className="font-heading text-xl tracking-wide">
            <button
              type="button"
              className="text-left underline-offset-4 wrap-anywhere hover:underline"
              title="Abrir a nota"
              onClick={() => onOpen(scene.id)}
            >
              {scene.title}
            </button>
          </h3>
          {scene.image && (
            <StoryImage
              campaignId={campaignId}
              imageId={scene.image}
              className="max-h-72 w-full rounded-md object-contain"
            />
          )}
          {scene.body.trim() ? (
            <CodexText text={scene.body} pages={pages} onOpenPage={openPage} onTag={searchTag} />
          ) : (
            <Button variant="outline" size="sm" onClick={() => onOpen(scene.id)}>
              Escrever
            </Button>
          )}
        </section>
      ))}
    </div>
  );
}
