import { inviteFor, type Campaign } from '@tabula/domain';
import { shortInviteCode } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpenIcon,
  CopyIcon,
  DicesIcon,
  ImageIcon,
  LibraryBigIcon,
  MusicIcon,
  SettingsIcon,
  SkullIcon,
  SwordsIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { encodeInvite } from '@/app/invite-link';
import { useServices } from '@/app/services-context';
import { useMediaQuery } from '@/components/use-media-query';
import { useDiceAccent } from '@/components/live/use-dice-table';
import { systemTheme } from '@/components/use-system-accent';
import { CampaignBestiary } from '@/components/bestiary/CampaignBestiary';
import { CampaignCoverEditor } from '@/components/campaign/CampaignCover';
import { CodexReader } from '@/components/codex/CodexReader';
import { CutscenePanel } from '@/components/campaign/CutscenePanel';
import { MusicPanel } from '@/components/campaign/MusicPanel';
import { DangerZone } from '@/components/campaign/DangerZone';
import { GameMasterJournal } from '@/components/campaign/JournalPanel';
import { GameMasterInitiative } from '@/components/live/InitiativePanel';
import { RollLog } from '@/components/live/RollLog';
import { GameMasterSeals, RequestRollDialog } from '@/components/live/SealPanels';
import { GameMasterPlayers, GameMasterSessionBar } from '@/components/live/SessionPanels';
import { useLiveSession } from '@/components/live/use-live-session';
import { TabBar, type TabItem } from '@/components/TabBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { publicAppUrl } from '@/lib/public-url';

type Tab =
  | 'jogadores'
  | 'combate'
  | 'rolagens'
  | 'bestiario'
  | 'codice'
  | 'cutscene'
  | 'musica'
  | 'diario'
  | 'campanha';

/** Abas que no computador ficam na coluna da direita (no celular, viram abas). */
const SIDE: readonly Tab[] = ['combate', 'rolagens'];

/**
 * Painel do Mestre. À esquerda, abas (jogadores, cutscene, diário, campanha); à direita, uma
 * coluna sempre à vista com o combate e as rolagens, para conduzir a cena sem trocar de aba.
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
  const [tab, setTab] = useState<Tab>('jogadores');
  // Pedir rolagem: aberto pela barra da sessão (todos) ou pelo card de um jogador (só ele).
  const [requesting, setRequesting] = useState<{ to?: string[] } | null>(null);
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );
  // Telas largas: a aba Jogadores vira a Mesa e leva também o diário.
  const wide = useMediaQuery('(min-width: 80rem)');
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const online = active ? live.players.filter((p) => p.online).length : 0;
  const inCombat = active && live.initiative !== null;
  const side = SIDE.includes(tab);
  // No computador, as abas da direita não existem: o painel da esquerda mostra os jogadores.
  // Em telas largas, a primeira aba vira a "Mesa": os jogadores em volta da mesa e, embaixo,
  // o diário (as notas do Mestre); a aba Diário some.
  const main: Tab = side || (wide && tab === 'diario') ? 'jogadores' : tab;

  const tabs: TabItem<Tab>[] = [
    {
      id: 'jogadores',
      label: (
        <>
          {wide ? (
            <>
              <BookOpenIcon className="size-4" /> Mesa
            </>
          ) : (
            <>
              <UsersIcon className="size-4" /> Jogadores
              {online > 0 && <Badge variant="secondary">{online}</Badge>}
            </>
          )}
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
    {
      id: 'cutscene',
      label: (
        <>
          <ImageIcon className="size-4" /> Cutscene
        </>
      ),
    },
    {
      id: 'musica',
      label: (
        <>
          <MusicIcon className="size-4" /> Música
          {active && live.music?.playing && (
            <span className="bg-primary size-2 rounded-full" aria-hidden />
          )}
        </>
      ),
    },
    {
      id: 'diario',
      className: 'xl:hidden',
      label: (
        <>
          <BookOpenIcon className="size-4" /> Diário
        </>
      ),
    },
    {
      id: 'campanha',
      label: (
        <>
          <SettingsIcon className="size-4" /> Campanha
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
        jogadores e o diário. Telas médias: mesa e, ao lado, combate e rolagens. Celular: abas.
      */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div
          role="tabpanel"
          className={cn('min-w-0 space-y-4 xl:col-start-2 xl:row-start-1', side && 'max-lg:hidden')}
        >
          {main === 'jogadores' && (
            <>
              <InviteCard campaign={campaign} compact={online > 0} />
              <GameMasterPlayers
                campaign={campaign}
                onRequestRoll={(userId) => setRequesting({ to: [userId] })}
              />
              {wide && <GameMasterJournal campaignId={campaign.id} />}
            </>
          )}
          {main === 'bestiario' && <CampaignBestiary campaign={campaign} template={template} />}
          {main === 'codice' && <CodexReader pages={template?.codex ?? []} />}
          {main === 'cutscene' && <CutscenePanel campaignId={campaign.id} />}
          {main === 'musica' && <MusicPanel campaignId={campaign.id} />}
          {main === 'diario' && <GameMasterJournal campaignId={campaign.id} />}
          {main === 'campanha' && (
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
              <InviteCard campaign={campaign} compact={false} />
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

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copiado`);
  } catch {
    toast.error('Não foi possível copiar', {
      description: 'Selecione o texto e copie manualmente.',
    });
  }
}

/** Convite da campanha. `compact`: com jogadores na mesa, fica recolhido numa linha. */
function InviteCard({ campaign, compact }: { campaign: Campaign; compact: boolean }) {
  // Campanha antiga, ainda sem a chave do Mestre: o app a cria ao abrir (`ensureGmKeys`).
  if (campaign.gmKey === undefined) {
    return <p className="text-muted-foreground text-sm">Preparando o convite…</p>;
  }
  return <InviteDetails campaign={campaign} compact={compact} />;
}

function InviteDetails({ campaign, compact }: { campaign: Campaign; compact: boolean }) {
  const { campaigns } = useServices();
  const [open, setOpen] = useState(false);
  const baseUrl = publicAppUrl();
  const invite = inviteFor(campaign);
  const code = encodeInvite(invite);
  const short = shortInviteCode(invite);
  const link = baseUrl ? campaigns.inviteLink(campaign, baseUrl) : null;

  if (compact && !open) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <UserPlusIcon /> Convidar jogadores
        </Button>
        {link && (
          <Button size="sm" variant="ghost" onClick={() => void copy(link, 'Link')}>
            <CopyIcon /> Copiar link
          </Button>
        )}
      </div>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Convidar jogadores</h2>
        </CardTitle>
        <CardDescription>Compartilhe só com seus jogadores.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {link && (
          <div className="space-y-2">
            <Label htmlFor="convite-link">Link</Label>
            <div className="flex gap-2">
              <Input id="convite-link" readOnly value={link} onFocus={(e) => e.target.select()} />
              <Button type="button" onClick={() => void copy(link, 'Link')}>
                <CopyIcon /> Copiar
              </Button>
            </div>
          </div>
        )}
        {short && (
          <div className="space-y-2">
            <Label htmlFor="convite-curto">{link ? 'Ou o código curto' : 'Código curto'}</Label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <output
                id="convite-curto"
                className="bg-muted min-w-0 flex-1 rounded-md px-3 py-1.5 text-center font-mono text-base tracking-wider whitespace-nowrap select-all sm:text-lg"
              >
                {short}
              </output>
              <Button
                type="button"
                variant="outline"
                className="self-end sm:self-auto"
                onClick={() => void copy(short, 'Código')}
              >
                <CopyIcon /> Copiar
              </Button>
            </div>
          </div>
        )}
        <details className="group text-sm">
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs">
            Código completo (vale com a sessão fechada)
          </summary>
          <div className="mt-2 flex gap-2">
            <Input
              id="convite-codigo"
              aria-label="Código completo do convite"
              readOnly
              value={code}
              className="font-mono"
              onFocus={(e) => e.target.select()}
            />
            <Button type="button" variant="outline" onClick={() => void copy(code, 'Código')}>
              <CopyIcon /> Copiar
            </Button>
          </div>
        </details>
      </CardContent>
    </Card>
  );
}
