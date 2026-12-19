import { useLiveQuery } from 'dexie-react-hooks';
import {
  HouseIcon,
  LayersIcon,
  LayoutGridIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  ScrollTextIcon,
  SettingsIcon,
  UserRoundPlusIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useRoute } from 'wouter';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import { FriendNotices } from './friends/FriendNotices';
import { useFriendRequests } from './friends/use-friends';
import { Marca } from './Marca';
import { SectionSlotContext, type SectionSlot } from './section-slot';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { useMediaQuery } from './use-media-query';
import { ChatDock } from './live/ChatDock';
import { CutsceneOverlay } from './live/CutsceneOverlay';
import { DiceWindow } from './live/DiceWindow';
import { MusicPlayer } from './live/MusicPlayer';
import { GmChangeNotice } from './live/GmChangeNotice';
import { LiveSessionIndicator } from './live/LiveSessionIndicator';
import { RollNotice } from './live/RollNotice';
import { RollRequestNotice } from './live/RollRequestNotice';
import { SessionNotices } from './live/SessionNotices';
import { useLiveSession } from './live/use-live-session';
import { UpdateNotice } from './UpdateNotice';
import { guideUrl, newIssueUrl } from '@/app/updates';
import { openExternal } from '@/lib/open-external';

const TRILHO = 'tabula:trilho';

interface Destino {
  href: string;
  /** Outras rotas que pertencem à mesma seção (ex.: uma ficha pertence a "Fichas"). */
  also?: string;
  label: string;
  icon: LucideIcon;
}

const DESTINOS: readonly Destino[] = [
  { href: '/', label: 'Início', icon: HouseIcon },
  { href: '/fichas', also: '/fichas/*', label: 'Fichas', icon: ScrollTextIcon },
  { href: '/campanhas', also: '/campanhas/*', label: 'Campanhas', icon: UsersIcon },
  { href: '/sistemas', also: '/sistemas/*', label: 'Sistemas', icon: LayersIcon },
];

/** No trilho do PC. No celular, fica no topo, junto das Configurações. */
const DESTINO_AMIGOS: Destino = { href: '/amigos', label: 'Amigos', icon: UserRoundPlusIcon };

const DESTINO_CONFIG: Destino = {
  href: '/configuracoes',
  label: 'Configurações',
  icon: SettingsIcon,
};

function useAtivo(href: string, also?: string) {
  const [exact] = useRoute(href);
  const [nested] = useRoute(also ?? href);
  return exact || nested;
}

/** Item do trilho lateral (PC). Recolhido, só o ícone, com o nome no `title`. */
function ItemTrilho({
  destino: { href, also, label, icon: Icon },
  aberto,
  novos = 0,
}: {
  destino: Destino;
  aberto: boolean;
  /** Quantos itens esperam resposta. */
  novos?: number;
}) {
  const active = useAtivo(href, also);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      aria-label={aberto ? undefined : label}
      title={aberto ? undefined : label}
      className={cn(
        'relative flex h-10 items-center gap-3 rounded-sm px-2.5 text-[0.9375rem] transition-colors',
        active
          ? 'bg-secondary text-foreground font-semibold'
          : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60',
        !aberto && 'justify-center px-0',
      )}
    >
      <Icon className="size-[1.125rem] shrink-0" strokeWidth={1.8} />
      {aberto && label}
      {novos > 0 && (
        <span
          className={cn(
            'bg-primary text-primary-foreground grid h-5 min-w-5 place-items-center rounded-xs px-1 text-xs font-semibold',
            aberto ? 'ml-auto' : 'absolute top-0.5 right-0.5 h-4 min-w-4 text-[0.625rem]',
          )}
        >
          {novos}
        </span>
      )}
    </Link>
  );
}

/** A sessão ao vivo no trilho: onde está e o caminho de volta para a mesa. */
function SessaoNoTrilho({ aberto }: { aberto: boolean }) {
  const live = useLiveSession();
  const { campaignRepository } = useServices();
  const campaignId = live.kind === 'nenhuma' ? undefined : live.campaignId;
  const campaign = useLiveQuery(
    async () => (campaignId ? campaignRepository.get(campaignId) : undefined),
    [campaignRepository, campaignId],
  );
  if (live.kind === 'nenhuma') return null;
  const connected = live.kind === 'mestre' || live.status.state === 'conectado';
  const online = live.kind === 'mestre' ? live.players.filter((p) => p.online).length : undefined;
  const href = `/campanhas/${live.campaignId}`;
  const ponto = (
    <span
      aria-hidden
      className={cn(
        'size-2 shrink-0 rounded-full',
        connected ? 'bg-(--sucesso,#2f7a4e)' : 'animate-pulse bg-amber-500',
      )}
    />
  );
  const estado = connected ? 'Ao vivo' : 'Conectando…';
  if (!aberto) {
    return (
      <Link
        href={href}
        aria-label={`${estado}: abrir a mesa`}
        title={`${estado}: abrir a mesa`}
        className="hover:bg-secondary/60 mt-5 grid h-10 place-items-center rounded-sm border"
      >
        {ponto}
      </Link>
    );
  }
  return (
    <div className="mt-5 rounded-sm border px-3 py-3.5 text-[0.8125rem]">
      <p className="flex items-center gap-2 font-semibold">
        {ponto}
        {estado}
      </p>
      <p className="text-muted-foreground mt-1.5 leading-snug">
        {campaign?.name ?? 'Campanha'}
        {online !== undefined && ` · ${online} na mesa`}
      </p>
      <Link
        href={href}
        className="mt-2.5 inline-block font-semibold underline underline-offset-[3px]"
      >
        Abrir a mesa
      </Link>
    </div>
  );
}

/** Os destinos do app num menu só, enquanto o trilho mostra as seções da página aberta. */
function IrPara({ novos }: { novos: number }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Ir para outra parte do app"
          title="Ir para outra parte do app"
          className="text-muted-foreground hover:text-foreground hover:bg-secondary/60 relative grid h-10 place-items-center rounded-sm"
        >
          <LayoutGridIcon className="size-[1.125rem]" strokeWidth={1.8} />
          {novos > 0 && (
            <span
              aria-hidden
              className="bg-foreground absolute top-1.5 right-4 size-2 rounded-full"
            />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" className="w-44">
        {[...DESTINOS, DESTINO_AMIGOS].map(({ href, label, icon: Icon }) => (
          <DropdownMenuItem key={href} className="gap-2.5 px-2 py-2" asChild>
            <Link href={href}>
              <Icon /> {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Trilho lateral (PC e tablet): a marca, os destinos, a sessão ao vivo e as Configurações. Abre
 * em cerca de 13 rem ou recolhe em 64 px; na ficha e na campanha fica sempre recolhido, para a
 * folha ter a largura toda. Uma página com seções próprias (`secoes`) ocupa o lugar dos destinos.
 */
function Trilho({
  secoes,
  slot,
}: {
  secoes: boolean;
  slot: (element: HTMLElement | null) => void;
}) {
  const [escolha, setEscolha] = useState(() => localStorage.getItem(TRILHO) !== 'recolhido');
  const pedidos = useFriendRequests();
  const [naFicha] = useRoute('/fichas/*');
  const [naCampanha] = useRoute('/campanhas/*');
  const fixo = naFicha || naCampanha;
  const aberto = escolha && !fixo;
  const alternar = () => {
    const proximo = !escolha;
    setEscolha(proximo);
    localStorage.setItem(TRILHO, proximo ? 'aberto' : 'recolhido');
  };
  return (
    <nav
      aria-label="Principal"
      className={cn(
        'trilho sticky top-0 flex h-dvh shrink-0 flex-col gap-1 px-3 py-5 print:hidden',
        aberto ? 'w-52' : secoes ? 'w-[5.5rem] overflow-y-auto px-2' : 'w-16 px-2',
      )}
    >
      <Link
        href="/"
        aria-label="Tabularium RPG"
        className={cn(
          'flex items-center gap-2.5 px-2.5 pt-1 pb-5',
          !aberto && 'justify-center px-0',
        )}
      >
        <Marca className="text-foreground size-7 shrink-0" />
        {aberto && (
          <span className="font-heading marca text-xl leading-none font-semibold uppercase">
            Tabularium
          </span>
        )}
      </Link>
      <div ref={slot} className={cn(!secoes && 'hidden')} />
      {!secoes && (
        <>
          {DESTINOS.map((destino) => (
            <ItemTrilho key={destino.href} destino={destino} aberto={aberto} />
          ))}
          <ItemTrilho destino={DESTINO_AMIGOS} aberto={aberto} novos={pedidos} />
          <SessaoNoTrilho aberto={aberto} />
        </>
      )}
      <span className="mt-auto" />
      {secoes && <IrPara novos={pedidos} />}
      <ItemTrilho destino={DESTINO_CONFIG} aberto={aberto} />
      {!fixo && (
        <button
          type="button"
          onClick={alternar}
          aria-label={aberto ? 'Recolher o menu' : 'Abrir o menu'}
          title={aberto ? 'Recolher o menu' : 'Abrir o menu'}
          className={cn(
            'text-muted-foreground hover:text-foreground hover:bg-secondary/60 flex h-10 items-center gap-3 rounded-sm px-2.5 text-sm',
            !aberto && 'justify-center px-0',
          )}
        >
          {aberto ? (
            <PanelLeftCloseIcon className="size-[1.125rem]" strokeWidth={1.8} />
          ) : (
            <PanelLeftOpenIcon className="size-[1.125rem]" strokeWidth={1.8} />
          )}
          {aberto && 'Recolher'}
        </button>
      )}
    </nav>
  );
}

/** Ícone no topo do celular: Amigos e Configurações. `novo`: um ponto sobre ele. */
function ItemTopo({
  destino: { href, label, icon: Icon },
  novo = false,
}: {
  destino: Destino;
  novo?: boolean;
}) {
  const [active] = useRoute(href);
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'hover:bg-accent relative grid size-10 shrink-0 place-items-center rounded-md transition-colors',
        active && 'bg-accent',
      )}
    >
      <Icon className="size-[1.125rem]" strokeWidth={1.8} />
      {novo && (
        <span
          aria-hidden
          className="bg-foreground absolute top-1.5 right-1.5 size-2 rounded-full"
        />
      )}
    </Link>
  );
}

function ItemBarra({ destino: { href, also, label, icon: Icon } }: { destino: Destino }) {
  const active = useAtivo(href, also);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium',
        active ? 'text-foreground' : 'text-muted-foreground',
        // O destino atual ganha um traço no alto, como a aba ativa.
        active && 'before:bg-foreground before:absolute before:inset-x-5 before:top-0 before:h-0.5',
      )}
    >
      <Icon className="size-5" strokeWidth={1.8} />
      {label}
    </Link>
  );
}

/**
 * Barra inferior do celular, com os quatro destinos. Na ficha ela sai: lá fica a barra de ações
 * da própria ficha. Uma página com seções próprias ocupa o lugar dos destinos. A altura vai para `--barra-polegar`, para o chat e a música subirem.
 */
function BarraInferior({
  secoes,
  slot,
}: {
  secoes: boolean;
  slot: (element: HTMLElement | null) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--barra-polegar', `${element.offsetHeight}px`);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => {
      observer.disconnect();
      root.style.removeProperty('--barra-polegar');
    };
  }, []);
  return (
    <nav
      ref={ref}
      aria-label="Principal"
      className="bg-background/95 fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] backdrop-blur print:hidden"
    >
      <div ref={slot} className={cn('min-w-0 flex-1', secoes ? 'flex' : 'hidden')} />
      {!secoes && DESTINOS.map((destino) => <ItemBarra key={destino.href} destino={destino} />)}
    </nav>
  );
}

function Rodape({ inSession }: { inSession: boolean }) {
  return (
    <footer
      className={cn(
        'text-muted-foreground mx-auto flex w-full max-w-7xl flex-wrap gap-x-4 gap-y-1 px-4 pb-6 text-xs print:hidden',
        inSession && 'pb-20',
      )}
    >
      <span>Tabularium RPG {__APP_VERSION__}</span>
      <a
        href={guideUrl}
        className="hover:text-foreground underline-offset-2 hover:underline"
        onClick={(event) => {
          event.preventDefault();
          void openExternal(guideUrl);
        }}
      >
        Guia de uso
      </a>
      <a
        href={newIssueUrl}
        className="hover:text-foreground underline-offset-2 hover:underline"
        onClick={(event) => {
          event.preventDefault();
          void openExternal(newIssueUrl);
        }}
      >
        Reportar um problema
      </a>
    </footer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  // Na sessão, o botão do chat fica fixo no canto: o rodapé ganha espaço para não ficar embaixo dele.
  const inSession = useLiveSession().kind !== 'nenhuma';
  const pedidos = useFriendRequests();
  // A partir do tablet, o trilho lateral; no celular, o topo enxuto e a barra inferior.
  const largo = useMediaQuery('(min-width: 768px)');
  const [naFicha] = useRoute('/fichas/*');
  const [naFichaDeJogador] = useRoute('/campanhas/:id/jogadores/:sheetId');
  const comBarra = !largo && !naFicha && !naFichaDeJogador;
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [claims, setClaims] = useState(0);
  const claim = useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => count - 1);
  }, []);
  const secoes = claims > 0;
  const layout = largo ? 'trilho' : 'barra';
  const sectionSlot = useMemo<SectionSlot>(
    () => ({ element, layout, claim }),
    [element, layout, claim],
  );
  return (
    <div className="bg-background text-foreground flex min-h-dvh print:block print:bg-white">
      {largo && <Trilho secoes={secoes} slot={setElement} />}
      <div className="flex min-w-0 flex-1 flex-col">
        {!largo && (
          <header className="cabecalho sticky top-0 z-10 backdrop-blur print:hidden">
            <div className="flex h-14 items-center gap-2 px-4">
              <Link href="/" aria-label="Tabularium RPG" className="flex items-center gap-2.5">
                <Marca className="text-foreground size-7" />
                <span className="font-heading marca text-xl leading-none font-semibold uppercase">
                  Tabularium
                </span>
              </Link>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <LiveSessionIndicator />
                <ItemTopo destino={DESTINO_AMIGOS} novo={pedidos > 0} />
                <ItemTopo destino={DESTINO_CONFIG} />
              </div>
            </div>
          </header>
        )}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 print:max-w-none print:p-0 md:px-6">
          <SectionSlotContext value={sectionSlot}>{children}</SectionSlotContext>
        </main>
        {/* Na ficha, o rodapé sai: a folha ocupa a tela toda, sem rolar no PC. */}
        {!naFicha && !naFichaDeJogador && <Rodape inSession={inSession || comBarra} />}
      </div>
      {comBarra && <BarraInferior secoes={secoes} slot={setElement} />}
      {/* Avisos e o chat não saem na impressão. */}
      <div className="print:hidden">
        <UpdateNotice />
        <GmChangeNotice />
        <FriendNotices />
        <ChatDock />
        <CutsceneOverlay />
        <MusicPlayer />
        <RollNotice />
        <DiceWindow />
        <SessionNotices />
        <RollRequestNotice />
      </div>
    </div>
  );
}
