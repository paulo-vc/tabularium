import { friendName } from '@tabula/domain';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';

const TOAST_ID = 'convite-de-amigo';
const SHEET_TOAST_ID = 'ficha-de-amigo';

/** Convite ou ficha de um amigo em qualquer tela. No Início, o próprio cartão já mostra. */
export function FriendNotices() {
  const { friends, attention } = useServices();
  const [location, navigate] = useLocation();
  useEffect(() => {
    if (location !== '/') return;
    toast.dismiss(TOAST_ID);
    toast.dismiss(SHEET_TOAST_ID);
  }, [location]);
  useEffect(
    () =>
      friends.onInvite(({ friend, invite }) => {
        const title = `${friendName(friend)} convidou você`;
        attention.notify(title, invite.invite.name);
        if (location === '/') return;
        toast(title, {
          id: TOAST_ID,
          description: invite.invite.name,
          duration: 15_000,
          action: { label: 'Ver', onClick: () => navigate('/') },
        });
      }),
    [friends, attention, location, navigate],
  );
  useEffect(
    () =>
      friends.onSheet(({ kind, friend, sheetName }) => {
        if (kind === 'entregue') {
          toast.success(`${friendName(friend)} recebeu ${sheetName}`);
          return;
        }
        const title = `${friendName(friend)} enviou uma ficha`;
        attention.notify(title, sheetName);
        if (location === '/') return;
        toast(title, {
          id: SHEET_TOAST_ID,
          description: sheetName,
          duration: 15_000,
          action: { label: 'Ver', onClick: () => navigate('/') },
        });
      }),
    [friends, attention, location, navigate],
  );
  return null;
}
