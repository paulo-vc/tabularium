import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpenIcon,
  Columns3Icon,
  FeatherIcon,
  WaypointsIcon,
  type LucideIcon,
} from 'lucide-react';
import { useServices } from '@/app/services-context';
import { GameMasterJournal } from '@/components/campaign/JournalPanel';
import { TabBar, type TabItem } from '@/components/TabBar';
import { StoryBoard } from './StoryBoard';
import { StoryCanvas } from './StoryCanvas';
import { StoryWriter } from './StoryWriter';

export type StoryPart = 'escrever' | 'canvas' | 'colunas' | 'diario';

const part = (id: StoryPart, name: string, Icon: LucideIcon): TabItem<StoryPart> => ({
  id,
  label: (
    <>
      <Icon className="size-4 max-sm:hidden" /> {name}
    </>
  ),
});
const PARTS = [
  part('escrever', 'Escrever', FeatherIcon),
  part('canvas', 'Canvas', WaypointsIcon),
  part('colunas', 'Colunas', Columns3Icon),
  part('diario', 'Diário', BookOpenIcon),
];

/**
 * História da campanha, só do Mestre. As três primeiras partes são jeitos de ver as mesmas
 * notas: em capítulos, soltas no canvas e em colunas. O diário é à parte, e pode ir à mesa.
 */
export function CampaignStory({
  campaignId,
  part: active,
  onPart,
}: {
  campaignId: string;
  part: StoryPart;
  onPart: (part: StoryPart) => void;
}) {
  const { story } = useServices();
  const notes = useLiveQuery(() => story.list(campaignId), [story, campaignId]);
  const outline = useLiveQuery(() => story.outline(campaignId), [story, campaignId]);
  const ready = notes && outline && { campaignId, notes, outline };
  return (
    <>
      <TabBar
        label="Partes da história"
        variant="pilulas"
        tabs={PARTS}
        active={active}
        onChange={onPart}
      />
      {active === 'escrever' && ready && <StoryWriter {...ready} />}
      {active === 'canvas' && ready && <StoryCanvas {...ready} />}
      {active === 'colunas' && ready && <StoryBoard {...ready} />}
      {active === 'diario' && <GameMasterJournal campaignId={campaignId} />}
    </>
  );
}
