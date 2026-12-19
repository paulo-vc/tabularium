import type { MuralImage as ImageInfo } from '@tabula/domain';
import { useServices } from '@/app/services-context';
import { useImageUrl } from '@/components/live/CutsceneOverlay';
import { cn } from '@/lib/utils';

/** Imagem de um cartão. O lugar dela já fica reservado enquanto ela não chega. */
export function MuralImage({
  campaignId,
  image,
  className,
}: {
  campaignId: string;
  image: ImageInfo;
  className?: string;
}) {
  const { mural } = useServices();
  const url = useImageUrl(
    () => mural.image(campaignId, image.hash),
    [mural, campaignId, image.hash],
  );
  const aspectRatio = `${image.width} / ${image.height}`;
  return url ? (
    <img src={url} alt="" draggable={false} style={{ aspectRatio }} className={className} />
  ) : (
    <span
      style={{ aspectRatio }}
      className={cn('grid place-items-center bg-black/10 text-xs', className)}
    >
      Imagem a caminho
    </span>
  );
}
