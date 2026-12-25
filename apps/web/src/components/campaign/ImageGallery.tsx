import type { ImageGroup, StoredImage } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { ImageIcon, PinIcon, XIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { imageSource } from '@/app/mural';
import { useServices } from '@/app/services-context';
import { useImageUrl } from '@/components/live/CutsceneOverlay';
import { TabBar } from '@/components/TabBar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogPortal } from '@/components/ui/dialog';
import { campaignPath } from '@/lib/campaign-path';
import { IMAGE_GROUP_LABELS } from './image-groups';

type Filter = 'todas' | ImageGroup;

/**
 * As imagens da campanha em grade, separadas em NPCs, lugares e mapas. Tocar numa abre a imagem
 * grande, com a descrição, e dali ela vai para o mural. É a mesma para o Mestre (tudo) e o jogador (o que já viu).
 */
export function ImageGallery({
  campaignId,
  images,
  actions,
}: {
  campaignId: string;
  images: readonly StoredImage[];
  /** Os botões embaixo de cada imagem. */
  actions: (image: StoredImage) => ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>('todas');
  const [openId, setOpenId] = useState<string | null>(null);
  const groups = (Object.keys(IMAGE_GROUP_LABELS) as ImageGroup[]).filter((group) =>
    images.some((image) => image.group === group),
  );
  // O grupo aberto pode ter ficado sem imagens.
  const active = filter !== 'todas' && groups.includes(filter) ? filter : 'todas';
  const shown = active === 'todas' ? images : images.filter((image) => image.group === active);
  return (
    <div className="space-y-3">
      {groups.length > 0 && (
        <TabBar
          label="Tipo de imagem"
          variant="pilulas"
          tabs={[
            { id: 'todas' as Filter, label: 'Todas' },
            ...groups.map((group) => ({ id: group, label: IMAGE_GROUP_LABELS[group] })),
          ]}
          active={active}
          onChange={setFilter}
        />
      )}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4" aria-label="Galeria">
        {shown.map((image) => (
          <li key={image.id} className="min-w-0 space-y-1.5">
            <button
              type="button"
              aria-label={`Ver ${image.title || 'imagem'}`}
              className="focus-visible:ring-ring block w-full rounded-md outline-none focus-visible:ring-2"
              onClick={() => setOpenId(image.id)}
            >
              <Thumbnail campaignId={campaignId} image={image} />
            </button>
            <p className="truncate text-sm font-medium" title={image.title}>
              {image.title || 'Sem nome'}
            </p>
            {actions(image)}
          </li>
        ))}
      </ul>
      <ImageViewer
        campaignId={campaignId}
        image={images.find((image) => image.id === openId) ?? null}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}

function Thumbnail({ campaignId, image }: { campaignId: string; image: StoredImage }) {
  const { gallery } = useServices();
  const url = useImageUrl(() => gallery.get(campaignId, image.id), [gallery, campaignId, image.id]);
  return url ? (
    <img src={url} alt="" className="aspect-video w-full rounded-md bg-black object-contain" />
  ) : (
    <span className="bg-muted flex aspect-video w-full items-center justify-center rounded-md">
      <ImageIcon className="text-muted-foreground size-6" />
    </span>
  );
}

const ON_IMAGE = 'text-white hover:bg-white/10 hover:text-white dark:hover:bg-white/10';

/** A imagem grande, com o nome e a descrição. */
function ImageViewer({
  campaignId,
  image,
  onClose,
}: {
  campaignId: string;
  image: StoredImage | null;
  onClose: () => void;
}) {
  const { gallery } = useServices();
  const url = useImageUrl(
    async () => (image ? await gallery.get(campaignId, image.id) : undefined),
    [gallery, campaignId, image?.id],
  );
  return (
    <Dialog open={image !== null} onOpenChange={(open) => !open && onClose()}>
      {image && (
        <DialogPortal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white outline-none"
          >
            <div className="flex shrink-0 justify-end gap-1 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
              <PinImage campaignId={campaignId} image={image} />
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" className={ON_IMAGE}>
                  <XIcon /> Fechar
                </Button>
              </DialogPrimitive.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="grid min-h-full content-center justify-items-center gap-3">
                {url && (
                  <img
                    src={url}
                    alt={image.caption || image.title}
                    className="max-h-[75dvh] max-w-full rounded-md object-contain"
                  />
                )}
                <DialogPrimitive.Title className="text-center text-2xl">
                  {image.title || 'Sem nome'}
                </DialogPrimitive.Title>
                {image.caption && (
                  <p className="max-w-2xl text-center whitespace-pre-wrap text-white/80">
                    {image.caption}
                  </p>
                )}
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPortal>
      )}
    </Dialog>
  );
}

/** Fixa a imagem no mural e abre o quadro nela. Se já está lá, só abre. */
function PinImage({ campaignId, image }: { campaignId: string; image: StoredImage }) {
  const { mural } = useServices();
  const [, navigate] = useLocation();
  const [pinning, setPinning] = useState(false);
  const pinned = useLiveQuery(async () => {
    const source = imageSource(image.hash);
    return (await mural.get(campaignId)).cards.some((card) => card.source === source);
  }, [mural, campaignId, image.hash]);
  const pin = async () => {
    setPinning(true);
    const result = await mural.pinImage(campaignId, image.id);
    setPinning(false);
    if (result.ok) navigate(campaignPath(campaignId, 'mural', result.value.card.id));
    else toast.error('Não foi possível fixar no mural', { description: result.error.message });
  };
  return (
    <Button
      variant="ghost"
      className={ON_IMAGE}
      disabled={pinned === undefined || pinning}
      onClick={() => void pin()}
    >
      <PinIcon /> {pinned ? 'Ver no mural' : 'Fixar no mural'}
    </Button>
  );
}
