import { joinCampaign, type CampaignInvite } from '@tabula/domain';
import { parseShortCode } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import { LoaderCircleIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Redirect } from 'wouter';
import { decodeInvite } from '@/app/invite-link';
import { useServices } from '@/app/services-context';
import { INVITE_SEARCH_FAILURE } from '@/components/campaign/invite-failure';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDeviceId, useDisplayName } from '@/components/use-device';
import { EnterTable } from './EnterTable';
import { PhonePage } from './PhonePage';

/** Do código à mesa numa tela só: a campanha, o nome da pessoa e o personagem. */
export function PhoneInvite({ code }: { code: string | undefined }) {
  const { session } = useServices();
  // Pelo link, ou pelo convite de um amigo, o código já vem.
  const linked = useMemo(() => (code ? decodeInvite(code) : undefined), [code]);
  const [text, setText] = useState('');
  const [found, setFound] = useState<CampaignInvite | null>(null);
  const [error, setError] = useState<string | null>(
    linked && !linked.ok ? linked.error.message : null,
  );
  const [searching, setSearching] = useState(false);
  const search = useRef<AbortController | null>(null);
  useEffect(() => () => search.current?.abort(), []);
  const invite = linked?.ok ? linked.value : found;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const decoded = decodeInvite(text);
    if (decoded.ok) return setFound(decoded.value);
    const short = parseShortCode(text);
    if (!short) return setError(decoded.error.message);
    const controller = new AbortController();
    search.current = controller;
    setSearching(true);
    const result = await session.fetchInvite(short, controller.signal);
    if (controller.signal.aborted) return;
    setSearching(false);
    if (result.ok) setFound(result.invite);
    else if (result.reason !== 'cancelado') setError(INVITE_SEARCH_FAILURE[result.reason]);
  };

  return (
    <PhonePage title="Entrar com convite">
      <div className="space-y-6">
        {!linked?.ok && (
          <form onSubmit={submit} className="space-y-3">
            <Label htmlFor="convite-codigo" className="text-base font-semibold">
              Código do Mestre
            </Label>
            <Input
              id="convite-codigo"
              value={text}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="K7QM-2XPA-9DFR-WB3N-5T6H"
              aria-invalid={error !== null}
              aria-describedby={error ? 'convite-erro' : undefined}
              className="h-12 font-mono text-base"
              onChange={(event) => {
                search.current?.abort();
                setSearching(false);
                setText(event.target.value);
                setFound(null);
                setError(null);
              }}
            />
            {error && (
              <p id="convite-erro" role="alert" className="text-destructive">
                {error}
              </p>
            )}
            {!invite && (
              <Button
                type="submit"
                className="h-12 w-full text-base"
                disabled={!text.trim() || searching}
              >
                {searching ? (
                  <>
                    <LoaderCircleIcon className="animate-spin" /> Procurando o Mestre…
                  </>
                ) : (
                  'Continuar'
                )}
              </Button>
            )}
          </form>
        )}
        {invite && <Invited key={invite.campaignId} invite={invite} />}
      </div>
    </PhonePage>
  );
}

function Invited({ invite }: { invite: CampaignInvite }) {
  const { campaignRepository } = useServices();
  const deviceId = useDeviceId();
  const savedName = useDisplayName();
  const existing = useLiveQuery(
    async () => (await campaignRepository.get(invite.campaignId)) ?? null,
    [campaignRepository, invite.campaignId],
  );
  // A campanha que se guarda ao entrar também pararia aqui: quem leva à ficha é `EnterTable`.
  const [wasHere, setWasHere] = useState<boolean>();
  if (existing !== undefined && wasHere === undefined) setWasHere(existing !== null);
  const [openedAt] = useState(Date.now);
  const [typedName, setName] = useState<string | null>(null);
  const name = typedName ?? savedName ?? '';
  const draft = useMemo(
    () =>
      deviceId
        ? joinCampaign(invite, { userId: deviceId, displayName: savedName ?? 'Jogador' }, openedAt)
        : undefined,
    [invite, deviceId, savedName, openedAt],
  );
  if (!draft || wasHere === undefined) return null;
  if (wasHere) return <Redirect to={`/campanhas/${invite.campaignId}`} replace />;
  return (
    <>
      <div>
        <h1 className="text-3xl leading-tight uppercase wrap-anywhere">{invite.name}</h1>
        <p className="text-muted-foreground">
          Mestre: {invite.gmName}. Sistema: {invite.templateName}
        </p>
      </div>
      {draft.ok ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="convite-nome" className="text-base font-semibold">
              Seu nome na mesa
            </Label>
            <Input
              id="convite-nome"
              value={name}
              maxLength={100}
              autoComplete="off"
              className="h-12 text-base"
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <EnterTable campaign={draft.value} invite={invite} name={name} />
        </>
      ) : (
        <p role="alert">{draft.error.message}</p>
      )}
    </>
  );
}
