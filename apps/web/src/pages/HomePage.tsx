import { roleOf, type Campaign } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRightIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'wouter';
import { Welcome, welcomeSeen } from './Welcome';
import { ExampleButton } from './SheetsPage';
import { NewCampaignDialog } from './CampaignsPage';
import { useServices } from '@/app/services-context';
import { FriendInvites } from '@/components/friends/FriendInvites';
import { FriendSheets } from '@/components/friends/FriendSheets';
import { BackupReminder } from '@/components/BackupSection';
import { NewSystemDialog } from '@/components/editor/NewSystemDialog';
import { NewSheetDialog } from '@/components/NewSheetDialog';
import { NextSessions } from '@/components/schedule/NextSessions';
import { useAgenda, useNow } from '@/components/schedule/use-agenda';
import { SheetCard, useSheetAtTable } from '@/components/SheetCard';
import { SystemIcon } from '@/components/SystemIcon';
import { useLiveSession } from '@/components/live/use-live-session';
import { useDeviceId } from '@/components/use-device';
import { systemTheme } from '@/components/use-system-accent';
import { Button } from '@/components/ui/button';

/** Título de seção do Início: nome, hachura até o fim da linha e uma ação opcional. */
function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading flex items-center gap-3 text-sm font-semibold tracking-[0.12em] uppercase">
        {title}
        <span aria-hidden className="hachura h-1.5 flex-1" />
        {action}
      </h2>
      {children}
    </section>
  );
}

/** A sessão ao vivo deste aparelho, em destaque no topo do Início. */
function LiveBanner({ campaigns }: { campaigns: Campaign[] }) {
  const live = useLiveSession();
  if (live.kind === 'nenhuma') return null;
  const campaign = campaigns.find((c) => c.id === live.campaignId);
  const connected = live.kind === 'mestre' || live.status.state === 'conectado';
  const online = live.kind === 'mestre' ? live.players.filter((p) => p.online).length : undefined;
  return (
    <section
      aria-label="Sessão ao vivo"
      className="bg-card flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border p-5"
    >
      <div className="mr-auto min-w-0 space-y-1">
        <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-(--sucesso,#2f7a4e) uppercase">
          <span aria-hidden className="size-2 rounded-full bg-current" />
          {connected ? 'Ao vivo' : 'Conectando'} · {live.kind === 'mestre' ? 'Mestre' : 'Jogador'}
        </p>
        <h2 className="font-heading truncate text-2xl font-semibold tracking-wide uppercase">
          {campaign?.name ?? 'Campanha'}
        </h2>
        {online !== undefined && (
          <p className="text-muted-foreground text-sm">
            {online === 1 ? '1 jogador na mesa' : `${online} jogadores na mesa`}
          </p>
        )}
      </div>
      <Button asChild>
        <Link href={`/campanhas/${live.campaignId}`}>Abrir a mesa</Link>
      </Button>
    </section>
  );
}

/** As próximas sessões marcadas. À parte: a hora anda sem redesenhar o Início inteiro. */
function UpcomingSessions() {
  const now = useNow();
  const agenda = useAgenda(now) ?? [];
  if (agenda.length === 0) return null;
  return (
    <Section
      title="Próximas sessões"
      action={
        <Link
          href="/campanhas/agenda"
          className="text-muted-foreground hover:text-foreground font-sans text-xs font-medium tracking-normal normal-case underline-offset-2 hover:underline"
        >
          Ver a agenda
        </Link>
      }
    >
      <NextSessions entries={agenda.slice(0, 3)} now={now} />
    </Section>
  );
}

/**
 * Início: a sessão ao vivo, as fichas mais recentes, as campanhas e os sistemas instalados.
 * Num aparelho vazio, abre nas boas-vindas.
 */
export function HomePage() {
  const { catalog, sheetRepository, campaignRepository } = useServices();
  const sheets = useLiveQuery(() => sheetRepository.list(), [sheetRepository]);
  const campaigns = useLiveQuery(() => campaignRepository.list(), [campaignRepository]);
  const templates = useLiveQuery(() => catalog.list(), [catalog]);
  const live = useLiveSession();
  const deviceId = useDeviceId();
  const atTable = useSheetAtTable();
  const [skipped, setSkipped] = useState(welcomeSeen);

  // Primeira vez: aparelho vazio e as boas-vindas ainda não vistas.
  if (!skipped && sheets?.length === 0 && campaigns?.length === 0) {
    return (
      <div className="space-y-6">
        <FriendInvites />
        <FriendSheets />
        <Welcome onSkip={() => setSkipped(true)} />
      </div>
    );
  }

  const templateOf = (id: string) => templates?.find((t) => t.id === id);
  const recent = [...(sheets ?? [])].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  const campaignOf = (sheetId: string) =>
    campaigns?.find((c) => c.members.some((member) => member.sheetId === sheetId));
  const sheetCount = (templateId: string) =>
    sheets?.filter((sheet) => sheet.templateRef.id === templateId).length ?? 0;
  const empty = sheets?.length === 0 && campaigns?.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl">Início</h1>
        <NewSheetDialog />
        <NewCampaignDialog />
      </div>

      <FriendInvites />
      <FriendSheets />
      <BackupReminder />

      {empty && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <p className="text-muted-foreground">Nenhuma ficha ou campanha ainda.</p>
          <ExampleButton />
        </div>
      )}

      {!empty && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            {campaigns && <LiveBanner campaigns={campaigns} />}

            <UpcomingSessions />

            {recent.length > 0 && (
              <Section
                title="Continuar de onde parou"
                action={
                  <Link
                    href="/fichas"
                    className="text-muted-foreground hover:text-foreground font-sans text-xs font-medium tracking-normal normal-case underline-offset-2 hover:underline"
                  >
                    Ver todas as fichas
                  </Link>
                }
              >
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {recent.map((sheet, index) => (
                    <li key={sheet.id}>
                      <SheetCard
                        sheet={sheet}
                        template={templateOf(sheet.templateRef.id)}
                        campaign={campaignOf(sheet.id)}
                        atTable={atTable === sheet.id}
                        position={index}
                      />
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {campaigns && campaigns.length > 0 && (
              <Section title="Campanhas">
                <ul className="bg-card divide-y rounded-xl border">
                  {campaigns.map((campaign) => {
                    const template = templateOf(campaign.templateRef.id);
                    const isLive = live.kind !== 'nenhuma' && live.campaignId === campaign.id;
                    const role =
                      deviceId && roleOf(campaign, deviceId) === 'mestre' ? 'Mestre' : 'Jogador';
                    return (
                      <li key={campaign.id}>
                        <Link
                          href={`/campanhas/${campaign.id}`}
                          className="hover:bg-secondary/50 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors sm:grid-cols-[minmax(0,1fr)_auto_5.5rem_auto]"
                        >
                          <span className="flex min-w-0 items-center gap-2.5 font-medium">
                            <SystemIcon
                              icon={template?.icon}
                              name={campaign.templateName}
                              className="size-5 text-[0.7rem]"
                            />
                            <span className="truncate">{campaign.name}</span>
                          </span>
                          <span className="hidden text-sm whitespace-nowrap sm:block">
                            {isLive ? (
                              <span className="flex items-center gap-1.5 text-(--sucesso,#2f7a4e)">
                                <span aria-hidden className="size-1.5 rounded-full bg-current" />
                                Ao vivo agora
                              </span>
                            ) : (
                              <span className="text-muted-foreground truncate">
                                {campaign.templateName}
                              </span>
                            )}
                          </span>
                          <span className="text-muted-foreground hidden text-xs font-semibold tracking-[0.1em] uppercase sm:block">
                            {role}
                          </span>
                          <ChevronRightIcon className="text-muted-foreground size-4" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}
          </div>

          <aside className="space-y-6">
            <Section title="Sistemas">
              <ul className="space-y-1">
                {templates?.map((template) => (
                  <li key={template.id} {...systemTheme(template)}>
                    <Link
                      href={`/sistemas/${template.id}`}
                      className="hover:bg-secondary/50 flex items-center gap-3 rounded-sm px-2 py-2 transition-colors"
                    >
                      <SystemIcon
                        icon={template.icon}
                        name={template.name}
                        className="size-7 text-xs"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{template.name}</span>
                        <span className="text-muted-foreground block text-xs">
                          {sheetCount(template.id) === 1
                            ? '1 ficha'
                            : `${sheetCount(template.id)} fichas`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <NewSystemDialog />
            </Section>
          </aside>
        </div>
      )}
    </div>
  );
}
