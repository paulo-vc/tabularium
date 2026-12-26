import { canEditMuralCard, type Campaign, type MuralCard, type MuralKind } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileTextIcon, ImageIcon, PlusIcon, SearchIcon, UserIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import type { NewMuralCard } from '@/app/mural';
import { useServices } from '@/app/services-context';
import { PinBoard, type PinBoardHandle } from '@/components/canvas/PinBoard';
import { DocumentReader } from '@/components/documents/DocumentReader';
import { StoryImageDialog } from '@/components/story/StoryImage';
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
import { campaignPath } from '@/lib/campaign-path';
import type { Point } from '@/lib/canvas-view';
import { cn } from '@/lib/utils';
import { MuralCardDialog } from './MuralCardDialog';
import { MuralImage } from './MuralImage';
import { useMuralState } from './use-mural';

const KINDS = {
  pista: { label: 'Pista', icon: SearchIcon, fresh: 'Nova pista' },
  pessoa: { label: 'Pessoa', icon: UserIcon, fresh: 'Nova pessoa' },
  imagem: { label: 'Imagem', icon: ImageIcon, fresh: 'Imagem' },
  documento: { label: 'Documento', icon: FileTextIcon, fresh: 'Documento' },
} satisfies Record<MuralKind, unknown>;

/**
 * Mural de investigação: o quadro que o Mestre e os jogadores montam juntos. Todos arrastam e
 * ligam os cartões; o que está escrito neles, só quem colocou e o Mestre mudam.
 */
export function CampaignMural({
  campaign,
  userId,
  cardId,
}: {
  campaign: Campaign;
  userId: string;
  /** O cartão que veio no endereço: o quadro abre nele. */
  cardId?: string | undefined;
}) {
  const { mural } = useServices();
  const [, navigate] = useLocation();
  const [focus] = useState(cardId);
  const board = useRef<PinBoardHandle>(null);
  const file = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<{ id: string; fresh: boolean } | null>(null);
  const [removing, setRemoving] = useState<MuralCard | null>(null);
  const [choosingImage, setChoosingImage] = useState(false);
  const content = useLiveQuery(() => mural.get(campaign.id), [mural, campaign.id]);
  const threads = content?.threads;
  const links = useMemo(
    () =>
      (threads ?? [])
        .filter((thread) => !thread.cut)
        .map(({ a, b, label }) => ({ from: a, to: b, label, kind: 'fio' as const })),
    [threads],
  );
  // O endereço volta a ser o do mural: abrir de novo mostra o quadro inteiro.
  useEffect(() => {
    if (cardId) navigate(campaignPath(campaign.id, 'mural'), { replace: true });
  }, [cardId, campaign.id, navigate]);
  if (!content) return null;

  const isGm = userId === campaign.gmId;
  const editable = (card: MuralCard) => canEditMuralCard(card, userId, campaign.gmId);
  const opened = open && content.cards.find((card) => card.id === open.id);
  const spot = () => board.current?.emptySpot() ?? { x: 0, y: 0 };

  const add = async (kind: 'pista' | 'pessoa', at: Point = spot()) => {
    const input: NewMuralCard = { kind, title: KINDS[kind].fresh, spot: at };
    const added = await mural.add(campaign.id, input);
    if (added.ok) setOpen({ id: added.value.id, fresh: true });
    else toast.error('Não foi possível criar o cartão', { description: added.error.message });
  };
  const addFromGallery = async (imageId: string) => {
    const pinned = await mural.pinImage(campaign.id, imageId, spot());
    if (pinned.ok) setOpen({ id: pinned.value.card.id, fresh: pinned.value.fresh });
    else toast.error('Não foi possível usar a imagem', { description: pinned.error.message });
  };
  const addImage = async (image: Blob, title: string) => {
    const added = await mural.addImage(campaign.id, image, {
      title: title.trim().slice(0, 100).trim() || KINDS.imagem.fresh,
      spot: spot(),
    });
    if (added.ok) setOpen({ id: added.value.id, fresh: true });
    else toast.error('Não foi possível usar a imagem', { description: added.error.message });
  };

  return (
    <section aria-label="Mural" className="space-y-2">
      <MuralStatus campaignId={campaign.id} isGm={isGm} />
      <PinBoard
        ref={board}
        label="Mural da campanha"
        listLabel="Cartões do mural"
        // No celular, acaba antes do botão do chat; a barra da sessão do Mestre ocupa mais.
        className={cn(
          'h-[calc(100dvh-17.5rem)]',
          isGm ? 'max-md:h-[calc(100dvh-24.5rem)]' : 'max-md:h-[calc(100dvh-20rem)]',
        )}
        cards={content.cards}
        focus={focus}
        links={links}
        busy={open !== null || removing !== null || choosingImage}
        openLabel="Abrir"
        paper={(card) => card.kind}
        face={(card) => <CardFace campaignId={campaign.id} card={card} />}
        options={(card) =>
          editable(card) && (
            <DropdownMenuItem onSelect={() => setRemoving(card)}>Tirar do mural</DropdownMenuItem>
          )
        }
        onOpen={(id) => setOpen({ id, fresh: false })}
        onMove={(id, to) => void mural.move(campaign.id, id, to)}
        onThread={(from, to, thread) => void mural.thread(campaign.id, from, to, thread)}
        onAdd={(at) => void add('pista', at)}
        empty={
          <>
            <p className="font-heading text-xl tracking-wide uppercase">Mural vazio</p>
            <p className="max-w-sm opacity-75">
              Toque duas vezes em qualquer lugar para prender uma pista. Também dá para fixar aqui
              imagens, anotações da ficha e documentos.
            </p>
          </>
        }
        tools={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm">
                <PlusIcon /> Cartão
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-44"
              onCloseAutoFocus={(event) => event.preventDefault()}
            >
              <DropdownMenuItem onSelect={() => void add('pista')}>
                <SearchIcon /> Pista
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void add('pessoa')}>
                <UserIcon /> Pessoa
              </DropdownMenuItem>
              {/* O Mestre também escolhe entre as imagens do Acervo. */}
              <DropdownMenuItem
                onSelect={() => (isGm ? setChoosingImage(true) : file.current?.click())}
              >
                <ImageIcon /> Imagem
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />
      <input
        ref={file}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label="Escolher imagem para o mural"
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          event.target.value = '';
          if (chosen) void addImage(chosen, chosen.name.replace(/\.[^.]+$/, ''));
        }}
      />

      {opened && !opened.document && (
        <MuralCardDialog
          campaignId={campaign.id}
          card={opened}
          editable={editable(opened)}
          fresh={open.fresh}
          onClose={() => setOpen(null)}
          onRemove={() => setRemoving(opened)}
        />
      )}
      <DocumentReader document={opened?.document ?? null} onClose={() => setOpen(null)} />
      {choosingImage && (
        <StoryImageDialog
          campaignId={campaign.id}
          description="Todos na campanha veem a imagem escolhida."
          onClose={() => setChoosingImage(false)}
          onPick={(image) => void addFromGallery(image.id)}
        />
      )}
      <AlertDialog
        open={removing !== null}
        onOpenChange={(next) => {
          if (!next) setRemoving(null);
        }}
      >
        {removing && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Tirar "{removing.title}" do mural?</AlertDialogTitle>
              <AlertDialogDescription>
                O cartão e os fios dele saem do mural de todos.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setOpen(null);
                  void mural.remove(campaign.id, removing.id);
                }}
              >
                Tirar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </section>
  );
}

/** Se o que se faz no mural aparece para todos agora. */
function MuralStatus({ campaignId, isGm }: { campaignId: string; isGm: boolean }) {
  const { state, people } = useMuralState(campaignId);
  const text = {
    'ao-vivo': `Ao vivo: a sessão ${isGm ? '' : 'do Mestre '}está aberta.${people > 1 ? ` ${people} pessoas na mesa.` : ''}`,
    chegando: 'Esperando o mural do Mestre…',
    fechado:
      'Sessão fechada: o que você mudar fica no seu aparelho e entra no mural de todos na próxima sessão.',
  }[state];
  return (
    <p role="status" className="text-muted-foreground flex items-baseline gap-2 text-sm">
      <span
        aria-hidden
        className={cn(
          'size-2 shrink-0 rounded-full',
          state === 'ao-vivo' ? 'bg-(--sucesso,#2f7a4e)' : 'bg-amber-500',
        )}
      />
      {text}
    </p>
  );
}

export function CardFace({ campaignId, card }: { campaignId: string; card: MuralCard }) {
  const { label, icon: Icon } = KINDS[card.kind];
  const text = card.document?.body ?? card.text;
  return (
    <>
      {card.image && (
        <MuralImage
          campaignId={campaignId}
          image={card.image}
          className="pointer-events-none mb-2 max-h-40 w-full object-cover"
        />
      )}
      <span className={cn('mural-titulo block wrap-anywhere', !card.image && 'pr-5')}>
        {card.title}
      </span>
      {text && (
        <span className="canvas-trecho mt-1 line-clamp-4 whitespace-pre-line text-[0.8125rem]">
          {text}
        </span>
      )}
      <span className="mural-autor mt-2 flex items-center gap-1">
        <Icon aria-label={label} className="size-3 shrink-0" />
        <span className="truncate">{card.author.name}</span>
      </span>
    </>
  );
}
