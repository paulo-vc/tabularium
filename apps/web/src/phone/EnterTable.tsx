import type {
  Campaign,
  CampaignInvite,
  CharacterSheet,
  Issue,
  Result,
  SystemTemplate,
} from '@tabula/domain';
import type { OffersState, OfferWatch } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import { LoaderCircleIcon, PlusIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { useServices } from '@/app/services-context';
import { RECEIPT_FAILURE } from '@/components/campaign/receipt-failure';
import { useLiveSession } from '@/components/live/use-live-session';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDeviceId } from '@/components/use-device';
import { systemTheme } from '@/components/use-system-accent';
import { applyCharacter } from '@/oneshot/apply-character';
import { CharacterPicker } from '@/oneshot/CharacterPicker';
import { oneShotPack } from '@/oneshot/pacote';
import { Choice } from './Choice';
import { HexPortrait } from './HexPortrait';

/**
 * "Quem você vai jogar" e a entrada na mesa, num passo só. No convite, a campanha ainda não está
 * no aparelho: ela só é guardada ao entrar.
 */
export function EnterTable({
  campaign,
  invite,
  name,
}: {
  campaign: Campaign;
  invite?: CampaignInvite;
  /** O nome da pessoa na mesa, no convite. */
  name?: string;
}) {
  const { catalog } = useServices();
  const templateId = campaign.templateRef.id;
  const template = useLiveQuery(
    async () => (await catalog.get(templateId)) ?? null,
    [catalog, templateId],
  );
  if (template === undefined) return null;
  if (template === null) return <ReceiveSystem campaign={campaign} />;
  return <ChooseCharacter {...{ campaign, invite, name, template }} />;
}

/** O sistema da mesa ainda não está no aparelho: ele vem do Mestre sem precisar pedir. */
function ReceiveSystem({ campaign }: { campaign: Campaign }) {
  const { session } = useServices();
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    session.receiveTemplate(campaign, controller.signal).then(
      (result) => {
        if (controller.signal.aborted || result.ok) return;
        if (!('reason' in result)) setFailure(result.issues[0]?.message ?? 'O sistema não abriu.');
        else if (result.reason !== 'cancelado') setFailure(RECEIPT_FAILURE[result.reason]);
      },
      (error: unknown) => {
        console.error('Falha ao receber o sistema', error);
        if (!controller.signal.aborted) setFailure('Não foi possível receber o sistema.');
      },
    );
    return () => controller.abort();
  }, [session, campaign, attempt]);
  if (failure === null) {
    return (
      <p role="status" className="text-muted-foreground flex items-center gap-2.5">
        <LoaderCircleIcon className="size-4 shrink-0 animate-spin" aria-hidden />
        Recebendo o sistema de {campaign.gmName}…
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p role="alert">{failure}</p>
      <Button
        variant="outline"
        className="h-12 w-full text-base"
        onClick={() => {
          setFailure(null);
          setAttempt(attempt + 1);
        }}
      >
        Tentar de novo
      </Button>
    </div>
  );
}

const NO_OFFERS: OffersState = { connected: false, failures: 0, offers: [] };

/** As fichas que o Mestre colocou na mesa, enquanto se escolhe. */
function useOffers(campaign: Campaign, active: boolean) {
  const { session } = useServices();
  const watch = useRef<OfferWatch | null>(null);
  const [state, setState] = useState(NO_OFFERS);
  useEffect(() => {
    if (!active) return;
    let left = false;
    session
      .watchOffers(campaign, (next) => !left && setState(next))
      .then((opened) => {
        if (left) opened?.stop();
        else watch.current = opened;
      })
      .catch((error: unknown) => console.error('Falha ao procurar as fichas da mesa', error));
    return () => {
      left = true;
      watch.current?.stop();
      watch.current = null;
    };
  }, [session, campaign, active]);
  return { offers: state.offers, watch };
}

function ChooseCharacter({
  campaign,
  invite,
  name,
  template,
}: {
  campaign: Campaign;
  invite: CampaignInvite | undefined;
  name: string | undefined;
  template: SystemTemplate;
}) {
  const { campaigns, sheets, friends, session, oneShots } = useServices();
  const deviceId = useDeviceId();
  const [, navigate] = useLocation();
  const group = useId();
  const live = useLiveSession();
  const playing = live.kind === 'jogador' && live.campaignId === campaign.id;
  const pack = oneShotPack(template.id, oneShots);
  const { offers, watch } = useOffers(campaign, !pack && !playing);
  // As que já jogam em outra mesa, ou nesta, ficam de fora.
  const own = useLiveQuery(async () => {
    if (!deviceId) return undefined;
    const all = await campaigns.compatibleSheets(campaign);
    const free = await Promise.all(
      all.map(async (sheet) => !(await campaigns.playerCampaignOf(sheet.id, deviceId))),
    );
    return all.filter((_, index) => free[index]);
  }, [campaigns, deviceId, campaign]);
  const [picked, setPicked] = useState<string | null>(null);
  const [character, setCharacter] = useState('');
  const [busy, setBusy] = useState(false);
  if (!own) return null;

  const theme = systemTheme(template);
  const options = [
    ...offers.map(({ sheet, mine }) => ({
      key: `mestre:${sheet.id}`,
      sheet,
      detail: mine ? 'Pronta, separada para você' : 'Pronta, da campanha',
    })),
    ...own.map((sheet) => ({ key: `minha:${sheet.id}`, sheet, detail: 'Ficha sua' })),
  ];
  // A ficha escolhida pode ter sido pega por outra pessoa.
  const choice =
    picked === 'nova' || options.some(({ key }) => key === picked)
      ? picked
      : (options.find(({ key }) => key.startsWith('minha:'))?.key ?? 'nova');
  const missingName = name?.trim() === '';

  /** Guarda a campanha (no convite) com a ficha que `choose` vincular, e entra na sessão. */
  const enter = async (choose: () => Promise<Result<string, Issue> | null>) => {
    if (missingName) {
      toast.error('Escreva seu nome na mesa');
      return;
    }
    setBusy(true);
    try {
      const chosen = await choose();
      if (!chosen) return;
      if (!chosen.ok) {
        toast.error('Não foi possível entrar', { description: chosen.error.message });
        return;
      }
      watch.current?.stop();
      watch.current = null;
      void friends.answerCampaign(campaign.id);
      const joined = await session.joinAsPlayer(campaign.id);
      if (!joined.ok) {
        toast.error('Não foi possível entrar na sessão', { description: joined.error.message });
      }
      navigate(`/fichas/${chosen.value}`, { replace: true });
    } finally {
      setBusy(false);
    }
  };
  const save = async (): Promise<Result<unknown, Issue>> =>
    invite ? campaigns.join(invite, name ?? '') : { ok: true, value: undefined };
  const create = async (sheetName: string): Promise<Result<string, Issue>> => {
    const saved = await save();
    if (!saved.ok) return saved;
    const created = await campaigns.createLinkedSheet(campaign.id, sheetName);
    return created.ok ? { ok: true, value: created.value.id } : created;
  };
  const take = async (offered: CharacterSheet): Promise<Result<string, Issue> | null> => {
    const copyId = crypto.randomUUID();
    const sheet = await watch.current?.take(offered.id, copyId);
    if (!sheet) {
      toast.error('Não deu para pegar esta ficha', {
        description: 'Alguém pode ter pego antes, ou a sessão do Mestre fechou.',
      });
      return null;
    }
    const saved = await save();
    if (!saved.ok) return saved;
    const adopted = await campaigns.adoptSheet(campaign.id, sheet, copyId);
    return adopted.ok ? { ok: true, value: copyId } : adopted;
  };
  const playWith = async (sheetId: string): Promise<Result<string, Issue>> => {
    const saved = await save();
    if (!saved.ok) return saved;
    const linked = await campaigns.linkSheet(campaign.id, sheetId);
    return linked.ok ? { ok: true, value: sheetId } : linked;
  };

  if (pack) {
    return (
      <CharacterPicker
        pack={pack}
        onPick={(chosen) =>
          enter(async () => {
            const created = await create(chosen.nome);
            if (created.ok) await applyCharacter(sheets, created.value, chosen);
            return created;
          })
        }
      />
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const option = options.find(({ key }) => key === choice);
    void enter(() =>
      !option
        ? create(character)
        : option.key.startsWith('minha:')
          ? playWith(option.sheet.id)
          : take(option.sheet),
    );
  };
  return (
    <form onSubmit={submit} className="space-y-6">
      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-2 font-semibold">Quem você vai jogar</legend>
        {options.map(({ key, sheet, detail }) => (
          <Choice
            key={key}
            name={group}
            checked={choice === key}
            onChoose={() => setPicked(key)}
            theme={theme}
            mark={
              <HexPortrait
                name={sheet.name}
                portrait={sheet.portrait}
                className="h-9 w-10 text-lg"
              />
            }
            title={sheet.name}
            detail={detail}
          />
        ))}
        <Choice
          name={group}
          checked={choice === 'nova'}
          onChoose={() => setPicked('nova')}
          mark={<PlusIcon className="mx-2.5 size-5 shrink-0" aria-hidden />}
          title="Ficha nova"
          detail="Em branco"
        />
      </fieldset>
      {choice === 'nova' && (
        <div className="space-y-2">
          <Label htmlFor={`${group}-personagem`} className="text-base font-semibold">
            Nome do personagem
          </Label>
          <Input
            id={`${group}-personagem`}
            value={character}
            maxLength={100}
            autoComplete="off"
            className="h-12 text-base"
            onChange={(event) => {
              setPicked('nova');
              setCharacter(event.target.value);
            }}
          />
        </div>
      )}
      <Button
        type="submit"
        className="h-12 w-full text-base"
        disabled={busy || missingName || (choice === 'nova' && !character.trim())}
      >
        Entrar na mesa
      </Button>
    </form>
  );
}
