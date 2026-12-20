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
import { SendIcon, Trash2Icon } from 'lucide-react';
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'wouter';
import { useServices } from '@/app/services-context';
import { SendSheetDialog } from '@/components/friends/SendSheetDialog';
import { DeleteSheetDialog } from '@/components/sheet/DeleteSheet';
import { MysteriumEmblem, MysteriumScene } from '@/components/sheet/mysterium/MysteriumGlyphs';
import { resolveAccent, themeById, themeVars } from '@/components/sheet/mysterium/themes';
import { Engraving, SeaScene } from '@/components/sheet/one-piece/OnePieceArt';
import { ONE_PIECE_TEMPLATE_ID, textOf } from '@/components/sheet/one-piece/rules';
import { ResourceSummary } from '@/components/live/PlayerCard';
import { useLiveSession } from '@/components/live/use-live-session';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { useDeviceId } from '@/components/use-device';
import { systemTheme } from '@/components/use-system-accent';
import { cn } from '@/lib/utils';
import './sheet/mysterium/mysterium.css';
import './sheet/one-piece/one-piece.css';
import './sheet-card.css';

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
    <div className="grid gap-2">
      {resources.map((field) => {
        const value = sheet.values[field.id] as ResourceValue | undefined;
        const max = derived.resourceMax[field.id];
        if (!value || typeof value !== 'object' || !('current' in value)) return null;
        return (
          <div key={field.id}>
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

/** A aparência do cartão é a da ficha que ele abre, com o tema escolhido nela. */
function cardLook(sheet: CharacterSheet) {
  const { src } = sheet.portrait ?? {};
  const image = src && <img src={src} alt="" loading="lazy" />;
  if (sheet.templateRef.id === ONE_PIECE_TEMPLATE_ID) {
    return {
      className: 'dark op-cores',
      theme: textOf(sheet.values, 'tema') || 'mar',
      figure: (
        <>
          <SeaScene />
          <span data-retrato className="op-cartaz">
            <span className="op-prensa op-wanted">Wanted</span>
            <span className="op-foto">{image || <Engraving />}</span>
          </span>
        </>
      ),
    };
  }
  if (sheet.templateRef.id === 'ordem-paranormal-2-mysterium') {
    const theme = themeById(textOf(sheet.values, 'tema'));
    const accent = resolveAccent(theme, textOf(sheet.values, 'cor_tema'));
    return {
      className: 'dark cartao-ordem',
      style: themeVars(accent, theme.font),
      figure: (
        <>
          <MysteriumScene />
          <span data-retrato className="cartao-retrato">
            {image || <MysteriumEmblem />}
          </span>
        </>
      ),
    };
  }
  return {
    figure: (
      <span data-retrato className="cartao-retrato">
        {image || (
          <span className="cartao-inicial selo-hex">
            {(sheet.name.trim()[0] ?? '?').toLocaleUpperCase('pt-BR')}
          </span>
        )}
      </span>
    ),
  };
}

/** O personagem na cena do sistema, com o nome; embaixo, os recursos e o que vier em `children`. */
export function SheetPoster({
  sheet,
  template,
  position = 0,
  overline,
  subtitle,
  children,
}: {
  sheet: CharacterSheet;
  template: SystemTemplate | undefined;
  /** Posição na lista: os cartões entram um depois do outro. */
  position?: number;
  overline?: string;
  subtitle?: string | undefined;
  children: ReactNode;
}) {
  const look = cardLook(sheet);
  return (
    <article
      {...systemTheme(template)}
      className={cn('cartao-ficha', look.className)}
      data-tema={look.theme}
      style={{ ...look.style, '--i': position } as CSSProperties}
    >
      <div aria-hidden className="cartao-figura">
        {look.figure}
      </div>
      <div className="cartao-legenda">
        <div>
          {overline && <p>{overline}</p>}
          <h3>{sheet.name}</h3>
          {subtitle && <p className="text-muted-foreground truncate">{subtitle}</p>}
        </div>
        <SheetCardVitals sheet={sheet} template={template} />
        {children}
      </div>
    </article>
  );
}

/**
 * Cartão de ficha (Início e lista de fichas): o personagem na cena do sistema, o nome, a
 * campanha, os recursos e a última mudança (ou "Na mesa"). O botão direito, ou segurar o dedo,
 * abre o menu para enviar a um amigo ou excluir.
 */
export function SheetCard({
  sheet,
  template,
  campaign,
  atTable,
  position = 0,
}: {
  sheet: CharacterSheet;
  template: SystemTemplate | undefined;
  campaign: Campaign | undefined;
  atTable: boolean;
  /** Posição na lista: os cartões entram um depois do outro. */
  position?: number;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sending, setSending] = useState(false);
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <Link
            href={`/fichas/${sheet.id}`}
            {...systemTheme(template)}
            data-ficha={sheet.id}
            className="block h-full focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <SheetPoster
              sheet={sheet}
              template={template}
              position={position}
              subtitle={campaign?.name}
            >
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground truncate">
                  {template?.name ?? sheet.templateRef.id}
                </span>
                {atTable ? (
                  <span className="flex shrink-0 items-center gap-1.5 font-semibold text-(--sucesso,#2f7a4e)">
                    <span aria-hidden className="size-1.5 rounded-full bg-current" />
                    Na mesa
                  </span>
                ) : (
                  <span className="text-muted-foreground shrink-0">
                    {sinceText(sheet.updatedAt)}
                  </span>
                )}
              </div>
            </SheetPoster>
          </Link>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => setSending(true)}>
            <SendIcon /> Enviar a um amigo
          </ContextMenuItem>
          <ContextMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2Icon /> Excluir ficha
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <SendSheetDialog sheet={sheet} open={sending} onOpenChange={setSending} />
      <DeleteSheetDialog sheet={sheet} open={confirmDelete} onOpenChange={setConfirmDelete} />
    </>
  );
}
