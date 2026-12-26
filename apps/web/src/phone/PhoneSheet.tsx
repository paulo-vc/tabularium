import type { Campaign } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  EllipsisVerticalIcon,
  EyeIcon,
  MessageCircleIcon,
  SwordsIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { RemoveCampaignDialog } from '@/components/campaign/DangerZone';
import { SendSheetDialog } from '@/components/friends/SendSheetDialog';
import { ChatPage, useRollHistoryRequest } from '@/components/live/ChatDock';
import { useLiveSession } from '@/components/live/use-live-session';
import { BonusesDialog } from '@/components/sheet/Bonuses';
import { DeleteSheetDialog } from '@/components/sheet/DeleteSheet';
import { PortraitPicker } from '@/components/sheet/Portrait';
import { ONE_PIECE_TEMPLATE_ID } from '@/components/sheet/one-piece/rules';
import { RestDialog, restKinds } from '@/components/sheet/RestButton';
import { useDraft } from '@/components/sheet/use-draft';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useHeightVar } from '@/components/use-height-var';
import { systemTheme } from '@/components/use-system-accent';
import { cn } from '@/lib/utils';
import { SheetPage, type SheetFrameProps } from '@/pages/SheetPage';
import { readableParts, readingLabel, SystemPage, useSeesGmContent } from '@/pages/SystemPage';
import { HexPortrait } from './HexPortrait';
import { rememberSheet } from './last-sheet';
import { BackButton } from './PhonePage';
import { TableNow } from './TableNow';
import { TableShown } from './TableShown';
import { UnreadChat } from './unread-chat';

/** A parte da mesa que está à vista; sem ela, é o lado da ficha. */
const Part = createContext<string | undefined>(undefined);

/** A ficha e, do outro lado dela, a mesa em que ela joga. */
export function PhoneSheet({ id, part }: { id: string; part: string | undefined }) {
  useEffect(() => rememberSheet(id), [id]);
  return (
    <Part value={part}>
      <SheetPage id={id} frame={SheetFrame} />
    </Part>
  );
}

/** O códice do sistema, com a volta para a ficha. */
export function SheetCodex({ id }: { id: string }) {
  const { sheetRepository } = useServices();
  const sheet = useLiveQuery(
    async () => (await sheetRepository.get(id)) ?? null,
    [sheetRepository, id],
  );
  if (!sheet) return null;
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-3 pb-10">
      <SystemPage
        id={sheet.templateRef.id}
        back={{ href: `/fichas/${id}`, label: `Voltar a ${sheet.name}` }}
      />
    </main>
  );
}

function SheetFrame(props: SheetFrameProps) {
  const { sheet, compiled, values, derived, campaign, look, children } = props;
  const chosen = useContext(Part);
  // Sem campanha não há mesa: o endereço dela mostra a ficha.
  const part = campaign ? chosen : undefined;
  const [, navigate] = useLocation();
  const top = useHeightVar('--topo-ficha');
  useScrollOfEachSide(part);
  // O resultado tocado na mesa de dados leva às rolagens da mesa.
  useRollHistoryRequest(() => campaign && navigate(`/fichas/${sheet.id}/mesa`));
  return (
    <div className="flex flex-1 flex-col" {...systemTheme(compiled.template)}>
      <header ref={top} className="bg-background sticky top-0 z-20">
        <div
          className={cn(
            'mx-auto flex h-15 max-w-7xl items-center gap-2 px-1.5',
            !campaign && 'cabecalho relative max-w-none',
          )}
        >
          <BackButton />
          <Identity {...props} />
          <SheetMenu {...props} />
        </div>
        {campaign && <Sides sheetId={sheet.id} campaign={campaign} table={part !== undefined} />}
      </header>
      {/* Escondida, e não desmontada, enquanto se olha a mesa. */}
      <main
        hidden={part !== undefined}
        className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-[calc(var(--barra-polegar,0px)+var(--pedido,0px)+var(--vez,0px)+2rem)]"
      >
        {children}
      </main>
      {campaign && part && (
        <>
          {part === 'chat' ? (
            <main className="fixed inset-x-0 top-(--topo-ficha) bottom-(--barra-polegar) flex">
              <ChatPage campaignId={campaign.id} />
            </main>
          ) : (
            <main className="lado-mesa mx-auto w-full max-w-2xl flex-1 space-y-7 px-4 pt-5 pb-[calc(var(--barra-polegar,0px)+var(--pedido,0px)+var(--vez,0px)+2rem)]">
              {part === 'mostrado' ? (
                <TableShown campaignId={campaign.id} />
              ) : (
                <TableNow
                  campaign={campaign}
                  sheet={sheet}
                  compiled={compiled}
                  values={values}
                  derived={derived}
                  oneShot={look === 'imagem'}
                />
              )}
            </main>
          )}
          <TableBar sheetId={sheet.id} campaignId={campaign.id} part={part} />
        </>
      )}
    </div>
  );
}

/** Cada lado volta de onde estava; as partes da mesa começam do alto. */
function useScrollOfEachSide(part: string | undefined) {
  const sheetAt = useRef(0);
  const first = useRef(true);
  const onSheet = part === undefined;
  useEffect(() => {
    if (!onSheet) return;
    const keep = () => {
      sheetAt.current = window.scrollY;
    };
    window.addEventListener('scroll', keep, { passive: true });
    return () => window.removeEventListener('scroll', keep);
  }, [onSheet]);
  useLayoutEffect(() => {
    if (first.current) first.current = false;
    else window.scrollTo(0, part === undefined ? sheetAt.current : 0);
  }, [part]);
}

/** Retrato, nome e mesa. Nas folhas desenhadas, o nome e o retrato se mudam nelas. */
function Identity({ sheet, compiled, campaign, look }: SheetFrameProps) {
  const { sheets } = useServices();
  const name = useDraft(
    sheet.name,
    (next: string) => {
      if (next.trim()) void sheets.rename(sheet.id, next);
    },
    400,
  );
  const face = (
    <HexPortrait name={sheet.name} portrait={sheet.portrait} className="h-9.5 w-10.5 text-xl" />
  );
  const title = 'font-heading text-[1.375rem] leading-6 font-semibold';
  return (
    <>
      {look === 'simples' ? (
        <PortraitPicker
          sheetId={sheet.id}
          name={sheet.name}
          portrait={sheet.portrait}
          face={face}
          className="size-11 bg-transparent"
        />
      ) : (
        <span className="grid size-11 shrink-0 place-items-center">{face}</span>
      )}
      <div className="min-w-0 flex-1">
        {look === 'simples' ? (
          <Input
            aria-label="Nome da ficha"
            value={name.draft}
            maxLength={100}
            autoComplete="off"
            onChange={(event) => name.change(event.target.value)}
            onBlur={() => {
              name.blur();
              if (!name.draft.trim()) name.setDraft(sheet.name);
            }}
            className={cn(
              title,
              'h-6 min-h-0 truncate rounded-none pointer-coarse:min-h-0 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 md:text-[1.375rem] dark:bg-transparent',
            )}
          />
        ) : (
          <h1 className={cn(title, 'truncate')}>{sheet.name}</h1>
        )}
        <p className="text-muted-foreground truncate text-sm leading-5">
          {campaign?.name ?? compiled.template.name}
        </p>
      </div>
    </>
  );
}

const badge =
  'bg-foreground text-background grid h-4.5 min-w-4.5 place-items-center rounded-xs px-1 font-mono text-xs font-bold';

/** Os dois lados: a ficha e a mesa, com o estado da conexão. */
function Sides({
  sheetId,
  campaign,
  table,
}: {
  sheetId: string;
  campaign: Campaign;
  table: boolean;
}) {
  const live = useLiveSession();
  const unread = useContext(UnreadChat);
  const mine = live.kind === 'jogador' && live.campaignId === campaign.id ? live : undefined;
  const connected = mine?.status.state === 'conectado';
  const side = (current: boolean) =>
    cn(
      'flex min-h-11.5 flex-1 items-center justify-center gap-2 border-b-2 font-semibold',
      current ? 'border-(--sistema,var(--foreground))' : 'text-muted-foreground border-transparent',
    );
  return (
    <nav aria-label="Lados" className="flex border-b">
      <Link
        href={`/fichas/${sheetId}`}
        replace
        aria-current={table ? undefined : 'page'}
        className={side(!table)}
      >
        Ficha
      </Link>
      <Link
        href={`/fichas/${sheetId}/mesa`}
        replace
        aria-current={table ? 'page' : undefined}
        className={side(table)}
      >
        {mine && (
          <span
            role="img"
            aria-label={connected ? 'Conectado' : 'Sem conexão'}
            className={cn('size-2 rounded-full', connected ? 'bg-(--sucesso)' : 'bg-amber-500')}
          />
        )}
        Mesa
        {!table && mine && unread > 0 && (
          <span className={badge} aria-label={`${unread} mensagens novas`}>
            {unread}
          </span>
        )}
      </Link>
    </nav>
  );
}

const PARTS: readonly { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'agora', label: 'Agora', icon: SwordsIcon },
  { id: 'mostrado', label: 'Mostrado', icon: EyeIcon },
  { id: 'chat', label: 'Chat', icon: MessageCircleIcon },
];

function TableBar({
  sheetId,
  campaignId,
  part,
}: {
  sheetId: string;
  campaignId: string;
  part: string;
}) {
  const bar = useHeightVar('--barra-polegar');
  const live = useLiveSession();
  const unread = useContext(UnreadChat);
  const news = live.kind === 'jogador' && live.campaignId === campaignId ? unread : 0;
  const current = PARTS.some(({ id }) => id === part) ? part : 'agora';
  return (
    <nav
      ref={bar}
      aria-label="Mesa"
      className="bg-background/95 fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-2xl">
        {PARTS.map(({ id, label, icon: Icon }) => (
          <Link
            key={id}
            href={`/fichas/${sheetId}/mesa${id === 'agora' ? '' : `/${id}`}`}
            replace
            aria-current={current === id ? 'page' : undefined}
            className={cn(
              'relative flex h-15.5 flex-1 flex-col items-center justify-center gap-1 text-sm font-medium',
              current === id
                ? 'before:bg-foreground before:absolute before:-top-px before:h-0.5 before:w-10'
                : 'text-muted-foreground',
            )}
          >
            <span className="relative">
              <Icon className="size-5" aria-hidden />
              {id === 'chat' && news > 0 && (
                <span
                  className={cn(badge, 'absolute -top-1.5 left-3.5')}
                  aria-label={`${news} mensagens novas`}
                >
                  {news}
                </span>
              )}
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

type Window = 'descanso' | 'bonus' | 'enviar' | 'sair' | 'excluir';

/** O que mais se faz com a ficha, numa folha que sobe de baixo. */
function SheetMenu({
  sheet,
  compiled,
  values,
  derived,
  onChange,
  campaign,
  bonusEditor,
  look,
}: SheetFrameProps) {
  const { sheets, session, campaigns } = useServices();
  const [, navigate] = useLocation();
  const live = useLiveSession();
  const { template } = compiled;
  const seesGm = useSeesGmContent(template);
  const [menu, setMenu] = useState(false);
  const [window, setWindow] = useState<Window | null>(null);
  const windowProps = (id: Window) => ({
    open: window === id,
    onOpenChange: (open: boolean) => setWindow(open ? id : null),
  });
  const reading = readingLabel(readableParts(template, seesGm));
  const playing = campaign && live.kind === 'jogador' && live.campaignId === campaign.id;
  const isImage = look === 'imagem';

  const item = (label: string, run: () => void, destructive = false) => (
    <li>
      <button
        type="button"
        className={cn(
          'active:bg-accent focus-visible:bg-accent flex min-h-12.5 w-full items-center px-4 text-left text-base outline-none',
          destructive && 'text-destructive',
        )}
        onClick={() => {
          setMenu(false);
          run();
        }}
      >
        {label}
      </button>
    </li>
  );
  return (
    <>
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11" aria-label="Ações da ficha">
            <EllipsisVerticalIcon />
          </Button>
        </DialogTrigger>
        <BottomSheet title="Ações da ficha">
          <ul>
            {/* A folha de One Piece já tem o descanso dela. */}
            {!isImage &&
              template.id !== ONE_PIECE_TEMPLATE_ID &&
              restKinds(compiled).length > 0 &&
              item('Descansar', () => setWindow('descanso'))}
            {/* Nas folhas desenhadas, os bônus já têm lugar. */}
            {look === 'simples' &&
              !template.bonusTab &&
              item('Bônus e efeitos', () => setWindow('bonus'))}
            {reading && item(`${reading} do sistema`, () => navigate(`/fichas/${sheet.id}/codice`))}
            {!isImage && (
              <>
                {item('Enviar a um amigo', () => setWindow('enviar'))}
                {item('Duplicar', () => {
                  void sheets.duplicate(sheet.id).then((copy) => {
                    if (copy) navigate(`/fichas/${copy.id}`);
                  });
                })}
                {item('Salvar em PDF', () => navigate(`/fichas/${sheet.id}/imprimir`))}
              </>
            )}
            {playing && item('Sair da sessão', () => void session.stop())}
            {campaign &&
              item('Trocar de personagem', () => navigate(`/campanhas/${campaign.id}/trocar`))}
            {campaign && item('Sair da campanha', () => setWindow('sair'))}
            {item('Excluir ficha', () => setWindow('excluir'), true)}
          </ul>
        </BottomSheet>
      </Dialog>
      <RestDialog {...{ compiled, values, derived, onChange }} {...windowProps('descanso')} />
      <BonusesDialog editor={bonusEditor} {...windowProps('bonus')} />
      <SendSheetDialog sheet={{ ...sheet, values }} {...windowProps('enviar')} />
      <DeleteSheetDialog sheet={sheet} {...windowProps('excluir')} />
      {campaign && (
        <RemoveCampaignDialog
          campaign={campaign}
          title="Sair da campanha"
          description="O que o Mestre mostrou sai deste aparelho. A ficha continua em Fichas."
          action="Sair"
          onConfirm={async () => {
            if (playing) await session.stop();
            await campaigns.delete(campaign.id);
            navigate(`/fichas/${sheet.id}`, { replace: true });
          }}
          {...windowProps('sair')}
        />
      )}
    </>
  );
}

function BottomSheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <DialogContent
      showCloseButton={false}
      className="data-open:slide-in-from-bottom data-closed:slide-out-to-bottom data-open:zoom-in-100 data-closed:zoom-out-100 top-auto bottom-0 max-h-[85dvh] max-w-lg translate-y-0 gap-0 overflow-y-auto rounded-none p-0 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] duration-200 sm:max-w-lg"
    >
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <DialogDescription className="sr-only">Escolha uma ação.</DialogDescription>
      {children}
    </DialogContent>
  );
}
