import {
  compileTemplate,
  computeDerived,
  linkedSheetId,
  roleOf,
  summaryResources,
  type Campaign,
  type CharacterSheet,
  type SystemTemplate,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DoorOpenIcon,
  MonitorIcon,
  PlusIcon,
  SettingsIcon,
  UserRoundIcon,
  UserRoundPlusIcon,
  type LucideIcon,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { BackupReminder } from '@/components/BackupSection';
import { FriendInvites } from '@/components/friends/FriendInvites';
import { FriendSheets } from '@/components/friends/FriendSheets';
import {
  pendingInvite,
  useFriendList,
  useFriendRequests,
  useNow,
} from '@/components/friends/use-friends';
import { formatNumber } from '@/components/sheet/format';
import { barColor } from '@/components/sheet/SheetVitals';
import { sinceText, useSheetAtTable } from '@/components/SheetCard';
import { Marca } from '@/components/Marca';
import { Button } from '@/components/ui/button';
import { useDeviceId } from '@/components/use-device';
import { systemTheme } from '@/components/use-system-accent';
import { HexPortrait } from './HexPortrait';

/** As fichas deste aparelho, com a mesa de cada uma. Sem nada ainda, só os dois começos. */
export function PhoneHome() {
  const { catalog, sheetRepository, campaignRepository } = useServices();
  const deviceId = useDeviceId();
  const now = useNow();
  const atTable = useSheetAtTable();
  const requests = useFriendRequests();
  const friends = useFriendList();
  const data = useLiveQuery(async () => {
    const [sheets, campaigns, templates] = await Promise.all([
      sheetRepository.list(),
      campaignRepository.list(),
      catalog.list(),
    ]);
    return { sheets, campaigns, templates: new Map(templates.map((t) => [t.id, t])) };
  }, [sheetRepository, campaignRepository, catalog]);
  if (!data || !deviceId) return null;

  const sheets = [...data.sheets].sort((a, b) => b.updatedAt - a.updatedAt);
  const mastered = data.campaigns.filter((c) => roleOf(c, deviceId) === 'mestre');
  const played = data.campaigns.filter((c) => roleOf(c, deviceId) !== 'mestre');
  const sheetOf = (campaign: Campaign) => linkedSheetId(campaign, deviceId);
  const tableOfSheet = (id: string) => played.find((campaign) => sheetOf(campaign) === id);
  // Sem ficha, ou com uma que já aparece em outra mesa: falta escolher o personagem.
  const waiting = played.filter((campaign) => {
    const id = sheetOf(campaign);
    return !sheets.some((sheet) => sheet.id === id) || tableOfSheet(id ?? '') !== campaign;
  });
  const fromFriends = (friends ?? []).some(
    (friend) => pendingInvite(friend, now) || (friend.sheetsIn?.length ?? 0) > 0,
  );
  if (sheets.length + data.campaigns.length === 0 && !fromFriends) return <FirstTime />;

  return (
    <>
      <header className="cabecalho sticky top-0 z-10 flex h-14 items-center gap-2.5 pr-1.5 pl-4 backdrop-blur">
        <Marca className="size-7 shrink-0" />
        <p className="font-heading marca mr-auto text-xl leading-none font-semibold uppercase">
          Tabularium
        </p>
        <TopIcon href="/amigos" label="Amigos" icon={UserRoundPlusIcon} news={requests > 0} />
        <TopIcon href="/configuracoes" label="Configurações" icon={SettingsIcon} />
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-3 px-4 pt-5 pb-10">
        <FriendInvites />
        <FriendSheets />
        <BackupReminder />
        <h1 className="text-2xl uppercase">Fichas</h1>
        {sheets.length > 0 && (
          <ul className="space-y-3">
            {sheets.map((sheet) => (
              <li key={sheet.id}>
                <SheetRow
                  sheet={sheet}
                  template={data.templates.get(sheet.templateRef.id)}
                  campaign={tableOfSheet(sheet.id)}
                  atTable={atTable === sheet.id}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" className="h-12 text-base" asChild>
            <Link href="/nova">
              <PlusIcon /> Nova ficha
            </Link>
          </Button>
          <Button className="h-12 text-base" asChild>
            <Link href="/convite" aria-label="Entrar com convite">
              <DoorOpenIcon /> Entrar
            </Link>
          </Button>
        </div>
        {waiting.length > 0 && (
          <CampaignRows
            title="Escolha seu personagem"
            icon={UserRoundIcon}
            campaigns={waiting}
            detail={(campaign) => `Mestre: ${campaign.gmName}`}
          />
        )}
        {mastered.length > 0 && (
          <CampaignRows
            title="Você é Mestre"
            icon={MonitorIcon}
            campaigns={mastered}
            detail={() => 'Abre no computador'}
          />
        )}
      </main>
    </>
  );
}

function FirstTime() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 p-4">
      <Marca className="mx-auto size-22" />
      <h1 className="marca mb-3 text-center text-3xl uppercase">Tabularium</h1>
      <Button className="h-12 text-base" asChild>
        <Link href="/convite">Entrar com convite</Link>
      </Button>
      <Button variant="outline" className="h-12 text-base" asChild>
        <Link href="/nova">Criar uma ficha</Link>
      </Button>
    </main>
  );
}

function TopIcon({
  href,
  label,
  icon: Icon,
  news = false,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Um ponto sobre o ícone: há algo esperando resposta. */
  news?: boolean;
}) {
  return (
    <Button variant="ghost" size="icon" className="relative size-11" asChild>
      <Link href={href} aria-label={label}>
        <Icon />
        {news && (
          <span aria-hidden className="bg-foreground absolute top-2 right-2 size-2 rounded-full" />
        )}
      </Link>
    </Button>
  );
}

function SheetRow({
  sheet,
  template,
  campaign,
  atTable,
}: {
  sheet: CharacterSheet;
  template: SystemTemplate | undefined;
  campaign: Campaign | undefined;
  atTable: boolean;
}) {
  return (
    <Link
      href={`/fichas/${sheet.id}`}
      data-ficha={sheet.id}
      {...systemTheme(template)}
      className="bg-card active:bg-accent grid min-h-29 grid-cols-[6.5rem_minmax(0,1fr)]"
    >
      <span
        data-retrato
        className="grid place-items-center overflow-hidden bg-[color-mix(in_srgb,var(--sistema,var(--traco))_26%,var(--card))]"
      >
        {sheet.portrait ? (
          <img
            src={sheet.portrait.src}
            alt=""
            loading="lazy"
            className="size-full max-h-36 object-cover object-top"
          />
        ) : (
          <HexPortrait name={sheet.name} portrait={undefined} className="h-14 w-15 text-3xl" />
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5 px-3.5 py-3">
        <span className="font-heading text-2xl leading-tight font-semibold wrap-anywhere">
          {sheet.name}
        </span>
        <span className="text-muted-foreground truncate text-sm">
          {campaign?.name ?? template?.name ?? sheet.templateRef.id}
        </span>
        {atTable ? (
          <span className="flex items-center gap-1.5 text-sm font-medium text-(--sucesso)">
            <span aria-hidden className="size-2 rounded-full bg-current" /> Na mesa
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">{sinceText(sheet.updatedAt)}</span>
        )}
        {template && <LifeBar sheet={sheet} template={template} />}
      </span>
    </Link>
  );
}

/** O primeiro recurso da ficha (Vida, na maioria dos sistemas). */
function LifeBar({ sheet, template }: { sheet: CharacterSheet; template: SystemTemplate }) {
  const life = useMemo(() => {
    const compiled = compileTemplate(template);
    if (!compiled.ok) return undefined;
    const derived = computeDerived(compiled.value, sheet.values, sheet.bonuses);
    return summaryResources(compiled.value, sheet.values, derived)[0];
  }, [template, sheet.values, sheet.bonuses]);
  if (!life) return null;
  const { field, value, max } = life;
  const percent = max && max > 0 ? Math.max(0, Math.min(100, (value.current / max) * 100)) : 0;
  return (
    <span className="mt-auto block pt-1.5">
      <span className="flex justify-between gap-2 text-[0.9375rem]">
        <span className="truncate">{field.label}</span>
        <span className="font-mono font-semibold">
          {formatNumber(value.current)}
          {max !== undefined && `/${formatNumber(max)}`}
        </span>
      </span>
      <span aria-hidden className="bg-muted mt-1 block h-[7px] overflow-hidden rounded-xs">
        <span
          className="block h-full"
          style={{
            width: `${percent}%`,
            background: barColor(field.type === 'resource' ? field.color : undefined, percent),
          }}
        />
      </span>
    </span>
  );
}

function CampaignRows({
  title,
  icon: Icon,
  campaigns,
  detail,
}: {
  title: string;
  icon: LucideIcon;
  campaigns: readonly Campaign[];
  detail: (campaign: Campaign) => string;
}) {
  return (
    <section className="space-y-2.5 pt-3">
      <h2 className="font-heading text-xl font-semibold uppercase">{title}</h2>
      <ul className="space-y-2">
        {campaigns.map((campaign) => (
          <li key={campaign.id}>
            <Link
              href={`/campanhas/${campaign.id}`}
              className="bg-card active:bg-accent flex min-h-15 items-center gap-3.5 rounded-xs border px-3.5 py-2"
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block truncate">{campaign.name}</span>
                <span className="text-muted-foreground block truncate text-sm">
                  {detail(campaign)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
