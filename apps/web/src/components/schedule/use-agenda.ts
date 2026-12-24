import { isSessionOver, type Attendance } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import type { AgendaItem } from '@/app/schedule';
import { useServices } from '@/app/services-context';
import { useNow } from '@/components/friends/use-friends';
import { useDeviceId } from '@/components/use-device';

/** Uma cor por campanha, para achar a mesa de relance. O nome vai sempre junto. */
const COLORS = ['#d4af37', '#5f9ea0', '#c8694a', '#8a9f52', '#9b7fb5', '#b8788c'] as const;

export interface AgendaEntry extends AgendaItem {
  color: string;
}

/** As sessões marcadas em todas as campanhas deste aparelho. `undefined` ao carregar. */
export function useAgenda(now: number): AgendaEntry[] | undefined {
  const { schedule } = useServices();
  const me = useDeviceId();
  const items = useLiveQuery(
    async () => (me === undefined ? undefined : schedule.agenda(me)),
    [schedule, me],
  );
  if (!items) return undefined;
  const order = [...new Map(items.map(({ campaign }) => [campaign.id, campaign])).values()]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map(({ id }) => id);
  return items
    .filter(({ session }) => !isSessionOver(session, now))
    .map((item) => ({
      ...item,
      color: COLORS[order.indexOf(item.campaign.id) % COLORS.length] ?? COLORS[0],
    }));
}

export { useNow };

export const ATTENDANCE_LABELS: Record<Attendance, string> = {
  vou: 'Vou',
  talvez: 'Talvez',
  nao: 'Não vou',
};
