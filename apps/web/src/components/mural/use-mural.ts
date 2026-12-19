import { toast } from 'sonner';
import type { NewMuralCard } from '@/app/mural';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';

/** Como está o mural agora: ao vivo (e com quantas pessoas), chegando ou só neste aparelho. */
export function useMuralState(campaignId: string | undefined): {
  state: 'ao-vivo' | 'chegando' | 'fechado';
  people: number;
} {
  const live = useLiveSession();
  if (live.kind === 'nenhuma' || live.campaignId !== campaignId) {
    return { state: 'fechado', people: 0 };
  }
  if (live.kind === 'mestre') {
    return { state: 'ao-vivo', people: live.players.filter((p) => p.online).length + 1 };
  }
  if (live.muralLive) return { state: 'ao-vivo', people: live.peers.length + 2 };
  return { state: live.status.state === 'conectado' ? 'chegando' : 'fechado', people: 0 };
}

/** Fixa uma anotação ou um documento no mural e conta o que aconteceu. */
export function usePinToMural(campaignId: string | undefined) {
  const { mural } = useServices();
  const { state } = useMuralState(campaignId);
  return async (input: NewMuralCard & { source: string }) => {
    if (!campaignId) return;
    const pinned = await mural.pin(campaignId, input);
    if (!pinned.ok) {
      toast.error('Não foi possível fixar no mural', { description: pinned.error.message });
      return;
    }
    const done = pinned.value === 'novo' ? 'Fixado no mural.' : 'O cartão do mural foi atualizado.';
    toast.success(
      state === 'ao-vivo' ? done : `${done} Os outros veem quando a sessão estiver aberta.`,
    );
  };
}
