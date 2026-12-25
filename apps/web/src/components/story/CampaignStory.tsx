import { countStoryTags, type Campaign, type SystemTemplate } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpenIcon,
  Columns3Icon,
  FeatherIcon,
  OrbitIcon,
  WaypointsIcon,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { CreatureCard } from '@/components/bestiary/CreatureCard';
import { CreaturePortrait } from '@/components/bestiary/CreaturePortrait';
import { GameMasterJournal } from '@/components/campaign/JournalPanel';
import { CodexPageDialog } from '@/components/codex/CodexPageDialog';
import { TabBar, type TabItem } from '@/components/TabBar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { campaignPath, oneOf, type CampaignPlace } from '@/lib/campaign-path';
import { preloadStoryEditor } from './lazy-editor';
import { StoryBoard } from './StoryBoard';
import { StoryCanvas } from './StoryCanvas';
import { StoryGraphView } from './StoryGraphView';
import { StoryHubContext, type LibraryPage, type StoryHub } from './story-hub';
import { StorySwitcher } from './StorySwitcher';
import { StoryWriter } from './StoryWriter';

const PART_IDS = ['escrever', 'canvas', 'grafo', 'colunas', 'diario'] as const;
type StoryPart = (typeof PART_IDS)[number];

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
  part('grafo', 'Grafo', OrbitIcon),
  part('colunas', 'Colunas', Columns3Icon),
  part('diario', 'Diário', BookOpenIcon),
];

/**
 * História da campanha, só do Mestre. Escrever, canvas, grafo e colunas são jeitos de ver as
 * mesmas notas. O diário é à parte, e pode ir à mesa.
 */
export function CampaignStory({
  campaign,
  template,
  place,
}: {
  campaign: Campaign;
  template: SystemTemplate | undefined;
  place: CampaignPlace;
}) {
  const { story } = useServices();
  useEffect(preloadStoryEditor, []);
  const [, navigate] = useLocation();
  const campaignId = campaign.id;
  const notes = useLiveQuery(() => story.list(campaignId), [story, campaignId]);
  const outline = useLiveQuery(() => story.outline(campaignId), [story, campaignId]);
  const [query, setQuery] = useState('');
  const [consulted, setConsulted] = useState<LibraryPage | null>(null);
  const [switching, setSwitching] = useState(false);
  // Um capítulo aberto (`/historia/capitulo/:id`) também é Escrever.
  const active = oneOf(PART_IDS, place.part) ?? 'escrever';

  const codex = template?.codex;
  const creatures = useMemo(
    () => [...(campaign.bestiary ?? []), ...(template?.bestiary ?? [])],
    [campaign.bestiary, template?.bestiary],
  );
  const hub = useMemo<StoryHub>(
    () => ({
      pages: [
        ...(notes ?? []).map((note): LibraryPage => ({ ...note, from: 'nota' })),
        ...(codex ?? []).map((page): LibraryPage => ({
          ...page,
          category: 'Códice',
          from: 'codice',
        })),
        ...creatures.map((creature): LibraryPage => ({
          id: creature.id,
          title: creature.name,
          category: 'Bestiário',
          body: creature.text ?? '',
          from: 'bestiario',
        })),
      ],
      tags: countStoryTags(notes ?? []).map(({ tag }) => tag),
      consult: setConsulted,
      searchTag: (tag) => {
        setQuery(`#${tag}`);
        navigate(campaignPath(campaignId, 'historia', 'escrever'));
      },
    }),
    [notes, codex, creatures, campaignId, navigate],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'o') return;
      event.preventDefault();
      setSwitching(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const creature =
    consulted?.from === 'bestiario' ? creatures.find((c) => c.id === consulted.id) : undefined;
  const ready = notes && outline && { campaignId, notes, outline };
  return (
    <StoryHubContext value={hub}>
      <TabBar
        label="Partes da história"
        variant="pilulas"
        tabs={PARTS}
        active={active}
        onChange={(next) => navigate(campaignPath(campaignId, 'historia', next))}
      />
      {active === 'escrever' && ready && (
        <StoryWriter {...ready} place={place} query={query} onQuery={setQuery} />
      )}
      {active === 'canvas' && ready && <StoryCanvas {...ready} />}
      {active === 'grafo' && ready && <StoryGraphView {...ready} />}
      {active === 'colunas' && ready && <StoryBoard {...ready} />}
      {active === 'diario' && <GameMasterJournal campaignId={campaignId} />}

      {switching && ready && <StorySwitcher {...ready} onClose={() => setSwitching(false)} />}
      <CodexPageDialog
        page={consulted?.from === 'codice' ? consulted : null}
        pages={codex ?? []}
        onClose={() => setConsulted(null)}
      />
      <Dialog open={creature !== undefined} onOpenChange={(open) => !open && setConsulted(null)}>
        {creature && (
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-heading text-2xl tracking-wide uppercase">
                {creature.name}
              </DialogTitle>
              <DialogDescription>{creature.kind ?? 'Bestiário'}</DialogDescription>
            </DialogHeader>
            <CreatureCard
              creature={creature}
              header={false}
              portrait={
                creature.portrait && (
                  <CreaturePortrait campaignId={campaignId} creature={creature} />
                )
              }
            />
          </DialogContent>
        )}
      </Dialog>
    </StoryHubContext>
  );
}
