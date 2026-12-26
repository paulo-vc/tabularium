import type { JournalEntry, MuralCard, MuralThread } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeftIcon } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useServices } from '@/app/services-context';
import { ImageViewer, Thumbnail } from '@/components/campaign/ImageGallery';
import { PinBoard } from '@/components/canvas/PinBoard';
import { DocumentThumb } from '@/components/documents/DocumentPaper';
import { DocumentReader } from '@/components/documents/DocumentReader';
import { CardFace } from '@/components/mural/CampaignMural';
import { MuralCardDialog } from '@/components/mural/MuralCardDialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CARD_WIDTH } from '@/lib/canvas-view';

const date = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });

/** Tudo o que o Mestre mostrou, para rever: imagens, documentos, o mural e o diário. */
export function TableShown({ campaignId }: { campaignId: string }) {
  const { gallery, documents, mural, journal } = useServices();
  const data = useLiveQuery(async () => {
    const [images, papers, board, entries] = await Promise.all([
      gallery.received(campaignId),
      documents.list(campaignId),
      mural.get(campaignId),
      journal.list(campaignId),
    ]);
    return {
      images,
      papers: papers.filter((paper) => paper.origin === 'recebido'),
      board,
      entries,
    };
  }, [gallery, documents, mural, journal, campaignId]);
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);
  if (!data) return null;

  const { images, papers, board, entries } = data;
  const shown = [
    ...images.map((image) => ({
      id: image.id,
      at: image.createdAt,
      title: image.title || 'Sem nome',
      face: <Thumbnail campaignId={campaignId} image={image} />,
    })),
    ...papers.map((paper) => ({
      id: paper.id,
      at: paper.updatedAt,
      title: paper.title,
      face: <DocumentThumb document={paper} className="size-full" />,
    })),
  ].sort((a, b) => b.at - a.at);
  const hasMural = (board?.cards.length ?? 0) > 0;

  if (shown.length === 0 && !hasMural && entries.length === 0) {
    return (
      <p className="text-muted-foreground py-10 text-center text-balance">
        O que o Mestre mostrar fica guardado aqui.
      </p>
    );
  }
  return (
    <>
      {(shown.length > 0 || hasMural) && (
        <ul
          aria-label="Mostrado pelo Mestre"
          className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3"
        >
          {board && hasMural && (
            <Shown title="Mural" onOpen={() => setOpen('mural')}>
              <MuralThumb cards={board.cards} threads={board.threads} />
            </Shown>
          )}
          {shown.map(({ id, title, face }) => (
            <Shown key={id} title={title} onOpen={() => setOpen(id)}>
              {face}
            </Shown>
          ))}
        </ul>
      )}
      {entries.length > 0 && (
        <section aria-label="Diário">
          <h2 className="font-heading mb-1 text-xl font-semibold uppercase">Diário</h2>
          <ul className="divide-y border-b">
            {entries.map((entry) => (
              <JournalRow key={entry.id} entry={entry} />
            ))}
          </ul>
        </section>
      )}
      <ImageViewer
        campaignId={campaignId}
        image={images.find((image) => image.id === open) ?? null}
        pin={false}
        onClose={close}
      />
      <DocumentReader
        document={papers.find((paper) => paper.id === open) ?? null}
        onClose={close}
      />
      {open === 'mural' && board && (
        <MuralView
          campaignId={campaignId}
          cards={board.cards}
          threads={board.threads}
          onClose={close}
        />
      )}
    </>
  );
}

function Shown({
  title,
  onOpen,
  children,
}: {
  title: string;
  onOpen: () => void;
  children: ReactNode;
}) {
  return (
    <li className="min-w-0">
      <button type="button" className="block w-full text-left" onClick={onOpen}>
        <span className="mostrado bg-card block aspect-16/10 overflow-hidden rounded-xs border">
          {children}
        </span>
        <span className="mt-1.5 line-clamp-2 wrap-anywhere">{title}</span>
      </button>
    </li>
  );
}

function JournalRow({ entry }: { entry: JournalEntry }) {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button
        type="button"
        className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left"
        onClick={() => setOpen(true)}
      >
        <span className="min-w-0 wrap-anywhere">{entry.title}</span>
        <time
          className="text-muted-foreground shrink-0 text-sm"
          dateTime={new Date(entry.createdAt).toISOString()}
        >
          {date.format(entry.createdAt).replace(' de ', ' ').replace('.', '')}
        </time>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="font-heading text-2xl wrap-anywhere">{entry.title}</DialogTitle>
            <DialogDescription className="sr-only">Página do diário</DialogDescription>
          </DialogHeader>
          <p className="text-base wrap-anywhere whitespace-pre-wrap">{entry.text}</p>
        </DialogContent>
      </Dialog>
    </li>
  );
}

const CARD_HEIGHT = 120;

/** O mural em miniatura: o lugar de cada cartão e os fios. */
function MuralThumb({
  cards,
  threads,
}: {
  cards: readonly MuralCard[];
  threads: readonly MuralThread[];
}) {
  const left = Math.min(...cards.map((card) => card.spot.x));
  const top = Math.min(...cards.map((card) => card.spot.y));
  const right = Math.max(...cards.map((card) => card.spot.x)) + CARD_WIDTH;
  const bottom = Math.max(...cards.map((card) => card.spot.y)) + CARD_HEIGHT;
  const center = (id: string) => {
    const card = cards.find((other) => other.id === id);
    return card && { x: card.spot.x + CARD_WIDTH / 2, y: card.spot.y + 8 };
  };
  return (
    <svg
      aria-hidden
      viewBox={`${left - 60} ${top - 60} ${right - left + 120} ${bottom - top + 120}`}
      className="size-full"
    >
      {cards.map(({ id, spot, image }) => (
        <rect
          key={id}
          {...spot}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          fill={image ? '#4a5358' : '#d9caa5'}
        />
      ))}
      {threads.map((thread) => {
        const from = center(thread.a);
        const to = center(thread.b);
        if (thread.cut || !from || !to) return null;
        return (
          <line
            key={`${thread.a}-${thread.b}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="#c0392b"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}

/** O mural em tela cheia, só para ver: arrastar passeia e a pinça amplia. */
function MuralView({
  campaignId,
  cards,
  threads,
  onClose,
}: {
  campaignId: string;
  cards: readonly MuralCard[];
  threads: readonly MuralThread[];
  onClose: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = cards.find((card) => card.id === openId);
  const links = useMemo(
    () =>
      threads
        .filter((thread) => !thread.cut)
        .map(({ a, b, label }) => ({ from: a, to: b, label, kind: 'fio' as const })),
    [threads],
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-0 left-0 flex h-dvh max-w-none translate-0 flex-col gap-0 rounded-none p-0 pt-[env(safe-area-inset-top)] sm:max-w-none"
      >
        <PinBoard
          label="Mural da campanha"
          listLabel="Cartões do mural"
          className="min-h-0 flex-1 rounded-none border-0"
          cards={cards}
          links={links}
          busy={openId !== null}
          paper={(card) => card.kind}
          face={(card) => <CardFace campaignId={campaignId} card={card} />}
          onOpen={setOpenId}
          empty={null}
          tools={
            <>
              <DialogClose asChild>
                <Button variant="ghost" size="icon" className="size-11" aria-label="Fechar o mural">
                  <ArrowLeftIcon />
                </Button>
              </DialogClose>
              <DialogTitle className="font-heading text-xl font-semibold">Mural</DialogTitle>
            </>
          }
        />
        {opened && !opened.document && (
          <MuralCardDialog
            campaignId={campaignId}
            card={opened}
            editable={false}
            fresh={false}
            onClose={() => setOpenId(null)}
            onRemove={() => undefined}
          />
        )}
        <DocumentReader document={opened?.document ?? null} onClose={() => setOpenId(null)} />
      </DialogContent>
    </Dialog>
  );
}
