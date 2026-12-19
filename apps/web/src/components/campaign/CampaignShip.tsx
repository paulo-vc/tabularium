import type { Campaign, CompiledTemplate } from '@tabula/domain';
import { useRoller } from '@/components/live/use-roller';
import { Folio } from '@/components/sheet/one-piece/parts';
import { ShipPanel } from '@/components/sheet/one-piece/ShipPanel';

/** O navio do bando no painel do Mestre. Os jogadores o abrem na própria ficha. */
export function CampaignShip({
  campaign,
  compiled,
}: {
  campaign: Campaign;
  compiled: CompiledTemplate;
}) {
  const roller = useRoller(compiled);
  return (
    <Folio theme="mar">
      <ShipPanel
        campaignId={campaign.id}
        gmId={campaign.gmId}
        userId={campaign.gmId}
        theme="mar"
        roller={roller}
      />
    </Folio>
  );
}
