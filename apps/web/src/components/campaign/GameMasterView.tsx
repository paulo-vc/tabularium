import type { Campaign } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArchiveIcon,
  BookOpenIcon,
  DicesIcon,
  ImageIcon,
  LibraryBigIcon,
  MusicIcon,
  SettingsIcon,
  SkullIcon,
  SwordsIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import { useDiceAccent } from '@/components/live/use-dice-table';
import { systemTheme } from '@/components/use-system-accent';
import { CampaignBestiary } from '@/components/bestiary/CampaignBestiary';
import { CampaignCoverEditor } from '@/components/campaign/CampaignCover';
import { CodexReader } from '@/components/codex/CodexReader';
import { CutscenePanel } from '@/components/campaign/CutscenePanel';
import { MusicPanel } from '@/components/campaign/MusicPanel';
import { InviteButton } from '@/components/friends/CampaignInviteDialog';
import { DangerZone } from '@/components/campaign/DangerZone';
import { GameMasterInitiative } from '@/components/live/InitiativePanel';
import { RollLog } from '@/components/live/RollLog';
import { GameMasterSeals, RequestRollDialog } from '@/components/live/SealPanels';
import { GameMasterPlayers, GameMasterSessionBar } from '@/components/live/SessionPanels';
import { useLiveSession } from '@/components/live/use-live-session';
import { CampaignStory, type StoryPart } from '@/components/story/CampaignStory';
import { TabBar, type TabItem } from '@/components/TabBar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Tab = 'mesa' | 'combate' | 'rolagens' | 'historia' | 'acervo' | 'consulta' | 'ajustes';
type Collection = 'imagens' | 'musica';
type Reference = 'bestiario' | 'codice';

/** Abas que no computador ficam na coluna da direita (no celular, viram abas). */
const SIDE: readonly Tab[] = ['combate', 'rolagens'];

/**
 * Painel do Mestre. De um lado, as abas (mesa, história, acervo, consulta, ajustes); do outro,
 * uma coluna sempre à vista com o combate e as rolagens, para conduzir a cena sem trocar de aba.
 * No celular, o combate e as rolagens também viram abas.
 */
export function GameMasterView({ campaign }: { campaign: Campaign }) {
  const { catalog } = useServices();
  const live = useLiveSession();
  // Dado dos testes do sistema: o Mestre rola a iniciativa das criaturas com ele ("+3").
  // E os dados do sistema (`4dF`), que também valem ali.
  const template = useLiveQuery(
    () => catalog.get(campaign.templateRef.id),
    [catalog, campaign.templateRef.id],
  );
  const [tab, setTab] = useState<Tab>('mesa');
  // Cada grupo lembra a parte aberta enquanto o Mestre passeia pelas outras abas.
  const [storyPart, setStoryPart] = useState<StoryPart>('quadro');
  const [collection, setCollection] = useState<Collection>('imagens');
  const [reference, setReference] = useState<Reference>('bestiario');
  // Pedir rolagem: aberto pela barra da sessão (todos) ou pelo card de um jogador (só ele).
  const [requesting, setRequesting] = useState<{ to?: string[] } | null>(null);
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const online = active ? live.players.filter((p) => p.online).length : 0;
  const inCombat = active && live.initiative !== null;
  const side = SIDE.includes(tab);
  // No computador, o combate e as rolagens não são abas: o painel ao lado mostra a mesa.
  const main: Tab = side ? 'mesa' : tab;
  const playing = active && live.music?.playing === true;

  const tabs: TabItem<Tab>[] = [
    {
      id: 'mesa',
      label: (
        <>
          <UsersIcon className="size-4" /> Mesa
          {online > 0 && <Badge variant="secondary">{online}</Badge>}
        </>
      ),
    },
    {
      id: 'combate',
      className: 'lg:hidden',
      label: (
        <>
          <SwordsIcon className="size-4" /> Combate
          {inCombat && <span className="size-2 rounded-full bg-(--sucesso,#2f7a4e)" aria-hidden />}
        </>
      ),
    },
    {
      id: 'rolagens',
      className: 'lg:hidden',
      label: (
        <>
          <DicesIcon className="size-4" /> Rolagens
        </>
      ),
    },
    {
      id: 'historia',
      label: (
        <>
          <BookOpenIcon className="size-4" /> História
        </>
      ),
    },
    {
      id: 'acervo',
      label: (
        <>
          <ArchiveIcon className="size-4" /> Acervo
          {playing && <span className="bg-primary size-2 rounded-full" aria-hidden />}
        </>
      ),
    },
    {
      id: 'consulta',
      label: (
        <>
          <LibraryBigIcon className="size-4" /> Consulta
        </>
      ),
    },
    {
      id: 'ajustes',
      label: (
        <>
          <SettingsIcon className="size-4" /> Ajustes
        </>
      ),
    },
  ];
  const collections: TabItem<Collection>[] = [
    {
      id: 'imagens',
      label: (
        <>
          <ImageIcon className="size-4" /> Imagens
        </>
      ),
    },
    {
      id: 'musica',
      label: (
        <>
          <MusicIcon className="size-4" /> Música
          {playing && <span className="bg-primary size-2 rounded-full" aria-hidden />}
        </>
      ),
    },
  ];
  const references: TabItem<Reference>[] = [
    {
      id: 'bestiario',
      label: (
        <>
          <SkullIcon className="size-4" /> Bestiário
        </>
      ),
    },
    {
      id: 'codice',
      label: (
        <>
          <LibraryBigIcon className="size-4" /> Códice
        </>
      ),
    },
  ];

  useDiceAccent(template?.accent);
  return (
    <div className="mesa space-y-4" {...systemTheme(template)}>
      <GameMasterSessionBar campaign={campaign} onRequestRoll={() => setRequesting({})} />
      {active && (
        <RequestRollDialog
          campaignId={campaign.id}
          compiled={compiled}
          players={live.players}
          open={requesting !== null}
          preset={requesting?.to}
          theme={systemTheme(template)}
          onOpenChange={(open) => !open && setRequesting(null)}
        />
      )}
      <TabBar label="Partes da campanha" tabs={tabs} active={tab} onChange={setTab} />
      {/*
        Telas largas: combate e rolagens à esquerda e, no centro, a mesa redonda com os
        jogadores. Telas médias: mesa e, ao lado, combate e rolagens. Celular: abas.
      */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div
          role="tabpanel"
          className={cn('min-w-0 space-y-4 xl:col-start-2 xl:row-start-1', side && 'max-lg:hidden')}
        >
          {main === 'mesa' && (
            <>
              <InviteButton campaign={campaign} />
              <GameMasterPlayers
                campaign={campaign}
                onRequestRoll={(userId) => setRequesting({ to: [userId] })}
              />
            </>
          )}
          {main === 'historia' && (
            <CampaignStory campaignId={campaign.id} part={storyPart} onPart={setStoryPart} />
          )}
          {main === 'acervo' && (
            <>
              <TabBar
                label="Partes do acervo"
                variant="pilulas"
                tabs={collections}
                active={collection}
                onChange={setCollection}
              />
              {collection === 'imagens' && <CutscenePanel campaignId={campaign.id} />}
              {collection === 'musica' && <MusicPanel campaignId={campaign.id} />}
            </>
          )}
          {main === 'consulta' && (
            <>
              <TabBar
                label="Partes da consulta"
                variant="pilulas"
                tabs={references}
                active={reference}
                onChange={setReference}
              />
              {reference === 'bestiario' && (
                <CampaignBestiary campaign={campaign} template={template} />
              )}
              {reference === 'codice' && <CodexReader pages={template?.codex ?? []} />}
            </>
          )}
          {main === 'ajustes' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <h2>Capa</h2>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CampaignCoverEditor campaign={campaign} />
                </CardContent>
              </Card>
              <InviteButton campaign={campaign} />
              <DangerZone
                campaign={campaign}
                title="Excluir campanha"
                description="A campanha será apagada deste dispositivo. As fichas não são apagadas."
                action="Excluir"
                icon={<Trash2Icon />}
              />
            </>
          )}
        </div>

        {/* Sempre à vista no computador, acompanhando a rolagem da página. */}
        <aside
          aria-label="Combate e rolagens"
          className={cn(
            'space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto xl:col-start-1 xl:row-start-1',
            !side && 'max-lg:hidden',
          )}
        >
          <div className={cn('space-y-4', tab === 'combate' && 'max-lg:hidden')}>
            <GameMasterSeals
              campaignId={campaign.id}
              compiled={compiled}
              checkDice={template?.checkDice ?? '1d20'}
            />
          </div>
          <div className={cn(tab === 'rolagens' && 'max-lg:hidden')}>
            {active ? (
              <GameMasterInitiative
                campaignId={campaign.id}
                checkDice={template?.checkDice}
                dice={template?.dice}
                bestiary={{ campaign: campaign.bestiary ?? [], system: template?.bestiary ?? [] }}
                codex={template?.codex}
              />
            ) : null}
          </div>
          <div className={cn(tab === 'combate' && 'max-lg:hidden')}>
            <RollLog campaignId={campaign.id} isGameMaster />
          </div>
        </aside>
      </div>
    </div>
  );
}
