import { describeRoll, type RollEntry, type RollSeal } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckIcon, DicesIcon, EyeOffIcon, LockIcon } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useServices } from '@/app/services-context';
import { useDiceSettings } from './use-dice-table';
import { DiceButton } from './DiceWindow';
import { SealMark, SealedTag, verdict } from './SealPanels';
import { useLiveSession } from './use-live-session';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Quantas rolagens o painel mostra (o registro guarda mais). */
const SHOWN = 30;
/** No celular, até pedir as outras. */
const SHOWN_BRIEF = 6;

const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

/**
 * Registro de rolagens da campanha, com uma rolagem livre. O Mestre pode rolar em segredo
 * (só ele vê). Rolar fora da sessão aberta não entra no registro.
 */
export function RollLog({
  campaignId,
  isGameMaster,
  brief = false,
}: {
  campaignId: string;
  isGameMaster: boolean;
  /** Só as últimas, sem a rolagem livre (no celular, quem rola é a ficha). */
  brief?: boolean;
}) {
  const { session } = useServices();
  const live = useLiveSession();
  const base = useId();
  const { enabled: tray } = useDiceSettings();
  const rolls = useLiveQuery(() => session.rolls(campaignId), [session, campaignId]);
  const [expression, setExpression] = useState('1d20');
  const [secret, setSecret] = useState(false);
  const [all, setAll] = useState(!brief);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = await session.roll({
      label: '',
      expression,
      secret: isGameMaster && secret,
      campaignId,
    });
    if (!result.ok) {
      toast.error('Não foi possível rolar', { description: result.error.message });
      return;
    }
    // Com os dados 3D, o resultado aparece na mesa de dados: sem aviso repetido.
    if (tray) return;
    toast(`${expression}: ${result.value.result.total}`, {
      description: describeRoll(result.value.result),
    });
  };

  const recent = [...(rolls ?? [])].reverse().slice(0, all ? SHOWN : SHOWN_BRIEF);
  // Dados lacrados desta sessão: os lacres da mesa (sem resultado) e, para o jogador, os dele.
  const here =
    (live.kind === 'mestre' || live.kind === 'jogador') && live.campaignId === campaignId;
  const mode = here && live.seals.mode;
  const sealedRows: RollSeal[] = !here
    ? []
    : live.kind === 'mestre'
      ? live.seals.open
      : live.seals.table;
  const mine: RollEntry[] = here && live.kind === 'jogador' ? live.seals.mine : [];
  const request = here && live.kind === 'mestre' ? live.seals.request : null;
  const pending = [
    ...sealedRows.map((seal) => ({ at: seal.at, seal, entry: undefined })),
    ...mine.map((entry) => ({ at: entry.at, seal: undefined, entry })),
  ].sort((a, b) => b.at - a.at);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DicesIcon className="size-5" /> Rolagens
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!brief && (
          <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${base}-dados`}>Rolagem livre</Label>
              <Input
                id={`${base}-dados`}
                value={expression}
                maxLength={100}
                className="w-40 font-mono"
                onChange={(event) => setExpression(event.target.value)}
              />
            </div>
            <Button type="submit">
              <DicesIcon /> Rolar
            </Button>
            <DiceButton>Mesa de dados</DiceButton>
            {isGameMaster && (
              <div className="flex h-9 items-center gap-2">
                <Checkbox
                  id={`${base}-secreta`}
                  checked={secret}
                  onCheckedChange={(checked) => setSecret(checked === true)}
                />
                <Label htmlFor={`${base}-secreta`} className="font-normal">
                  Secreta
                </Label>
              </div>
            )}
          </form>
        )}

        {mode && (
          <p className="bg-secondary flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-(--sistema-texto,var(--foreground))">
            <LockIcon aria-hidden className="size-3.5 shrink-0" />
            {isGameMaster
              ? 'Dados lacrados ligados: as rolagens dos jogadores chegam lacradas.'
              : 'Dados lacrados: suas rolagens ficam lacradas até o Mestre revelar.'}
          </p>
        )}

        {pending.length > 0 && (
          <ol className="space-y-2" aria-label="Rolagens lacradas">
            {pending.map(({ seal, entry }) =>
              entry ? (
                <li key={entry.id} className="flex items-start gap-3 rounded-md border px-3 py-2">
                  <SealMark className="h-[30px] w-8 text-xs">{entry.result.total}</SealMark>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.1em] text-(--sistema-texto,var(--foreground)) uppercase">
                      <LockIcon aria-hidden className="size-2.5" /> Lacrada · só você vê
                    </p>
                    <p className="truncate font-medium">{entry.label || 'Rolagem livre'}</p>
                    <p className="text-muted-foreground truncate font-mono text-xs">
                      {describeRoll(entry.result)}
                    </p>
                    <p className="text-muted-foreground text-xs">Esperando o Mestre revelar.</p>
                  </div>
                  <time
                    className="text-muted-foreground shrink-0 text-xs"
                    dateTime={new Date(entry.at).toISOString()}
                  >
                    {time.format(entry.at)}
                  </time>
                </li>
              ) : seal ? (
                <li key={seal.id} className="flex items-start gap-3 rounded-md border px-3 py-2">
                  <SealMark className="h-[30px] w-8" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex min-w-0 items-center gap-2">
                      <span className="truncate">
                        <span className="font-medium">{seal.authorName}</span>
                        {seal.label && (
                          <span className="text-muted-foreground"> · {seal.label}</span>
                        )}
                      </span>
                      <SealedTag />
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {seal.requestId ? 'rolagem pedida · ' : ''}só {seal.authorName} sabe o
                      resultado
                    </p>
                  </div>
                  <time
                    className="text-muted-foreground shrink-0 text-xs"
                    dateTime={new Date(seal.at).toISOString()}
                  >
                    {time.format(seal.at)}
                  </time>
                </li>
              ) : null,
            )}
          </ol>
        )}

        {recent.length === 0 && pending.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhuma rolagem ainda.</p>
        ) : recent.length === 0 ? null : (
          <ol className="space-y-2" aria-label="Registro de rolagens">
            {recent.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3 rounded-md border px-3 py-2">
                <span className="w-10 shrink-0 text-center text-xl font-bold tabular-nums">
                  {entry.result.total}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate">
                    <span className="font-medium">{entry.authorName}</span>
                    {entry.label && <span className="text-muted-foreground"> · {entry.label}</span>}
                    {entry.secret && (
                      <Badge variant="outline" className="ml-2">
                        <EyeOffIcon /> Secreta
                      </Badge>
                    )}
                    <Verdict entry={entry} request={request} />
                  </p>
                  <p className="text-muted-foreground truncate font-mono text-xs">
                    {describeRoll(entry.result)}
                  </p>
                  {entry.sealed === 'revelada' && (
                    <p className="text-muted-foreground flex items-center gap-1 text-xs">
                      <CheckIcon aria-hidden className="size-3" strokeWidth={3} /> revelada ·
                      conferida com o lacre
                    </p>
                  )}
                </div>
                <time
                  className="text-muted-foreground shrink-0 text-xs"
                  dateTime={new Date(entry.at).toISOString()}
                >
                  {time.format(entry.at)}
                </time>
              </li>
            ))}
          </ol>
        )}
        {!all && (rolls?.length ?? 0) > SHOWN_BRIEF && (
          <Button variant="outline" className="w-full" onClick={() => setAll(true)}>
            Ver mais rolagens
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/** Para o Mestre: a resposta ao pedido aberto passou ou falhou contra a DT (só ele vê a DT). */
function Verdict({
  entry,
  request,
}: {
  entry: RollEntry;
  request: {
    request: { id: string };
    dc?: number | undefined;
    lowerIsBetter?: boolean | undefined;
  } | null;
}) {
  if (!request || entry.requestId !== request.request.id) return null;
  const passed = verdict(entry.result.total, request.dc, request.lowerIsBetter === true);
  if (passed === null) return null;
  return (
    <span
      className={cn(
        'ml-2 border px-1.5 font-mono text-[10px] tracking-[0.1em] uppercase',
        passed
          ? 'border-(--sucesso,#2f7a4e) text-(--sucesso,#2f7a4e)'
          : 'border-destructive text-destructive',
      )}
    >
      {passed ? 'Passou' : 'Falhou'}
    </span>
  );
}
