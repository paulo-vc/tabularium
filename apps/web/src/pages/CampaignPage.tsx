import {
  computeDerived,
  initiativeExpression,
  linkedSheetId,
  roleOf,
  type Campaign,
} from '@tabula/domain';
import { CharacterPicker } from '@/oneshot/CharacterPicker';
import { oneShotPack } from '@/oneshot/pacote';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeftIcon,
  DownloadIcon,
  FileTextIcon,
  FileUpIcon,
  ImageIcon,
  LibraryBigIcon,
  LoaderCircleIcon,
  LogOutIcon,
  PinIcon,
  ScrollTextIcon,
  TriangleAlertIcon,
  UsersIcon,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Link, useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { useDiceAccent } from '@/components/live/use-dice-table';
import { systemTheme } from '@/components/use-system-accent';
import { useDeviceId } from '@/components/use-device';
import { CampaignCover } from '@/components/campaign/CampaignCover';
import { CampaignMenu, type CampaignSection } from '@/components/campaign/CampaignMenu';
import { PlayerJournal } from '@/components/campaign/JournalPanel';
import { PlayerImages } from '@/components/campaign/PlayerImages';
import { PlayerDocuments } from '@/components/documents/PlayerDocuments';
import { PlayerInitiative } from '@/components/live/InitiativePanel';
import { RollLog } from '@/components/live/RollLog';
import { PlayerSession } from '@/components/live/SessionPanels';
import { useLiveSession } from '@/components/live/use-live-session';
import { CampaignMural } from '@/components/mural/CampaignMural';
import { DangerZone } from '@/components/campaign/DangerZone';
import { CampaignSchedule } from '@/components/schedule/CampaignSchedule';
import { CharacterSummary } from '@/components/campaign/CharacterSummary';
import { GameMasterView } from '@/components/campaign/GameMasterView';
import { OfferedSheets, SessionOffers } from '@/components/campaign/OfferedSheets';
import { useImport } from '@/components/use-import';
import { WorldCalendarView } from '@/components/world/WorldCalendarView';
import { WorldDateBar } from '@/components/world/WorldDate';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  campaignPath,
  oneOf,
  PLAYER_SECTIONS,
  type CampaignPlace,
  type PlayerSectionId,
} from '@/lib/campaign-path';
import { cn } from '@/lib/utils';
import { readableParts, readingLabel } from '@/pages/SystemPage';

export function CampaignPage({ id, place }: { id: string; place: CampaignPlace }) {
  const { campaignRepository, catalog } = useServices();
  const campaign = useLiveQuery(
    async () => (await campaignRepository.get(id)) ?? null,
    [campaignRepository, id],
  );
  const deviceId = useDeviceId();
  // O que o jogador pode ler do sistema (o Mestre tem o códice e o bestiário no painel dele).
  const reading = useLiveQuery(async () => {
    if (!campaign) return null;
    const template = await catalog.get(campaign.templateRef.id);
    return template ? readingLabel(readableParts(template, false)) : null;
  }, [catalog, campaign?.templateRef.id]);

  if (campaign === undefined || deviceId === undefined) return null;
  if (campaign === null) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-16 text-center">
        <TriangleAlertIcon className="text-muted-foreground mx-auto size-10" />
        <h1 className="text-xl font-semibold">Campanha não encontrada</h1>
        <Button variant="outline" asChild>
          <Link href="/campanhas">Voltar às campanhas</Link>
        </Button>
      </div>
    );
  }

  const role = roleOf(campaign, deviceId);
  const section = oneOf(PLAYER_SECTIONS, place.section) ?? 'mesa';
  const compact = role === 'mestre' || section !== 'mesa';
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/campanhas" aria-label="Voltar às campanhas">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">{campaign.name}</h1>
        <Badge variant="secondary">{campaign.templateName}</Badge>
        {role !== 'mestre' && <Badge>Mestre: {campaign.gmName}</Badge>}
        {role !== 'mestre' && reading && (
          <Button variant="outline" size="sm" className="ml-auto" asChild>
            <Link href={`/campanhas/${campaign.id}/codice`}>
              <LibraryBigIcon /> {reading} do sistema
            </Link>
          </Button>
        )}
      </div>
      <CampaignCover campaign={campaign} className={compact ? 'h-24 sm:h-32' : undefined} />
      {role === 'mestre' ? (
        <GameMasterView campaign={campaign} place={place} />
      ) : (
        <PlayerView campaign={campaign} userId={deviceId} section={section} part={place.part} />
      )}
    </div>
  );
}

function PlayerView({
  campaign,
  userId,
  section,
  part,
}: {
  campaign: Campaign;
  userId: string;
  section: PlayerSectionId;
  part?: string | undefined;
}) {
  const { campaigns, catalog, sheetRepository, sheets, oneShots } = useServices();
  const [, navigate] = useLocation();
  // One-shot com personagens prontos: o jogador escolhe um deles em vez de criar a ficha.
  const pack = oneShotPack(campaign.templateRef.id, oneShots);
  const sheetId = linkedSheetId(campaign, userId);
  const linked = useLiveQuery(
    async () => (sheetId ? ((await sheetRepository.get(sheetId)) ?? null) : null),
    [sheetRepository, sheetId],
  );
  const compatible = useLiveQuery(
    () => campaigns.compatibleSheets(campaign),
    [campaigns, campaign],
  );
  const hasTemplate = useLiveQuery(
    async () => Boolean(await catalog.get(campaign.templateRef.id)),
    [catalog, campaign.templateRef.id],
  );
  const theme = useLiveQuery(
    async () => systemTheme(await catalog.get(campaign.templateRef.id)),
    [catalog, campaign.templateRef.id],
  );
  useDiceAccent(theme?.['data-destaque']);
  // Páginas do códice que o jogador lê: as condições do combate abrem a página delas.
  const codex = useLiveQuery(
    async () => (await catalog.get(campaign.templateRef.id))?.codex?.filter((page) => !page.gmOnly),
    [catalog, campaign.templateRef.id],
  );
  const [choosing, setChoosing] = useState(false);
  const importFile = useImport();
  // Rolagem de iniciativa da ficha vinculada (ex.: "1d20+2"), se o sistema define uma.
  const linkedTemplate = useLiveQuery(
    async () => (linked ? await catalog.get(linked.templateRef.id) : undefined),
    [catalog, linked?.templateRef.id],
  );
  // A ficha vinculada calculada: o resumo do personagem e a rolagem de iniciativa saem dela.
  const linkedSheet = useMemo(() => {
    if (!linked || !linkedTemplate) return null;
    const compiled = catalog.compile(linkedTemplate);
    return { compiled, derived: computeDerived(compiled, linked.values, linked.bonuses) };
  }, [catalog, linked, linkedTemplate]);
  const initiativeRoll =
    linked && linkedSheet
      ? initiativeExpression(linkedSheet.compiled, linked.values, linkedSheet.derived)
      : null;

  // `null`: sem ficha vinculada (ou a vinculada foi apagada). `undefined`: carregando.
  const showChooser = choosing || linked === null;

  const live = useLiveSession();
  const playing = live.kind === 'jogador' && live.campaignId === campaign.id;
  // Fora da mesa e sem sessão não há combate nem rolagens para acompanhar.
  const wide = section !== 'mesa' && !playing;
  const sections: CampaignSection<PlayerSectionId | 'ficha'>[] = [
    { id: 'mesa', label: 'Mesa', icon: UsersIcon, href: campaignPath(campaign.id) },
    ...(linked
      ? [
          {
            id: 'ficha' as const,
            label: 'Minha ficha',
            icon: ScrollTextIcon,
            href: `/fichas/${linked.id}`,
          },
        ]
      : []),
    { id: 'mural', label: 'Mural', icon: PinIcon, href: campaignPath(campaign.id, 'mural') },
    {
      id: 'documentos',
      label: 'Documentos',
      icon: FileTextIcon,
      href: campaignPath(campaign.id, 'documentos'),
    },
    {
      id: 'imagens',
      label: 'Imagens',
      icon: ImageIcon,
      href: campaignPath(campaign.id, 'imagens'),
    },
  ];

  return (
    // Como na tela do Mestre: combate e rolagens numa coluna fixa ao lado (à esquerda em telas
    // largas); no centro, a sessão, o personagem em destaque e o diário.
    <div
      className={cn(
        'mesa grid grid-cols-1 items-start gap-4',
        !wide && 'lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[22rem_minmax(0,1fr)]',
      )}
      {...theme}
    >
      <CampaignMenu sections={sections} active={section === 'calendario' ? 'mesa' : section} />
      <div className={cn('min-w-0 space-y-4', !wide && 'xl:col-start-2 xl:row-start-1')}>
        {section === 'mural' && <CampaignMural campaign={campaign} userId={userId} cardId={part} />}
        {section === 'documentos' && <PlayerDocuments campaignId={campaign.id} />}
        {section === 'imagens' && <PlayerImages campaignId={campaign.id} />}
        {section === 'calendario' && <WorldCalendarView campaignId={campaign.id} gm={false} />}
        {section === 'mesa' && (
          <>
            <WorldDateBar campaignId={campaign.id} gm={false} />
            <PlayerSession campaign={campaign} hasSheet={Boolean(linked)} />
            <CampaignSchedule campaign={campaign} gm={false} />
            <Card>
              <CardHeader className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <CardTitle>
                    <h2>Seu personagem</h2>
                  </CardTitle>
                  {(!linked || choosing) && (
                    <CardDescription>
                      Uma ficha de <strong>{campaign.templateName}</strong>.
                    </CardDescription>
                  )}
                </div>
                {linked && !choosing && (
                  <div className="flex gap-2">
                    <Button asChild>
                      <Link href={`/fichas/${linked.id}`}>
                        <ScrollTextIcon /> Abrir ficha
                      </Link>
                    </Button>
                    <Button variant="outline" onClick={() => setChoosing(true)}>
                      Trocar
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {!pack && <SessionOffers campaign={campaign} />}
                {linked &&
                  !choosing &&
                  (linkedSheet ? (
                    <CharacterSummary
                      sheet={linked}
                      compiled={linkedSheet.compiled}
                      derived={linkedSheet.derived}
                    />
                  ) : (
                    <p className="font-heading text-2xl tracking-wide uppercase">{linked.name}</p>
                  ))}
                {sheetId && linked === null && !choosing && (
                  <p className="text-destructive text-sm">
                    A ficha vinculada não existe mais neste dispositivo. Escolha outra.
                  </p>
                )}

                {showChooser && pack && (
                  <CharacterPicker
                    pack={pack}
                    onPick={async (character) => {
                      const created = await campaigns.createLinkedSheet(
                        campaign.id,
                        character.nome,
                      );
                      if (!created.ok) {
                        toast.error('Não foi possível escolher', {
                          description: created.error.message,
                        });
                        return;
                      }
                      const id = created.value.id;
                      await sheets.setValue(id, 'personagem', character.id);
                      await sheets.setValue(id, 'pv', { current: character.pv, max: character.pv });
                      await sheets.setValue(id, 'pd', { current: character.pd, max: character.pd });
                      setChoosing(false);
                      navigate(`/fichas/${id}`);
                    }}
                  />
                )}
                {/* Na sessão, a sala já está em uso pela ficha atual. */}
                {showChooser && !pack && hasTemplate && !playing && (
                  <OfferedSheets campaign={campaign} onDone={() => setChoosing(false)} />
                )}
                {showChooser && !pack && (
                  <SheetChooser
                    campaign={campaign}
                    compatible={compatible ?? []}
                    hasTemplate={hasTemplate ?? true}
                    onDone={() => setChoosing(false)}
                    onImport={importFile}
                  />
                )}
              </CardContent>
            </Card>
            <PlayerJournal campaignId={campaign.id} />
            <DangerZone
              campaign={campaign}
              title="Sair da campanha"
              description="A campanha sai deste dispositivo. Sua ficha continua em Fichas."
              action="Sair"
              icon={<LogOutIcon />}
            />
          </>
        )}
      </div>

      <aside
        aria-label="Combate e rolagens"
        className={cn(
          'space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto xl:col-start-1 xl:row-start-1',
          section !== 'mesa' && 'max-lg:hidden',
          wide && 'hidden',
        )}
      >
        <PlayerInitiative campaignId={campaign.id} initiativeRoll={initiativeRoll} codex={codex} />
        <RollLog campaignId={campaign.id} isGameMaster={false} />
      </aside>
    </div>
  );
}

function SheetChooser({
  campaign,
  compatible,
  hasTemplate,
  onDone,
  onImport,
}: {
  campaign: Campaign;
  compatible: { id: string; name: string }[];
  hasTemplate: boolean;
  onDone: () => void;
  onImport: () => void;
}) {
  const { campaigns } = useServices();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const link = async (sheetId: string) => {
    const result = await campaigns.linkSheet(campaign.id, sheetId);
    if (result.ok) onDone();
    else toast.error('Não foi possível vincular', { description: result.error.message });
  };

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const result = await campaigns.createLinkedSheet(campaign.id, name);
      if (result.ok) {
        setName('');
        onDone();
      } else {
        toast.error('Não foi possível criar a ficha', { description: result.error.message });
      }
    } finally {
      setBusy(false);
    }
  };

  if (!hasTemplate) return <MissingTemplate campaign={campaign} onImport={onImport} />;

  return (
    <div className="space-y-4">
      {compatible.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Usar uma ficha que você já tem</p>
          <ul className="space-y-1">
            {compatible.map((sheet) => (
              <li
                key={sheet.id}
                className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
              >
                <span className="truncate">{sheet.name}</span>
                <Button size="sm" variant="outline" onClick={() => link(sheet.id)}>
                  Usar esta
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <form onSubmit={create} className="space-y-2">
        <Label htmlFor="campanha-nova-ficha">
          {compatible.length > 0 ? 'Ou crie uma ficha nova' : 'Crie sua ficha'}
        </Label>
        <div className="flex gap-2">
          <Input
            id="campanha-nova-ficha"
            placeholder="Nome do personagem"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" disabled={!name.trim() || busy}>
            Criar
          </Button>
        </div>
      </form>
    </div>
  );
}

const RECEIPT_FAILURE: Record<'mestre-ausente' | 'falha-de-conexao' | 'campanha-ausente', string> =
  {
    'mestre-ausente':
      'O Mestre não respondeu. Peça ao Mestre para abrir a sessão da campanha e tente de novo.',
    'falha-de-conexao':
      'A conexão com o Mestre não abriu, nem pelo servidor de apoio. Tentem outra rede ou importe o arquivo do sistema.',
    'campanha-ausente': 'Campanha não encontrada.',
  };

/** O sistema da campanha não está instalado: recebe do Mestre (ou importa o arquivo). */
function MissingTemplate({ campaign, onImport }: { campaign: Campaign; onImport: () => void }) {
  const { session } = useServices();
  const [waiting, setWaiting] = useState<AbortController | null>(null);

  const receive = async () => {
    const controller = new AbortController();
    setWaiting(controller);
    try {
      const result = await session.receiveTemplate(campaign.id, controller.signal);
      if (result.ok) {
        toast.success(`Sistema "${campaign.templateName}" recebido do Mestre`);
      } else if ('reason' in result) {
        if (result.reason !== 'cancelado') {
          toast.error('Não foi possível receber o sistema', {
            description: RECEIPT_FAILURE[result.reason],
          });
        }
      } else {
        toast.error('Não foi possível instalar o sistema', {
          description: result.issues[0]?.message,
        });
      }
    } finally {
      setWaiting(null);
    }
  };

  return (
    <div className="space-y-3 text-sm">
      <p>
        O sistema <strong>{campaign.templateName}</strong> ainda não está neste dispositivo. Receba
        direto do Mestre enquanto a sessão estiver aberta.
      </p>
      {waiting ? (
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="text-muted-foreground flex items-center gap-2">
            <LoaderCircleIcon className="size-4 animate-spin" />
            Aguardando o Mestre…
          </span>
          <Button size="sm" variant="ghost" onClick={() => waiting.abort()}>
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={receive}>
            <DownloadIcon /> Receber do Mestre
          </Button>
          <Button variant="outline" size="sm" onClick={onImport}>
            <FileUpIcon /> Importar arquivo
          </Button>
        </div>
      )}
    </div>
  );
}
