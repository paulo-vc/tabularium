import { boardShip } from '@tabula/domain';
import { useEffect } from 'react';
import { useServices } from '@/app/services-context';

/** Põe o personagem na nave ou no bando da campanha, com o nome e a função de agora. */
export function useBoarding(campaignId: string | undefined, name: string, role: string) {
  const { ship } = useServices();
  useEffect(() => {
    if (!campaignId) return;
    void ship
      .change(campaignId, (current, actor) =>
        boardShip(current, actor, { name, role: role.slice(0, 100), spirit: 0 }),
      )
      .catch((error: unknown) => console.error('Falha ao entrar no bando', error));
  }, [ship, campaignId, name, role]);
}
