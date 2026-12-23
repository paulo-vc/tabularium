import { useLiveQuery } from 'dexie-react-hooks';
import { useServices } from '@/app/services-context';
import { ImageGallery } from './ImageGallery';

/** As imagens que o Mestre já mostrou a este jogador, para rever mesmo fora da sessão. */
export function PlayerImages({ campaignId }: { campaignId: string }) {
  const { gallery } = useServices();
  const images = useLiveQuery(() => gallery.received(campaignId), [gallery, campaignId]);
  if (!images) return null;
  return (
    <section aria-label="Imagens">
      {images.length === 0 ? (
        <p className="text-muted-foreground rounded-md border border-dashed px-4 py-10 text-center text-sm text-balance">
          Nenhuma imagem ainda. As que o Mestre mostrar ficam guardadas aqui.
        </p>
      ) : (
        <ImageGallery campaignId={campaignId} images={images} actions={() => null} />
      )}
    </section>
  );
}
