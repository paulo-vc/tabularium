import type { WorldCalendar } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useServices } from '@/app/services-context';

/** O calendário do mundo da campanha: `null` se não tem, `undefined` enquanto carrega. */
export function useWorldCalendar(campaignId: string): WorldCalendar | null | undefined {
  const { world } = useServices();
  return useLiveQuery(async () => (await world.get(campaignId)) ?? null, [world, campaignId]);
}
