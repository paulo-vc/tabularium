import type { Campaign } from '@tabula/domain';
import { CampaignNpcs, useCampaignNpcs } from '@/components/campaign/CampaignNpcs';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArchiveIcon,
  BookOpenIcon,
  BookOpenTextIcon,
  DicesIcon,
  DramaIcon,
  FileTextIcon,
  ImageIcon,
  LibraryBigIcon,
  MusicIcon,
  PinIcon,
  RocketIcon,
  SettingsIcon,
  ShipIcon,
  SkullIcon,
  SpadeIcon,
  SwordsIcon,
  TentIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import {
  CAMPAIGN_SECTIONS,
  campaignPath,
  oneOf,
  type CampaignPlace,
  type CampaignSectionId,
} from '@/lib/campaign-path';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import { useDiceAccent } from '@/components/live/use-dice-table';
import { systemTheme } from '@/components/use-system-accent';
import { CampaignBestiary } from '@/components/bestiary/CampaignBestiary';
import { CampaignCharacters } from '@/components/campaign/CampaignCharacters';
import { CampaignSchedule } from '@/components/schedule/CampaignSchedule';
import { CampaignShip } from '@/components/campaign/CampaignShip';
import { CampaignMenu, type CampaignSection } from '@/components/campaign/CampaignMenu';
import { CampaignCoverEditor } from '@/components/campaign/CampaignCover';
import { CodexReader } from '@/components/codex/CodexReader';
import { CutscenePanel } from '@/components/campaign/CutscenePanel';
import { DocumentsPanel } from '@/components/documents/DocumentsPanel';
import { CampaignMural } from '@/components/mural/CampaignMural';
import { MusicPanel } from '@/components/campaign/MusicPanel';
import { InviteButton } from '@/components/friends/CampaignInviteDialog';
import { DangerZone } from '@/components/campaign/DangerZone';
import { DiscordPanel } from '@/components/campaign/DiscordPanel';
import { useCombatSheets } from '@/components/live/combat-sheets';
import { GameMasterInitiative } from '@/components/live/InitiativePanel';
import { RollLog } from '@/components/live/RollLog';
import { GameMasterSeals, RequestRollDialog } from '@/components/live/SealPanels';
import { GameMasterPlayers, GameMasterSessionBar } from '@/components/live/SessionPanels';
import { useLiveSession } from '@/components/live/use-live-session';
import { ONE_PIECE_TEMPLATE_ID } from '@/components/sheet/one-piece/rules';
import { MonsterArea } from '@/components/sheet/monstros/lazy';
import { DND_TEMPLATE_ID } from '@/components/sheet/dnd/template-id';
import { PATHFINDER_TEMPLATE_ID } from '@/components/sheet/pathfinder/rules';
import { SacramentoBand, SacramentoDuel } from '../sheet/sacramento/lazy';
import { SACRAMENTO_TEMPLATE_ID } from '../sheet/sacramento/template-id';
import { ChamadoDeCthulhuTable } from '../sheet/chamado-de-cthulhu/lazy';
import { CTHULHU_TEMPLATE_ID } from '../sheet/chamado-de-cthulhu/template-id';
import { OblivioTable } from '../sheet/oblivio/lazy';
import { OBLIVIO_TEMPLATE_ID } from '../sheet/oblivio/template-id';
import { SegundaOrdemTable } from '../sheet/segunda-ordem/lazy';
import { SEGUNDA_ORDEM_TEMPLATE_ID } from '../sheet/segunda-ordem/template-id';
import { VACUO_TEMPLATE_ID } from '@/components/sheet/vacuo/rules';
import { VacuoTable } from '@/components/sheet/vacuo/VacuoTable';
import { CampaignStory } from '@/components/story/CampaignStory';
import { ObsPanel } from '@/components/obs/ObsPanel';
import { NewWorldCalendar, WorldDateBar } from '@/components/world/WorldDate';
import { WorldCalendarView } from '@/components/world/WorldCalendarView';
import { oneShotPack } from '@/oneshot/pacote';
import { TabBar, type TabItem } from '@/components/TabBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const COLLECTIONS = ['documentos', 'imagens', 'musica'] as const;
type Collection = (typeof COLLECTIONS)[number];
const REFERENCES = ['bestiario', 'npcs', 'codice'] as const;
type Reference = (typeof REFERENCES)[number];

/** Seções que no computador ficam na coluna ao lado (em telas estreitas, entram no menu). */
const SIDE: readonly CampaignSectionId[] = ['combate', 'rolagens'];

/**
 * Painel do Mestre. As seções (mesa, história, mural, acervo, consulta, ajustes) ficam na navegação do
 * app; ao lado da seção aberta, uma coluna com o combate e as rolagens, para conduzir a cena sem
 * sair dela. Em telas estreitas, o combate e as rolagens também viram seções. O que está aberto
 * vem do endereço: voltar e recarregar funcionam.
 */
export function GameMasterView({ campaign, place }: { campaign: Campaign; place: CampaignPlace }) {
  const { catalog, oneShots } = useServices();
  const live = useLiveSession();
  // Dado dos testes do sistema: o Mestre rola a iniciativa das criaturas com ele ("+3").
  // E os dados do sistema (`4dF`), que também valem ali.
  const template = useLiveQuery(
    () => catalog.get(campaign.templateRef.id),
    [catalog, campaign.templateRef.id],
  );
  const [, navigate] = useLocation();
  // O navio do bando (One Piece) ou a nave e o detector (Vácuo): só nas campanhas deles.
  const isVacuo = campaign.templateRef.id === VACUO_TEMPLATE_ID;
  const hasShip = isVacuo || campaign.templateRef.id === ONE_PIECE_TEMPLATE_ID;
  const section = oneOf(CAMPAIGN_SECTIONS, place.section) ?? 'mesa';
  // Monstros e encontros, ou fichas de NPC: só nos sistemas com a área deles.
  const isSacramento = campaign.templateRef.id === SACRAMENTO_TEMPLATE_ID;
  const isSegundaOrdem = campaign.templateRef.id === SEGUNDA_ORDEM_TEMPLATE_ID;
  const isCthulhu = campaign.templateRef.id === CTHULHU_TEMPLATE_ID;
  const isOblivio = campaign.templateRef.id === OBLIVIO_TEMPLATE_ID;
  // Estes têm a mesa inteira do Mestre: criaturas, a cena e a ordem dela.
  const ownTable = isSegundaOrdem || isCthulhu || isOblivio;
  const hasMonsters =
    isSacramento ||
    ownTable ||
    [DND_TEMPLATE_ID, PATHFINDER_TEMPLATE_ID, VACUO_TEMPLATE_ID].includes(campaign.templateRef.id);
  const absent =
    (section === 'navio' && !hasShip) ||
    (section === 'monstros' && !hasMonsters) ||
    ((section === 'duelo' || section === 'bando') && !isSacramento);
  const tab = absent ? 'mesa' : section;
  const collection = oneOf(COLLECTIONS, place.part) ?? 'documentos';
  const reference = oneOf(REFERENCES, place.part) ?? 'bestiario';
  // Cada parte lembra o que estava aberto enquanto o Mestre passeia pelo menu.
  const [visited, setVisited] = useState<Partial<Record<CampaignSectionId, string>>>({});
  const here = campaignPath(campaign.id, tab, place.part, place.item);
  if (visited[tab] !== here) setVisited({ ...visited, [tab]: here });
  const to = (section: CampaignSectionId) => ({
    id: section,
    href: (section !== tab && visited[section]) || campaignPath(campaign.id, section),
  });
  // Pedir rolagem: aberto pela barra da sessão (todos) ou pelo card de um jogador (só ele).
  const [requesting, setRequesting] = useState<{ to?: string[] } | null>(null);
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );
  const npcs = useCampaignNpcs(campaign);
  const combatSheets = useCombatSheets(campaign);
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const online = active ? live.players.filter((p) => p.online).length : 0;
  const inCombat = active && live.initiative !== null;
  const side = SIDE.includes(tab);
  // Sem sessão não há cena para conduzir: história, mural e documentos ganham a largura toda.
  const roomy =
    tab === 'historia' ||
    tab === 'mural' ||
    tab === 'navio' ||
    tab === 'duelo' ||
    tab === 'bando' ||
    tab === 'calendario' ||
    (tab === 'acervo' && collection === 'documentos');
  // Os monstros têm a própria rodada: não precisam do painel ao lado nem em sessão.
  const creatures = ownTable && tab === 'consulta' && reference === 'bestiario';
  const wide = tab === 'monstros' || creatures || (roomy && !active);
  // No computador, o combate e as rolagens não são abas: o painel ao lado mostra a mesa.
  const main: CampaignSectionId = side ? 'mesa' : tab;
  const playing = active && live.music?.playing === true;

  const sections: CampaignSection<CampaignSectionId>[] = [
    { ...to('mesa'), label: 'Mesa', icon: UsersIcon, live: online },
    { ...to('combate'), label: 'Combate', icon: SwordsIcon, live: inCombat, narrow: true },
    { ...to('rolagens'), label: 'Rolagens', icon: DicesIcon, narrow: true },
    { ...to('historia'), label: 'História', icon: BookOpenIcon },
    { ...to('mural'), label: 'Mural', icon: PinIcon, more: true },
    ...(hasShip
      ? [
          {
            ...to('navio'),
            label: isVacuo ? 'Nave' : 'Navio',
            icon: isVacuo ? RocketIcon : ShipIcon,
            more: true,
          },
        ]
      : []),
    ...(hasMonsters
      ? [
          {
            ...to('monstros'),
            label: isSacramento
              ? 'NPCs'
              : isCthulhu
                ? 'Guardião'
                : ownTable
                  ? 'Mestre'
                  : 'Monstros',
            icon: isSacramento ? DramaIcon : ownTable ? BookOpenTextIcon : SkullIcon,
            more: true,
          },
        ]
      : []),
    ...(isSacramento
      ? [
          {
            ...to('bando'),
            label: 'Bando',
            icon: TentIcon,
          },
          {
            ...to('duelo'),
            label: 'Duelo',
            icon: SpadeIcon,
            live:
              live.kind === 'mestre' && active && (live.duel !== null || live.duelCalls.length > 0),
          },
        ]
      : []),
    { ...to('acervo'), label: 'Acervo', icon: ArchiveIcon, live: playing, more: true },
    { ...to('consulta'), label: 'Consulta', icon: LibraryBigIcon, more: true },
    { ...to('ajustes'), label: 'Ajustes', icon: SettingsIcon, more: true },
  ];
  const collections: TabItem<Collection>[] = [
    {
      id: 'documentos',
      label: (
        <>
          <FileTextIcon className="size-4" /> Documentos
        </>
      ),
    },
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
      id: 'npcs',
      label: (
        <>
          <DramaIcon className="size-4" /> NPCs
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
      <CampaignMenu sections={sections} active={tab === 'calendario' ? 'mesa' : tab} />
      {/*
        Telas largas: combate e rolagens à esquerda e, no centro, a mesa redonda com os
        jogadores. Telas médias: mesa e, ao lado, combate e rolagens. Celular: abas.
      */}
      <div
        className={cn(
          'grid grid-cols-1 items-start gap-4',
          !wide &&
            // O palco é largo: as duas fileiras ficam lado a lado.
            (active && isOblivio
              ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'
              : 'lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[22rem_minmax(0,1fr)]'),
        )}
      >
        <div
          className={cn(
            'min-w-0 space-y-4',
            !wide && 'xl:col-start-2 xl:row-start-1',
            side && 'max-lg:hidden',
          )}
        >
          {main === 'mesa' && (
            <>
              <WorldDateBar campaignId={campaign.id} gm />
              <div className="flex flex-wrap gap-2">
                <InviteButton campaign={campaign} />
                <NewWorldCalendar campaignId={campaign.id} />
              </div>
              <CampaignSchedule campaign={campaign} gm />
              <GameMasterPlayers
                campaign={campaign}
                onRequestRoll={(userId) => setRequesting({ to: [userId] })}
              />
              {!oneShotPack(campaign.templateRef.id, oneShots) && (
                <CampaignCharacters campaign={campaign} />
              )}
            </>
          )}
          {main === 'calendario' && <WorldCalendarView campaignId={campaign.id} gm />}
          {main === 'historia' && (
            <CampaignStory campaign={campaign} template={template} place={place} />
          )}
          {main === 'mural' && (
            <CampaignMural campaign={campaign} userId={campaign.gmId} cardId={place.part} />
          )}
          {main === 'navio' &&
            compiled &&
            (isVacuo ? (
              <VacuoTable campaign={campaign} compiled={compiled} />
            ) : (
              <CampaignShip campaign={campaign} compiled={compiled} />
            ))}
          {main === 'monstros' && <MonsterArea campaign={campaign} template={template} />}
          {main === 'bando' && <SacramentoBand campaign={campaign} template={template} />}
          {main === 'duelo' && <SacramentoDuel campaign={campaign} template={template} />}
          {main === 'acervo' && (
            <>
              {/* No celular, um documento aberto usa a tela: a seta dele volta à lista. */}
              <div className={cn(collection === 'documentos' && place.item && 'max-md:hidden')}>
                <TabBar
                  label="Partes do acervo"
                  variant="pilulas"
                  tabs={collections}
                  active={collection}
                  onChange={(part) => navigate(campaignPath(campaign.id, 'acervo', part))}
                />
              </div>
              {collection === 'documentos' && (
                <DocumentsPanel campaign={campaign} openId={place.item} />
              )}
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
                onChange={(part) => navigate(campaignPath(campaign.id, 'consulta', part))}
              />
              {creatures &&
                (isCthulhu ? (
                  <ChamadoDeCthulhuTable campaign={campaign} />
                ) : isOblivio ? (
                  <OblivioTable campaign={campaign} />
                ) : (
                  <SegundaOrdemTable campaign={campaign} open="criaturas" />
                ))}
              {reference === 'bestiario' && !ownTable && (
                <CampaignBestiary campaign={campaign} template={template} />
              )}
              {reference === 'npcs' && (
                <CampaignNpcs campaign={campaign} npcs={npcs} template={template} />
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
              <DiscordPanel campaignId={campaign.id} />
              <ObsPanel />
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
            wide && 'hidden',
          )}
        >
          <div className={cn('space-y-4', tab === 'combate' && 'max-lg:hidden')}>
            <GameMasterSeals
              campaignId={campaign.id}
              compiled={compiled}
              checkDice={template?.checkDice ?? '1d20'}
            />
          </div>
          <div className={cn('space-y-4', tab === 'rolagens' && 'max-lg:hidden')}>
            {/* Sem iniciativa: a rodada anda por fases. Uma mesa só: `wide` já a mostra inteira. */}
            {active && isSegundaOrdem && !wide && (
              <SegundaOrdemTable campaign={campaign} open="rodada" />
            )}
            {/* A cena da mesa tem a ordem dela, no lugar da iniciativa rolada. */}
            {active && isCthulhu && !wide && (
              <ChamadoDeCthulhuTable campaign={campaign} open="ce" />
            )}
            {active && isOblivio && !wide && <OblivioTable campaign={campaign} open="ce" />}
            {/* Um combate por ordem que já estava aberto continua à mão, para encerrar. */}
            {active && !isCthulhu && !isOblivio && (!isSegundaOrdem || inCombat) ? (
              <GameMasterInitiative
                campaignId={campaign.id}
                checkDice={template?.checkDice}
                dice={template?.dice}
                bestiary={{ campaign: campaign.bestiary ?? [], system: template?.bestiary ?? [] }}
                npcs={combatSheets}
                npcIds={campaign.npcs}
                compiled={compiled}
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
