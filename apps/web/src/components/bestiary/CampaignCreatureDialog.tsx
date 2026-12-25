import type { Creature, CustomDie } from '@tabula/domain';
import { useServices } from '@/app/services-context';
import { CreatureDialog } from './CreatureDialog';

/** Criar ou editar uma criatura do bestiário da campanha, com retrato. */
export function CampaignCreatureDialog({
  campaignId,
  ...props
}: {
  campaignId: string;
  creature: Creature | null;
  title: string;
  checkDice?: string | undefined;
  dice?: readonly CustomDie[] | undefined;
  onClose: () => void;
}) {
  const { campaigns } = useServices();
  return (
    <CreatureDialog
      {...props}
      campaignId={campaignId}
      onSave={async (creature, portrait) => {
        const result = await campaigns.saveCreature(campaignId, creature, portrait);
        return result.ok ? null : result.error.message;
      }}
    />
  );
}
