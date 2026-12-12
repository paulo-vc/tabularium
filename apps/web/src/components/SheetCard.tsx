import {
  compileTemplate,
  computeDerived,
  conditionallyHidden,
  type Campaign,
  type CharacterSheet,
  type ResourceValue,
  type SystemTemplate,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { CharacterPortrait } from '@/components/sheet/Portrait';
import { ResourceSummary } from '@/components/live/PlayerCard';
import { useLiveSession } from '@/components/live/use-live-session';
import { useDeviceId } from '@/components/use-device';
import { systemTheme } from '@/components/use-system-accent';

/** Os dois primeiros recursos da ficha (PV, PE…) em barras finas, na cor de cada um. */
function SheetCardVitals({
  sheet,
  template,
}: {
  sheet: CharacterSheet;
  template: SystemTemplate | undefined;
}) {
  const compiled = useMemo(() => {
    const result = template ? compileTemplate(template) : undefined;
    return result?.ok ? result.value : undefined;
  }, [template]);
  const derived = useMemo(
    () => (compiled ? computeDerived(compiled, sheet.values, sheet.bonuses) : undefined),
    [compiled, sheet.values, sheet.bonuses],
  );
  if (!compiled || !derived) return null;
  const hidden = conditionallyHidden(compiled, sheet.values);
  // Os recursos que o sistema põe no resumo do Mestre (PV, PE…); sem resumo, o primeiro.
  const summary = compiled.template.layouts.gmSummary;
  const all = compiled.template.fields.filter(
    (field) => field.type === 'resource' && !hidden.has(field.id),
  );
  const resources = (
    summary?.length ? all.filter((field) => summary.includes(field.id)) : all.slice(0, 1)
  ).slice(0, 2);
  if (resources.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
      {resources.map((field) => {
        const value = sheet.values[field.id] as ResourceValue | undefined;
        const max = derived.resourceMax[field.id];
        if (!value || typeof value !== 'object' || !('current' in value)) return null;
        return (
          <div key={field.id} className={resources.length === 1 ? 'col-span-2' : 'grid'}>
            <ResourceSummary field={field} value={value} max={max?.ok ? max.value : value.max} />
          </div>
        );
      })}
    </div>
  );
}

const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

/** "agora", "há 5 min", "ontem", "há 3 dias"… */
export function sinceText(timestamp: number, now = Date.now()): string {
  const minutes = Math.round((timestamp - now) / 60_000);
  if (minutes > -1) return 'agora';
  if (minutes > -60) return relative.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relative.format(hours, 'hour');
  const days = Math.round(hours / 24);
  if (days > -30) return relative.format(days, 'day');
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(timestamp);
}

/** A ficha que está na mesa agora, neste aparelho (jogador conectado a uma sessão). */
export function useSheetAtTable(): string | undefined {
  const live = useLiveSession();
  const deviceId = useDeviceId();
  const { campaignRepository } = useServices();
  const campaignId = live.kind === 'jogador' ? live.campaignId : undefined;
  const campaign = useLiveQuery(
    async () => (campaignId ? campaignRepository.get(campaignId) : undefined),
    [campaignRepository, campaignId],
  );
  return campaign?.members.find((member) => member.userId === deviceId)?.sheetId;
}

/**
 * Card de ficha (Início e lista de fichas): retrato, nome, a campanha, os recursos, o sistema
 * e a última mudança (ou "Na mesa"). O sigilo do sistema fica como marca d'água.
 */
export function SheetCard({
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
  const systemName = template?.name ?? sheet.templateRef.id;
  return (
    <Link
      href={`/fichas/${sheet.id}`}
      {...systemTheme(template)}
      className="group block h-full rounded-xl focus-visible:outline-2"
    >
      <article className="painel-ficha bg-card group-hover:border-foreground/30 flex h-full flex-col gap-4 rounded-xl border p-4 transition-colors">
        <div className="flex min-w-0 items-center gap-3">
          <CharacterPortrait portrait={sheet.portrait} name={sheet.name} className="size-11" />
          <div className="min-w-0">
            <h3 className="font-heading truncate text-lg leading-tight font-semibold tracking-wide uppercase">
              {sheet.name}
            </h3>
            {campaign && <p className="text-muted-foreground truncate text-sm">{campaign.name}</p>}
          </div>
        </div>
        <SheetCardVitals sheet={sheet} template={template} />
        <div className="mt-auto flex items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground flex min-w-0 items-center gap-1.5">
            <span aria-hidden className="selo-hex size-3 shrink-0 bg-(--sistema,var(--traco))" />
            <span className="truncate">{systemName}</span>
          </span>
          {atTable ? (
            <span className="flex shrink-0 items-center gap-1.5 font-semibold tracking-wide text-(--sucesso,#2f7a4e) uppercase">
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
              Na mesa
            </span>
          ) : (
            <span className="text-muted-foreground shrink-0">{sinceText(sheet.updatedAt)}</span>
          )}
        </div>
      </article>
    </Link>
  );
}
