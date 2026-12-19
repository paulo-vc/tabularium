import type { StoredImage } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { ImagePlusIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useImageUrl } from '@/components/live/CutsceneOverlay';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/** Imagem da galeria. Se ela foi apagada do Acervo, nada aparece. */
export function StoryImage({
  campaignId,
  imageId,
  className,
}: {
  campaignId: string;
  imageId: string;
  className?: string;
}) {
  const { gallery } = useServices();
  const url = useImageUrl(() => gallery.get(campaignId, imageId), [gallery, campaignId, imageId]);
  return url ? <img src={url} alt="" draggable={false} className={className} /> : null;
}

/** Escolhe uma imagem da galeria da campanha ou traz uma nova para ela. */
export function StoryImageDialog({
  campaignId,
  description = 'As imagens são as mesmas do Acervo. Os jogadores só veem as que você mostrar.',
  onPick,
  onClose,
}: {
  campaignId: string;
  description?: string;
  onPick: (image: StoredImage) => void;
  onClose: () => void;
}) {
  const { gallery } = useServices();
  const images = useLiveQuery(() => gallery.list(campaignId), [gallery, campaignId]);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = (image: StoredImage) => {
    onPick(image);
    onClose();
  };
  const add = async (file: File) => {
    setBusy(true);
    const title = file.name.replace(/\.[^.]+$/, '').slice(0, 100) || 'Imagem';
    const added = await gallery.add(campaignId, file, { title, caption: '' });
    setBusy(false);
    if (added.ok) pick(added.value);
    else toast.error('Não foi possível usar a imagem', { description: added.error.message });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Escolher imagem</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Button
          className="justify-self-start"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <ImagePlusIcon /> Imagem deste aparelho
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          aria-label="Escolher arquivo de imagem"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void add(file);
          }}
        />
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Imagens do Acervo">
          {images?.map((image) => (
            <li key={image.id}>
              <button
                type="button"
                className="hover:border-foreground/40 w-full space-y-1 rounded-md border p-1.5 text-left"
                onClick={() => pick(image)}
              >
                <StoryImage
                  campaignId={campaignId}
                  imageId={image.id}
                  className="aspect-video w-full rounded-sm object-cover"
                />
                <span className="block truncate text-sm">{image.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
