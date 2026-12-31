import { describeRoll, type ChatMessage, type RollEntry } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { DicesIcon, EyeOffIcon, MessageCircleIcon, SendIcon, XIcon } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { LiveSession } from '@/app/live-session';
import { useServices } from '@/app/services-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useHeightVar } from '@/components/use-height-var';
import { useLiveSession } from './use-live-session';

/** Quantos itens (mensagens e rolagens) o chat mostra (o registro guarda mais). */
const SHOWN = 100;

const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

type Item = { kind: 'chat'; message: ChatMessage } | { kind: 'rolagem'; roll: RollEntry };

const atOf = (item: Item) => (item.kind === 'chat' ? item.message.at : item.roll.at);

/** O painel mostra a conversa (com as rolagens no meio) ou só o histórico de rolagens. */
type View = 'conversa' | 'rolagens';

const OPEN_ROLLS = 'tabula:abrir-rolagens';
const CHAT_OPEN = 'tabula:chat-aberto';

/** Avisa quando o painel do chat abre ou fecha (a mesa de dados sai da frente dele). */
export function onChatOpen(listener: (open: boolean) => void): () => void {
  const handle = (event: Event) => listener((event as CustomEvent<boolean>).detail);
  window.addEventListener(CHAT_OPEN, handle);
  return () => window.removeEventListener(CHAT_OPEN, handle);
}

/** Abre o chat no histórico de rolagens (ex.: ao tocar num resultado da mesa de dados). */
export function openRollHistory(): void {
  window.dispatchEvent(new Event(OPEN_ROLLS));
}

/** Quem mostra as rolagens atende ao pedido de `openRollHistory`. */
export function useRollHistoryRequest(show: () => void): void {
  const latest = useRef(show);
  useEffect(() => {
    latest.current = show;
  });
  useEffect(() => {
    const handle = () => latest.current();
    window.addEventListener(OPEN_ROLLS, handle);
    return () => window.removeEventListener(OPEN_ROLLS, handle);
  }, []);
}

/** Com o chat fora da tela, conta as novidades (e avisa dos sussurros). */
export function useUnreadChat(reading: boolean): number {
  const { session } = useServices();
  const [unread, setUnread] = useState(0);
  if (reading && unread > 0) setUnread(0);
  useEffect(() => {
    if (reading) return;
    return session.onChat((message) => {
      setUnread((count) => count + 1);
      if (message.to !== undefined) {
        toast(`Sussurro de ${message.authorName}`, { description: message.text });
      }
    });
  }, [session, reading]);
  return unread;
}

/** Pessoa a quem dá para sussurrar. */
interface Recipient {
  id: string;
  name: string;
}

/**
 * Chat da sessão, em qualquer tela do app: um botão no canto abre o painel. As rolagens da
 * mesa aparecem no meio da conversa. Fora da sessão, não aparece.
 */
export function ChatDock() {
  const live = useLiveSession();
  if (live.kind === 'nenhuma') return null;
  return <Dock live={live} key={live.campaignId} />;
}

function Dock({ live }: { live: Exclude<LiveSession, { kind: 'nenhuma' }> }) {
  const [open, setOpen] = useState(false);
  const unread = useUnreadChat(open);
  const [view, setView] = useState<View>('conversa');

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(CHAT_OPEN, { detail: open }));
  }, [open]);
  useEffect(
    () => () => void window.dispatchEvent(new CustomEvent(CHAT_OPEN, { detail: false })),
    [],
  );

  useRollHistoryRequest(() => {
    setView('rolagens');
    setOpen(true);
  });

  if (!open) {
    return (
      <Button
        className="fixed right-4 bottom-[calc(1rem+var(--barra-polegar,0px)+var(--rodape-ficha,0px))] z-40 shadow-lg"
        aria-label={unread > 0 ? `Abrir chat (${unread} novas)` : 'Abrir chat'}
        onClick={() => setOpen(true)}
      >
        <MessageCircleIcon /> Chat
        {unread > 0 && (
          <Badge variant="secondary" className="ml-1 tabular-nums">
            {unread}
          </Badge>
        )}
      </Button>
    );
  }
  return (
    <ChatPanel
      campaignId={live.campaignId}
      live={live}
      view={view}
      onView={setView}
      onClose={() => setOpen(false)}
    />
  );
}

/** O chat na página, no app do celular: só a conversa, na altura que houver. */
export function ChatPage({ campaignId }: { campaignId: string }) {
  const live = useLiveSession();
  const here = live.kind !== 'nenhuma' && live.campaignId === campaignId ? live : NO_SESSION;
  return <ChatPanel campaignId={campaignId} live={here} view="conversa" />;
}

const NO_SESSION: LiveSession = { kind: 'nenhuma' };

function ChatPanel({
  campaignId,
  live,
  view,
  onView,
  onClose,
}: {
  campaignId: string;
  live: LiveSession;
  view: View;
  onView?: (view: View) => void;
  /** Sem isto, o painel faz parte da página, em vez de ficar por cima dela. */
  onClose?: () => void;
}) {
  const { session, campaignRepository, sheetRepository } = useServices();
  const base = useId();
  const writing = useHeightVar('--escrita');
  const isGameMaster = live.kind === 'mestre';
  const messages = useLiveQuery(() => session.chat(campaignId), [session, campaignId]);
  const rolls = useLiveQuery(() => session.rolls(campaignId), [session, campaignId]);
  const campaign = useLiveQuery(
    () => campaignRepository.get(campaignId),
    [campaignRepository, campaignId],
  );
  const sheetId = live.kind === 'jogador' ? live.sheetId : null;
  const characterName = useLiveQuery(
    async () => (sheetId ? (await sheetRepository.get(sheetId))?.name : undefined),
    [sheetRepository, sheetId],
  );

  const [text, setText] = useState('');
  /** Jogador: falar como o personagem. Mestre: nome do NPC (vazio fala como Mestre). */
  const [asCharacter, setAsCharacter] = useState(false);
  const [npc, setNpc] = useState('');
  const [to, setTo] = useState('');

  const recipients: Recipient[] = useMemo(() => {
    if (live.kind === 'mestre') {
      return live.players
        .filter((player) => player.online)
        .map((player) => ({ id: player.userId, name: player.displayName }));
    }
    if (live.kind === 'nenhuma') return [];
    return [
      ...(campaign ? [{ id: campaign.gmId, name: campaign.gmName }] : []),
      ...live.peers.map((peer) => ({ id: peer.userId, name: peer.displayName })),
    ];
  }, [live, campaign]);
  const recipient = recipients.find((r) => r.id === to);

  const items = useMemo(() => {
    const all: Item[] = [
      ...(messages ?? []).map((message): Item => ({ kind: 'chat', message })),
      ...(rolls ?? []).map((roll): Item => ({ kind: 'rolagem', roll })),
    ];
    return all
      .filter((item) => view === 'conversa' || item.kind === 'rolagem')
      .sort((a, b) => atOf(a) - atOf(b))
      .slice(-SHOWN);
  }, [messages, rolls, view]);

  // Sempre mostra o mais recente.
  const feed = useRef<HTMLOListElement>(null);
  useEffect(() => {
    feed.current?.lastElementChild?.scrollIntoView?.({ block: 'end' });
  }, [items.length, view]);

  useEffect(() => {
    if (!onClose) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const character = isGameMaster ? npc.trim() : asCharacter ? characterName : undefined;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === '') return;
    // Limpa já: quem digita a próxima mensagem durante o envio não a perde.
    const sent = text;
    setText('');
    const result = await session.say({
      text: sent,
      ...(character && { character }),
      ...(recipient && { to: recipient }),
    });
    if (!result.ok) {
      toast.error('Não foi possível enviar', { description: result.error.message });
      setText((current) => (current === '' ? sent : current));
    }
  };

  const connected =
    live.kind === 'mestre' || (live.kind === 'jogador' && live.status.state === 'conectado');

  return (
    <section
      aria-label="Chat da sessão"
      className={cn(
        'flex flex-col',
        onClose
          ? 'bg-background fixed right-4 bottom-[calc(1rem+var(--barra-polegar,0px))] z-40 h-[min(34rem,calc(100dvh-6rem))] w-[min(26rem,calc(100vw-2rem))] rounded-xl border shadow-xl'
          : 'mx-auto min-h-0 w-full max-w-3xl flex-1',
      )}
    >
      {onClose && (
        <header className="flex items-center gap-2 border-b px-3 py-2">
          <h2 className="sr-only">Chat da sessão</h2>
          <div role="tablist" aria-label="O que mostrar" className="bg-muted flex rounded-lg p-0.5">
            {(
              [
                ['conversa', 'Conversa', MessageCircleIcon],
                ['rolagens', 'Rolagens', DicesIcon],
              ] as const
            ).map(([id, name, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors pointer-coarse:py-2',
                  view === id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                onClick={() => onView?.(id)}
              >
                <Icon className="size-3.5" /> {name}
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto size-8"
            aria-label="Fechar chat"
            onClick={onClose}
          >
            <XIcon />
          </Button>
        </header>
      )}

      {items.length === 0 ? (
        <p className="text-muted-foreground flex-1 p-4 text-sm">
          {view === 'rolagens' ? (
            <>
              Nenhuma rolagem nesta campanha ainda. As da mesa aparecem aqui; role pela ficha ou com{' '}
              <code>/r 1d20+3</code>.
            </>
          ) : (
            <>
              Nada por aqui ainda. Escreva para a mesa, use <code>/me</code> para descrever uma ação
              ou <code>/r 1d20+3</code> para rolar.
            </>
          )}
        </p>
      ) : (
        <ol
          ref={feed}
          aria-label={view === 'rolagens' ? 'Histórico de rolagens' : 'Mensagens do chat'}
          className="flex-1 space-y-2 overflow-y-auto p-3"
        >
          {items.map((item) =>
            item.kind === 'chat' ? (
              <ChatLine
                key={`m-${item.message.id}`}
                message={item.message}
                mine={item.message.authorId === myId(live, campaign?.gmId)}
              />
            ) : (
              <RollLine key={`r-${item.roll.id}`} roll={item.roll} />
            ),
          )}
        </ol>
      )}

      <form
        ref={onClose ? undefined : writing}
        onSubmit={submit}
        className="space-y-2 border-t p-3"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isGameMaster ? (
            <div className="flex items-center gap-1.5">
              <Label htmlFor={`${base}-npc`} className="text-xs font-normal">
                Falar como
              </Label>
              <Input
                id={`${base}-npc`}
                value={npc}
                maxLength={100}
                placeholder="Mestre"
                className="h-7 w-32 text-xs"
                onChange={(event) => setNpc(event.target.value)}
              />
            </div>
          ) : (
            characterName && (
              <Button
                type="button"
                size="sm"
                variant={asCharacter ? 'secondary' : 'ghost'}
                aria-pressed={asCharacter}
                className="h-7 text-xs"
                onClick={() => setAsCharacter((value) => !value)}
              >
                Como {characterName}
              </Button>
            )
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <Label htmlFor={`${base}-para`} className="text-xs font-normal">
              Para
            </Label>
            <select
              id={`${base}-para`}
              value={recipient ? to : ''}
              onChange={(event) => setTo(event.target.value)}
              className="border-input dark:bg-input/30 h-7 rounded-md border bg-transparent px-2 text-xs pointer-coarse:h-9"
            >
              <option value="">A mesa</option>
              {recipients.map((r) => (
                <option key={r.id} value={r.id}>
                  Sussurro: {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <Label htmlFor={`${base}-texto`} className="sr-only">
            Mensagem
          </Label>
          <Input
            id={`${base}-texto`}
            value={text}
            maxLength={1000}
            autoFocus={onClose !== undefined}
            autoComplete="off"
            disabled={!connected}
            placeholder={
              connected
                ? recipient
                  ? `Sussurrar para ${recipient.name}…`
                  : 'Mensagem, /me ação ou /r 1d20'
                : live.kind === 'nenhuma'
                  ? 'Entre na sessão para escrever'
                  : 'Aguardando o Mestre…'
            }
            onChange={(event) => setText(event.target.value)}
          />
          <Button type="submit" size="icon" aria-label="Enviar" disabled={!connected}>
            <SendIcon />
          </Button>
        </div>
      </form>
    </section>
  );
}

/** ID de quem usa este aparelho na sessão (o jogador, ou o Mestre da campanha). */
function myId(live: LiveSession, gmId: string | undefined) {
  return live.kind === 'jogador' ? live.userId : live.kind === 'mestre' ? gmId : undefined;
}

function ChatLine({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const whisper = message.to !== undefined;
  const speaker = message.character ?? message.authorName;
  return (
    <li
      className={cn(
        'celular:w-fit celular:max-w-[86%] rounded-md px-3 py-1.5 text-sm',
        mine && 'celular:ml-auto',
        whisper ? 'bg-violet-500/10 ring-1 ring-violet-500/30' : 'bg-muted/50',
      )}
    >
      <p className="text-muted-foreground flex items-baseline gap-2 text-xs">
        {whisper && (
          <span className="font-medium text-violet-600 dark:text-violet-400">
            {mine ? `Sussurro para ${message.toName}` : 'Sussurro'}
          </span>
        )}
        <time className="ml-auto" dateTime={new Date(message.at).toISOString()}>
          {time.format(message.at)}
        </time>
      </p>
      {message.kind === 'acao' ? (
        <p className="italic">
          <span className="font-medium">{speaker}</span> {message.text}
          {message.character && <Author name={message.authorName} />}
        </p>
      ) : (
        <p className="break-words whitespace-pre-wrap">
          <span className="font-medium">{speaker}</span>
          {message.character && <Author name={message.authorName} />}:{' '}
          {message.kind === 'personagem' ? <q>{message.text}</q> : message.text}
        </p>
      )}
    </li>
  );
}

/** Quem está por trás do personagem (ou do NPC). */
const Author = ({ name }: { name: string }) => (
  <span className="text-muted-foreground text-xs not-italic"> ({name})</span>
);

function RollLine({ roll }: { roll: RollEntry }) {
  return (
    <li className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
      <DicesIcon className="text-muted-foreground size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate">
          <span className="font-medium">{roll.authorName}</span>
          {roll.label && <span className="text-muted-foreground"> · {roll.label}</span>}
          {roll.secret && (
            <Badge variant="outline" className="ml-2">
              <EyeOffIcon /> Secreta
            </Badge>
          )}
        </p>
        <p className="text-muted-foreground truncate font-mono text-xs">
          {describeRoll(roll.result)}
        </p>
      </div>
      <time className="text-muted-foreground text-xs" dateTime={new Date(roll.at).toISOString()}>
        {time.format(roll.at)}
      </time>
      <span className="text-lg font-bold tabular-nums">{roll.result.total}</span>
    </li>
  );
}
