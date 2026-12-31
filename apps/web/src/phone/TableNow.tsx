import {
  initiativeExpression,
  worldDateText,
  type Campaign,
  type CharacterSheet,
  type CompiledTemplate,
  type DerivedValues,
  type SheetValues,
} from '@tabula/domain';
import { useMemo } from 'react';
import { useLocation } from 'wouter';
import { SessionOffers } from '@/components/campaign/OfferedSheets';
import { PlayerInitiative } from '@/components/live/InitiativePanel';
import { turnKitOf } from '@/components/live/turn-kit';
import { RollLog } from '@/components/live/RollLog';
import {
  DIRECT_FAILURE,
  ImpersonationWarning,
  usePlayerSession,
} from '@/components/live/SessionPanels';
import { CampaignSchedule } from '@/components/schedule/CampaignSchedule';
import { Button } from '@/components/ui/button';
import { useWorldCalendar } from '@/components/world/use-world';
import { cn } from '@/lib/utils';

/** O que acontece na mesa agora: a sessão, a ordem de turno, as rolagens e a próxima data. */
export function TableNow({
  campaign,
  sheet,
  compiled,
  values,
  derived,
  oneShot,
}: {
  campaign: Campaign;
  sheet: CharacterSheet;
  compiled: CompiledTemplate;
  values: SheetValues;
  derived: DerivedValues;
  /** Personagens prontos: o Mestre não separa fichas. */
  oneShot: boolean;
}) {
  const [, navigate] = useLocation();
  const codex = useMemo(() => compiled.template.codex?.filter((page) => !page.gmOnly), [compiled]);
  return (
    <>
      <div className="space-y-2">
        <TableStatus campaign={campaign} />
        <WorldToday campaignId={campaign.id} />
      </div>
      {!oneShot && (
        <SessionOffers
          campaign={campaign}
          onTaken={(taken) => navigate(`/fichas/${taken}`, { replace: true })}
        />
      )}
      <PlayerInitiative
        key={sheet.id}
        campaignId={campaign.id}
        initiativeRoll={initiativeExpression(compiled, values, derived)}
        codex={codex}
        values={values}
        kit={turnKitOf(compiled.template.id)}
      />
      <RollLog campaignId={campaign.id} isGameMaster={false} brief />
      <CampaignSchedule campaign={campaign} gm={false} />
    </>
  );
}

function TableStatus({ campaign }: { campaign: Campaign }) {
  const { mine, busy, failed, canRetry, join, retry } = usePlayerSession(campaign);
  const status = mine?.status;
  const refused = status?.state === 'recusado';
  const text = !status
    ? 'Sessão fechada'
    : refused
      ? status.reason.message
      : status.state === 'conectado'
        ? `Ao vivo com ${campaign.gmName}`
        : status.state === 'sincronizando'
          ? 'Entrando na sessão'
          : `Procurando ${campaign.gmName}`;
  return (
    <div>
      <div className="flex min-h-11 items-center gap-3">
        <p
          role="status"
          className={cn(
            'mr-auto flex min-w-0 items-center gap-2.5',
            !status && 'text-muted-foreground',
            status?.state === 'conectado' && 'text-(--sucesso)',
          )}
        >
          {status && (
            <span
              aria-hidden
              className={cn(
                'size-2 shrink-0 rounded-full',
                status.state === 'conectado' ? 'bg-current' : 'bg-amber-500',
              )}
            />
          )}
          {text}
        </p>
        {!mine ? (
          <Button size="lg" className="h-11 px-4" disabled={busy} onClick={join}>
            Entrar na sessão
          </Button>
        ) : (
          (canRetry || refused) && (
            <Button
              variant="outline"
              size="lg"
              className="h-11 px-4"
              disabled={busy}
              onClick={retry}
            >
              Tentar agora
            </Button>
          )
        )}
      </div>
      {failed && (
        <p className="text-muted-foreground text-sm">
          A conexão direta não abriu. {DIRECT_FAILURE}
        </p>
      )}
      <ImpersonationWarning campaign={campaign} />
    </div>
  );
}

/** A data do mundo, sem abrir o calendário: ele fica no computador. */
function WorldToday({ campaignId }: { campaignId: string }) {
  const calendar = useWorldCalendar(campaignId);
  if (!calendar) return null;
  return (
    <p aria-label="Data do mundo" className="text-muted-foreground">
      {worldDateText(calendar, calendar.today)}
    </p>
  );
}
