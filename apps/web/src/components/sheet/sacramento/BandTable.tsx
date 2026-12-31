import type { Campaign, SystemTemplate } from '@tabula/domain';
import { BandBoard } from './BandPage';
import { lookOf } from './look';
import './sacramento.css';

/** O bando na tela do Juiz. As fichas de NPC da campanha podem entrar nele. */
export const BandTable = ({
  campaign,
  template,
}: {
  campaign: Campaign;
  template: SystemTemplate | undefined;
}) => (
  <div className="sac sac-folha rounded-md" {...lookOf({})}>
    <div className="miolo">
      <BandBoard
        campaignId={campaign.id}
        npcs={[...(campaign.bestiary ?? []), ...(template?.bestiary ?? [])]}
      />
    </div>
  </div>
);
