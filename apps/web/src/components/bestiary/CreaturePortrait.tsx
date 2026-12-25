import type { Creature } from '@tabula/domain';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { portraitId } from '@/app/campaigns';
import { useServices } from '@/app/services-context';
import { FullImage, ON_IMAGE } from '@/components/campaign/FullImage';
import { useImageUrl } from '@/components/live/CutsceneOverlay';
import { useLiveSession } from '@/components/live/use-live-session';
import { Button } from '@/components/ui/button';

/** Endereço do retrato guardado na campanha; `undefined` sem retrato ou enquanto carrega. */
export function usePortraitUrl(campaignId: string | undefined, hash: string | undefined) {
  const { gallery } = useServices();
  return useImageUrl(
    async () => (campaignId && hash ? await gallery.get(campaignId, portraitId(hash)) : undefined),
    [gallery, campaignId, hash],
  );
}

/** O retrato na ficha da criatura. Tocar o abre inteiro, e dali o Mestre o mostra à mesa. */
export function CreaturePortrait({
  campaignId,
  creature,
}: {
  campaignId: string;
  creature: Creature;
}) {
  const { session } = useServices();
  const live = useLiveSession();
  const url = usePortraitUrl(campaignId, creature.portrait);
  const [open, setOpen] = useState(false);
  if (!creature.portrait) return null;
  const { portrait } = creature;
  const inSession = live.kind === 'mestre' && live.campaignId === campaignId;
  const showing = inSession && live.cutscene?.hash === portrait;
  const show = async () => {
    const result = await session.showCutscene(campaignId, portraitId(portrait), creature.name);
    if (!result.ok) toast.error('Não foi possível mostrar', { description: result.error.message });
  };
  return (
    <>
      <button
        type="button"
        aria-label={`Ver o retrato de ${creature.name}`}
        className="focus-visible:ring-ring bg-muted block aspect-4/5 w-full overflow-hidden rounded-md outline-none focus-visible:ring-2"
        onClick={() => setOpen(true)}
      >
        {url && <img src={url} alt="" className="size-full object-cover object-top" />}
      </button>
      <FullImage
        open={open}
        url={url}
        title={creature.name}
        onClose={() => setOpen(false)}
        actions={
          inSession && (
            <Button
              variant="ghost"
              className={ON_IMAGE}
              onClick={() => (showing ? session.hideCutscene(campaignId) : void show())}
            >
              {showing ? <EyeOffIcon /> : <EyeIcon />}
              {showing ? 'Parar de mostrar' : 'Mostrar à mesa'}
            </Button>
          )
        }
      />
    </>
  );
}

/** O rosto da criatura na ordem de turno; sem retrato, o que vier em `fallback`. */
export function CreatureFace({
  campaignId,
  creature,
  fallback,
}: {
  campaignId: string;
  creature: Creature | undefined;
  fallback: ReactNode;
}) {
  const url = usePortraitUrl(campaignId, creature?.portrait);
  if (!url) return fallback;
  return (
    <img
      src={url}
      alt="Criatura"
      className="size-8 shrink-0 rounded-full bg-black object-cover object-top"
    />
  );
}
