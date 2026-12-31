import {
  compileTemplate,
  computeDerived,
  summaryResources,
  type Campaign,
  type CharacterSheet,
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
import { lookOf as pathfinderLook } from '@/components/sheet/pathfinder/look';
import { ClassCard } from '@/components/sheet/pathfinder/icons';
import { classOf } from '@/components/sheet/pathfinder/rules';
import { ClassIcon, classIdOf } from '@/components/sheet/dnd/ClassIcon';
import { lookOf as dndLook } from '@/components/sheet/dnd/look';
import { DND_TEMPLATE_ID } from '@/components/sheet/dnd/template-id';
import { PATHFINDER_TEMPLATE_ID } from '@/components/sheet/pathfinder/rules';
import { lookOf as vacuoLook } from '@/components/sheet/vacuo/look';
import { Helmet, Scanner } from '@/components/sheet/vacuo/parts';
import { VACUO_TEMPLATE_ID } from '@/components/sheet/vacuo/rules';
import { lookOf as sacramentoLook } from '@/components/sheet/sacramento/look';
import { SACRAMENTO_TEMPLATE_ID } from '@/components/sheet/sacramento/template-id';
import { useCthulhuCover } from '@/components/sheet/chamado-de-cthulhu/use-cover';
import { useDeltaVerdeCover } from '@/components/sheet/delta-verde/use-cover';
import { useSegundaOrdemCover } from '@/components/sheet/segunda-ordem/use-cover';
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

/** O que o cartão mostra: vale para a ficha guardada e para a que veio da sessão. */
export type PosterSheet = Pick<
  CharacterSheet,
  'name' | 'portrait' | 'templateRef' | 'values' | 'bonuses'
>;

/** Os dois primeiros recursos da ficha (PV, PE…) em barras finas, na cor de cada um. */
function SheetCardVitals({
  sheet,
  template,
}: {
  sheet: PosterSheet;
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
  const resources = summaryResources(compiled, sheet.values, derived).slice(0, 2);
  if (resources.length === 0) return null;
  return (
    <div className="grid gap-2">
      {resources.map(({ field, value, max }) => (
        <div key={field.id}>
          <ResourceSummary field={field} value={value} max={max} />
        </div>
      ))}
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
function cardLook(
  sheet: PosterSheet,
  cover: ReturnType<typeof useSegundaOrdemCover>,
  /** A cor, a letra e o fundo de quem joga Chamado de Cthulhu ou Delta Verde. */
  era: ReturnType<typeof useCthulhuCover>,
) {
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
  if (sheet.templateRef.id === VACUO_TEMPLATE_ID) {
    return {
      className: 'dark vc-cores',
      theme: textOf(sheet.values, 'tema') || 'cargueiro',
      style: vacuoLook(sheet.values).style,
      figure: (
        <>
          <Scanner />
          <span data-retrato className="cartao-retrato">
            {image || <Helmet />}
          </span>
        </>
      ),
    };
  }
  if (sheet.templateRef.id === PATHFINDER_TEMPLATE_ID) {
    const look = pathfinderLook(sheet.values);
    return {
      className: 'dark pf-cores',
      theme: look['data-tema'],
      style: look.style,
      figure: (
        <span data-retrato className="cartao-retrato">
          {image || <ClassCard id={classOf(sheet.values)?.id ?? ''} />}
        </span>
      ),
    };
  }
  if (sheet.templateRef.id === SACRAMENTO_TEMPLATE_ID) {
    const look = sacramentoLook(sheet.values);
    return {
      className: 'dark sac-cores',
      theme: look['data-tema'],
      style: look.style,
      figure: (
        <span data-retrato className="cartao-retrato">
          {image || <Hat />}
        </span>
      ),
    };
  }
  if (sheet.templateRef.id === DND_TEMPLATE_ID) {
    const look = dndLook(sheet.values);
    return {
      className: 'dark dnd-cores',
      theme: look['data-tema'],
      style: look.style,
      figure: (
        <span data-retrato className="cartao-retrato">
          {image || <ClassIcon id={classIdOf(textOf(sheet.values, 'classe'))} size={96} />}
        </span>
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
  const portrait = (
    <span data-retrato className="cartao-retrato">
      {image || (
        <span className="cartao-inicial selo-hex">
          {(sheet.name.trim()[0] ?? '?').toLocaleUpperCase('pt-BR')}
        </span>
      )}
    </span>
  );
  if (cover) {
    return {
      className: 'dark cartao-segunda',
      style: {
        '--so-cor': cover.cor,
        '--so-letra': `'${cover.letra}'`,
        '--so-peso': cover.peso,
      } as CSSProperties,
      figure: (
        <>
          <span
            className="cartao-cena"
            data-tinge={cover.tinge || undefined}
            style={{ backgroundImage: `url("${cover.fundo}")` }}
          />
          {portrait}
        </>
      ),
    };
  }
  if (era) {
    return {
      className: 'dark cartao-epoca',
      style: {
        '--ct-cor': era.cor,
        '--ct-letra': era.letra,
        '--ct-h': era.matiz,
        '--ct-s': era.forca,
      } as CSSProperties,
      figure: (
        <>
          <span className="cartao-cena" style={{ background: era.fundo, opacity: era.opacidade }} />
          {portrait}
        </>
      ),
    };
  }
  return { figure: portrait };
}

/** O personagem na cena do sistema, com o nome; embaixo, os recursos e o que vier em `children`. */
export function SheetPoster({
  sheet,
  template,
  position = 0,
  overline,
  subtitle,
  href,
  children,
}: {
  sheet: PosterSheet;
  template: SystemTemplate | undefined;
  /** Posição na lista: os cartões entram um depois do outro. */
  position?: number;
  overline?: string;
  subtitle?: string | undefined;
  /** O cartão todo abre este endereço; os botões de `children` continuam valendo. */
  href?: string | undefined;
  children: ReactNode;
}) {
  const cthulhu = useCthulhuCover(sheet);
  const delta = useDeltaVerdeCover(sheet);
  const look = cardLook(sheet, useSegundaOrdemCover(sheet), cthulhu ?? delta);
  return (
    <article
      {...systemTheme(template)}
      className={cn('cartao-ficha', look.className, href && 'cartao-abre')}
      data-tema={look.theme}
      style={{ ...look.style, '--i': position } as CSSProperties}
    >
      <div aria-hidden className="cartao-figura">
        {look.figure}
      </div>
      <div className="cartao-legenda">
        <div>
          {overline && <p>{overline}</p>}
          <h3>
            {href ? (
              <Link href={href} className="cartao-link">
                {sheet.name}
              </Link>
            ) : (
              sheet.name
            )}
          </h3>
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

/** O chapéu de Sacramento, enquanto não há retrato. */
const Hat = () => (
  <svg viewBox="0 0 512 512" width={96} height={96} fill="currentColor" aria-hidden>
    <path d="M199.117 111.268c-2.435.007-4.816.524-7.117 1.675c-18.365 9.194-38.59 129.65-50.16 164.987c45.64 13.262 87.106 16.556 115.314 16.425c28.21-.13 68.652-3.635 112.97-16.49C358.53 242.48 338.34 122.123 320 112.943c-21.065-10.53-48.73 31.998-64 32c-13.6.002-37.05-33.734-56.883-33.675M224 160c11.53 40.5 9.107 74.724 0 96s-32 11.235-32 0c25.333-6.927 26.21-35.5 32-96m64 0c5.79 60.5 6.667 89.073 32 96c0 11.235-22.893 21.276-32 0s-11.53-55.5 0-96M46.79 263.127c-17.5.4-24.138 17.83-14.79 40.873c11.088 30.345 58.972 96.774 112 96c24.103-.352 31.438-15.483 112-16s87.88 15.648 112 16c53.017.774 100.907-65.655 112-96c13.006-32.066-4.934-53.25-40.016-32.84c-21.85 11.926-44.06 17.898-65.984 24.48c-.02 0-.044.024-.064.024v-.006c-45.8 13.756-87.924 17.486-116.754 17.615c-28.83.13-72.027-3.357-119.145-17.548c-21.897-6.618-44.09-12.59-66.027-24.565c-9.866-5.74-18.374-8.19-25.22-8.033" />
  </svg>
);
