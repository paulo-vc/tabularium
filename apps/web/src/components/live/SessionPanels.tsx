import type { Campaign } from '@tabula/domain';
import type { ClientStatus } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DicesIcon,
  LoaderCircleIcon,
  PlayIcon,
  RadioIcon,
  RefreshCwIcon,
  SquareIcon,
  TriangleAlertIcon,
  UsersIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import { useMediaQuery } from '@/components/use-media-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { describeConnection, describeDuration, useNow } from './connection';
import { PlayerCard } from './PlayerCard';
import { RoundTable, seatOrder } from './RoundTable';
import { PlayerSealsRow, SealModeSwitch, seatMarks } from './SealPanels';
import { useLiveSession } from './use-live-session';

/** Mensagem para quando a conexão direta falha (o relay entra no lugar, ADR 0012). */
export const DIRECT_FAILURE =
  'O app tenta sozinho pelo servidor de apoio, em alguns segundos. Se não entrar, confiram se todos estão na mesma versão ou tentem outra rede.';

function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };
  return [busy, run] as const;
}

/**
 * Barra da sessão do Mestre: estado e o botão de abrir ou encerrar. Fica no topo da página
 * da campanha, sempre à vista.
 */
export function GameMasterSessionBar({
  campaign,
  onRequestRoll,
}: {
  campaign: Campaign;
  /** Abre o "Pedir rolagem" (com a sessão aberta). */
  onRequestRoll?: () => void;
}) {
  const { session, discord } = useServices();
  const live = useLiveSession();
  const [busy, run] = useBusy();
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;

  const start = () =>
    run(async () => {
      const result = await session.startAsGameMaster(campaign.id);
      if (!result.ok)
        toast.error('Não foi possível iniciar a sessão', { description: result.error.message });
      // Só aqui: voltar à mesa depois de uma queda não é começar.
      else {
        discord
          .started(campaign.id)
          .catch((error: unknown) => console.error('Falha ao avisar no Discord', error));
      }
    });

  const online = active ? live.players.filter((p) => p.online).length : 0;
  return (
    <section
      aria-label="Sessão"
      className="bg-card flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3"
    >
      {active ? (
        <span className="flex items-center gap-1.5 text-sm font-medium text-(--sucesso,#2f7a4e)">
          <RadioIcon className="size-4" /> Ao vivo · {online} online
        </span>
      ) : (
        <span className="text-muted-foreground text-sm">Sessão fechada</span>
      )}
      {active ? (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <SealModeSwitch campaignId={campaign.id} on={live.seals.mode} />
          {onRequestRoll && (
            <Button size="sm" variant="outline" onClick={onRequestRoll}>
              <DicesIcon /> Pedir rolagem
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => run(() => session.stop())}
          >
            <SquareIcon /> Encerrar sessão
          </Button>
        </div>
      ) : (
        <Button size="sm" className="ml-auto" disabled={busy} onClick={start}>
          <PlayIcon /> Iniciar sessão
        </Button>
      )}
      {active && live.connectionFailures > 0 && (
        <p role="alert" className="flex w-full gap-2 text-sm text-amber-600 dark:text-amber-400">
          <TriangleAlertIcon className="size-4 shrink-0" />
          <span>
            {live.connectionFailures === 1
              ? 'Uma conexão direta não abriu.'
              : `${live.connectionFailures} conexões diretas não abriram.`}{' '}
            {DIRECT_FAILURE}
          </span>
        </p>
      )}
    </section>
  );
}

/** Os jogadores da sessão, ao vivo (cards com a ficha de cada um). */
export function GameMasterPlayers({
  campaign,
  onRequestRoll,
}: {
  campaign: Campaign;
  /** Pede uma rolagem a um jogador (abre o "Pedir rolagem" com ele marcado). */
  onRequestRoll?: (userId: string) => void;
}) {
  const { catalog, session } = useServices();
  const live = useLiveSession();
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const template = useLiveQuery(
    () => catalog.get(campaign.templateRef.id),
    [catalog, campaign.templateRef.id],
  );
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );
  const players = active ? live.players : [];
  // A partir de 640 px, os jogadores ficam em volta da mesa; no celular, em cards.
  const roomy = useMediaQuery('(min-width: 40rem)');
  const [chosen, setChosen] = useState<string | null>(null);
  // Sem escolha, o card ao lado é o do primeiro conectado, na ordem da mesa.
  const seated = seatOrder(players);
  const selected =
    players.find((p) => p.sheetId === chosen) ?? seated.find((p) => p.online) ?? seated[0];

  if (!active) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-12 text-center text-sm">
        <UsersIcon className="size-8" />
        <p>A mesa aparece aqui quando a sessão começar.</p>
        <p>Enquanto isso, prepare a história, as imagens e as criaturas nas outras partes.</p>
      </div>
    );
  }
  const marks = seatMarks(live.seals, players, compiled?.template.lowerIsBetter === true);
  const cardExtras = (player: (typeof players)[number]) => ({
    onRemove: () =>
      void session.removePlayer(campaign.id, player.userId).then((result) => {
        if (!result.ok) {
          toast.error('Não foi possível tirar da mesa', { description: result.error.message });
        }
      }),
    actions: onRequestRoll && (
      <Button variant="outline" size="sm" onClick={() => onRequestRoll(player.userId)}>
        <DicesIcon /> Pedir rolagem
      </Button>
    ),
    footer: <PlayerSealsRow campaignId={campaign.id} player={player} />,
  });
  if (players.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center gap-2 py-6 text-center text-sm">
        <UsersIcon className="size-8" />
        Aguardando jogadores. Eles aparecem aqui ao entrar na sessão.
      </div>
    );
  }
  if (roomy && selected) {
    return (
      <div className="@container">
        <div className="grid items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_19rem]">
          <RoundTable
            players={players}
            compiled={compiled}
            tracker={live.initiative}
            selectedId={selected.sheetId}
            onSelect={setChosen}
            marks={marks}
          />
          <PlayerCard
            player={selected}
            compiled={compiled}
            campaignId={campaign.id}
            connection={live.connections[selected.sheetId]}
            {...cardExtras(selected)}
          />
        </div>
      </div>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {players.map((player) => (
        <li key={player.sheetId}>
          <PlayerCard
            player={player}
            compiled={compiled}
            campaignId={campaign.id}
            connection={live.connections[player.sheetId]}
            {...cardExtras(player)}
          />
        </li>
      ))}
    </ul>
  );
}

const PLAYER_STATUS: Record<ClientStatus['state'], string> = {
  'procurando-mestre': 'Procurando o Mestre… A sessão precisa estar aberta do lado do Mestre.',
  sincronizando: 'Mestre encontrado. Sincronizando sua ficha…',
  conectado: 'Conectado.',
  recusado: 'O Mestre recusou a entrada.',
};

/** Alguém se passou pelo Mestre enquanto ele não estava na mesa. */
export function ImpersonationWarning({ campaign }: { campaign: Campaign }) {
  const live = useLiveSession();
  if (live.kind !== 'jogador' || live.campaignId !== campaign.id) return null;
  if (live.impersonations === 0 || live.status.state === 'conectado') return null;
  return (
    <p
      role="alert"
      className="mt-2 flex items-start gap-2 text-sm text-amber-600 dark:text-amber-400"
    >
      <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
      <span>
        Alguém tentou se passar por {campaign.gmName} sem provar a identidade e foi ignorado.
        Confira o convite com o Mestre.
      </span>
    </p>
  );
}

/** A sessão desta campanha do lado do jogador: como está e o que dá para fazer. */
export function usePlayerSession(campaign: Campaign) {
  const { session } = useServices();
  const live = useLiveSession();
  const [busy, run] = useBusy();
  const mine = live.kind === 'jogador' && live.campaignId === campaign.id ? live : null;

  const join = () =>
    run(async () => {
      const result = await session.joinAsPlayer(campaign.id);
      if (!result.ok)
        toast.error('Não foi possível entrar na sessão', { description: result.error.message });
    });

  const searching = mine?.status.state === 'procurando-mestre';
  const failed = searching && mine.connectionFailures > 0;
  const searchingSince = mine?.searchingSince ?? null;
  const now = useNow(searchingSince !== null);
  return {
    mine,
    busy,
    failed,
    now,
    searchingSince,
    /** A busca demora: vale tentar de novo à mão. */
    canRetry: searching && (failed || (searchingSince !== null && now - searchingSince >= 8_000)),
    join,
    leave: () => run(() => session.stop()),
    retry: () => run(() => session.reconnect()),
  };
}

/** Entrada do jogador na sessão. */
export function PlayerSession({ campaign, hasSheet }: { campaign: Campaign; hasSheet: boolean }) {
  const { mine, busy, failed, now, searchingSince, canRetry, join, leave, retry } =
    usePlayerSession(campaign);
  const status = mine?.status;
  // Progresso: quanto tempo procurando; ao conectar, quanto levou e como ficou a conexão.
  const progress =
    !mine || !status
      ? null
      : searchingSince !== null && status.state !== 'recusado'
        ? `(${describeDuration(Math.max(0, now - searchingSince))})`
        : status.state === 'conectado' && mine.connection
          ? describeConnection(mine.connection)
          : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-3">
          <h2>Sessão</h2>
          {mine ? (
            <div className="ml-auto flex items-center gap-1.5">
              {canRetry && (
                <Button size="sm" variant="secondary" disabled={busy} onClick={retry}>
                  <RefreshCwIcon /> Reconectar
                </Button>
              )}
              <Button size="sm" variant="outline" disabled={busy} onClick={leave}>
                <SquareIcon /> Sair da sessão
              </Button>
            </div>
          ) : (
            <Button size="sm" className="ml-auto" disabled={busy || !hasSheet} onClick={join}>
              <PlayIcon /> Entrar na sessão
            </Button>
          )}
        </CardTitle>
        {!hasSheet && <CardDescription>Escolha sua ficha para entrar.</CardDescription>}
      </CardHeader>
      {status && (
        <CardContent>
          <p
            role="status"
            className={cn(
              'flex items-start gap-2 text-sm',
              status.state === 'conectado' && 'text-(--sucesso,#2f7a4e)',
              (status.state === 'recusado' || failed) && 'text-amber-600 dark:text-amber-400',
            )}
          >
            {status.state === 'procurando-mestre' || status.state === 'sincronizando' ? (
              <LoaderCircleIcon className="size-4 shrink-0 animate-spin" />
            ) : status.state === 'conectado' ? (
              <RadioIcon className="size-4 shrink-0" />
            ) : (
              <TriangleAlertIcon className="size-4 shrink-0" />
            )}
            <span>
              {status.state === 'recusado'
                ? `${PLAYER_STATUS.recusado} ${status.reason.message}`
                : PLAYER_STATUS[status.state]}
              {failed && ` A conexão direta não abriu. ${DIRECT_FAILURE}`}
              {progress && <span className="text-muted-foreground"> {progress}</span>}
            </span>
          </p>
          <ImpersonationWarning campaign={campaign} />
        </CardContent>
      )}
    </Card>
  );
}
