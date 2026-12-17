import { tableOf, type Campaign, type Friend } from '@tabula/domain';
import { friendTableId } from '@tabula/sync';
import { CheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Por quanto tempo aparece "Convite enviado"; depois dá para chamar de novo (ms). */
const SENT_MS = 60 * 60_000;

/**
 * Chama um amigo para a campanha. Com mais de uma possível, pergunta qual; sem nenhuma, não
 * aparece.
 */
export function InviteFriendButton({
  friend,
  campaigns,
  now,
}: {
  friend: Friend;
  campaigns: readonly Campaign[];
  now: number;
}) {
  const { friends } = useServices();
  const invite = async (campaign: Campaign) => {
    const result = await friends.invite(friend.code, campaign.id);
    if (!result.ok) toast.error(result.error.message);
  };
  const [first] = campaigns;
  if (!first) return null;
  const table = tableOf(friend, now);
  if (table && campaigns.some((campaign) => friendTableId(campaign.id) === table.id)) {
    return (
      <span className="text-muted-foreground shrink-0 text-sm max-sm:sr-only">Já está na mesa</span>
    );
  }
  const { sent } = friend;
  if (
    sent &&
    now - sent.at < SENT_MS &&
    campaigns.some((campaign) => campaign.id === sent.invite.campaignId)
  ) {
    return (
      <span className="flex shrink-0 items-center gap-1.5 text-sm text-(--sucesso)">
        <CheckIcon aria-hidden className="size-4" /> Convite enviado
      </span>
    );
  }
  if (campaigns.length === 1) {
    return (
      <Button variant="outline" size="lg" className="px-3.5" onClick={() => void invite(first)}>
        Convidar
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="lg" className="px-3.5">
          Convidar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48">
        {campaigns.map((campaign) => (
          <DropdownMenuItem key={campaign.id} onSelect={() => void invite(campaign)}>
            {campaign.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
