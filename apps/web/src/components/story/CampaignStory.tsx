import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpenIcon, Columns3Icon, NotebookPenIcon } from 'lucide-react';
import { useServices } from '@/app/services-context';
import { GameMasterJournal } from '@/components/campaign/JournalPanel';
import { TabBar, type TabItem } from '@/components/TabBar';
import { StoryBoard } from './StoryBoard';
import { StoryNotes } from './StoryNotes';

export type StoryPart = 'quadro' | 'notas' | 'diario';

const PARTS: TabItem<StoryPart>[] = [
  {
    id: 'quadro',
    label: (
      <>
        <Columns3Icon className="size-4" /> Quadro
      </>
    ),
  },
  {
    id: 'notas',
    label: (
      <>
        <NotebookPenIcon className="size-4" /> Notas
      </>
    ),
  },
  {
    id: 'diario',
    label: (
      <>
        <BookOpenIcon className="size-4" /> Diário
      </>
    ),
  },
];

/** História da campanha, só do Mestre: o quadro, as notas e o diário (que pode ir à mesa). */
export function CampaignStory({
  campaignId,
  part,
  onPart,
}: {
  campaignId: string;
  part: StoryPart;
  onPart: (part: StoryPart) => void;
}) {
  const { story } = useServices();
  const notes = useLiveQuery(() => story.list(campaignId), [story, campaignId]);
  const columns = useLiveQuery(() => story.columns(campaignId), [story, campaignId]);
  const ready = notes && columns;
  return (
    <>
      <TabBar
        label="Partes da história"
        variant="pilulas"
        tabs={PARTS}
        active={part}
        onChange={onPart}
      />
      {part === 'quadro' && ready && (
        <StoryBoard campaignId={campaignId} notes={notes} columns={columns} />
      )}
      {part === 'notas' && ready && (
        <StoryNotes campaignId={campaignId} notes={notes} columns={columns} />
      )}
      {part === 'diario' && <GameMasterJournal campaignId={campaignId} />}
    </>
  );
}
