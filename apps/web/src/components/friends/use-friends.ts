import { FRIEND_INVITE_MS, roleOf, type Campaign, type Friend } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { useDeviceId } from '@/components/use-device';
import { isPhoneApp } from '@/lib/open-external';

/** Todos os da lista deste aparelho: amigos, pedidos e bloqueados. `undefined` ao carregar. */
export function useFriendList(): Friend[] | undefined {
  const { friendRepository } = useServices();
  return useLiveQuery(() => friendRepository.list(), [friendRepository]);
}

/** Quantos pedidos de amizade esperam resposta. */
export const useFriendRequests = (): number =>
  useFriendList()?.filter((friend) => friend.status === 'recebido').length ?? 0;

/** A hora, atualizada a cada meio minuto: "no app" e "visto há" mudam sozinhos. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** As campanhas para as quais dá para chamar: a da sessão aberta ou todas em que se é Mestre. */
export function useInviteTargets(): Campaign[] {
  const { campaignRepository } = useServices();
  const live = useLiveSession();
  const deviceId = useDeviceId();
  const campaigns = useLiveQuery(() => campaignRepository.list(), [campaignRepository]);
  // No celular não há como abrir a mesa: quem convida é o computador.
  if (!campaigns || !deviceId || isPhoneApp()) return [];
  const mine = campaigns.filter((c) => c.gmKey && roleOf(c, deviceId) === 'mestre');
  const open = live.kind === 'mestre' && mine.find((c) => c.id === live.campaignId);
  return open ? [open] : mine;
}

/** O convite recebido que ainda espera resposta. */
export const pendingInvite = (friend: Friend, now: number) =>
  friend.status === 'amigo' &&
  friend.received &&
  !friend.received.answered &&
  now - friend.received.at < FRIEND_INVITE_MS
    ? friend.received
    : undefined;
