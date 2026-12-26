import { computeDerived, type Campaign, type CharacterSheet } from '@tabula/domain';
import type { OffersState, OfferWatch } from '@tabula/sync';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { CharacterSummary } from '@/components/campaign/CharacterSummary';
import { SheetPoster } from '@/components/SheetCard';
import { CharacterPortrait } from '@/components/sheet/Portrait';
import { useLiveSession } from '@/components/live/use-live-session';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/** Fichas que o Mestre separou para este jogador. */
function ReservedSheets({
  campaign,
  sheets,
  busy,
  onTake,
}: {
  campaign: Campaign;
  sheets: readonly CharacterSheet[];
  busy: boolean;
  onTake: (sheetId: string) => void;
}) {
  const { catalog } = useServices();
  const template = useLiveQuery(
    () => catalog.get(campaign.templateRef.id),
    [catalog, campaign.templateRef.id],
  );
  return sheets.map((sheet) => (
    <div key={sheet.id} className="max-w-sm">
      <SheetPoster
        sheet={sheet}
        template={template}
        overline={`${campaign.gmName} separou para você`}
      >
        <Button
          size="lg"
          className="h-auto min-h-11 whitespace-normal"
          disabled={busy}
          onClick={() => onTake(sheet.id)}
        >
          Jogar com {sheet.name}
        </Button>
      </SheetPoster>
    </div>
  ));
}

/** Pega a ficha do Mestre e a guarda como deste jogador, já vinculada à campanha. */
function useTakeSheet(
  campaignId: string,
  ask: (sheetId: string, copyId: string) => Promise<CharacterSheet | null | undefined>,
  onDone?: (sheetId: string) => void,
) {
  const { campaigns } = useServices();
  const [busy, setBusy] = useState(false);
  const take = async (sheetId: string) => {
    setBusy(true);
    try {
      const copyId = crypto.randomUUID();
      const sheet = await ask(sheetId, copyId);
      if (!sheet) {
        toast.error('Não deu para pegar esta ficha', {
          description: 'Alguém pode ter pego antes, ou a sessão do Mestre fechou.',
        });
        return;
      }
      const adopted = await campaigns.adoptSheet(campaignId, sheet, copyId);
      if (adopted.ok) onDone?.(copyId);
      else toast.error('Não foi possível guardar a ficha', { description: adopted.error.message });
    } finally {
      setBusy(false);
    }
  };
  return { busy, take };
}

/** Na sessão, com uma ficha: as que o Mestre separou para este jogador. */
export function SessionOffers({
  campaign,
  onTaken,
}: {
  campaign: Campaign;
  /** Pegou uma delas: a cópia deste jogador. */
  onTaken?: (sheetId: string) => void;
}) {
  const { session } = useServices();
  const live = useLiveSession();
  const { busy, take } = useTakeSheet(
    campaign.id,
    (id, copyId) => session.takeOffer(id, copyId),
    onTaken,
  );
  if (live.kind !== 'jogador' || live.campaignId !== campaign.id) return null;
  return (
    <ReservedSheets
      campaign={campaign}
      sheets={live.offers}
      busy={busy}
      onTake={(id) => void take(id)}
    />
  );
}

/** As fichas que o Mestre colocou na mesa, para quem está escolhendo o personagem. */
export function OfferedSheets({ campaign, onDone }: { campaign: Campaign; onDone: () => void }) {
  const { session } = useServices();
  const watch = useRef<OfferWatch | null>(null);
  const [state, setState] = useState<OffersState>({ connected: false, failures: 0, offers: [] });
  const [viewing, setViewing] = useState<CharacterSheet | null>(null);
  const campaignId = campaign.id;
  useEffect(() => {
    let left = false;
    session
      .watchOffers(campaignId, setState)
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
  }, [session, campaignId]);

  const { busy, take } = useTakeSheet(
    campaignId,
    (sheetId, copyId) => watch.current?.take(sheetId, copyId) ?? Promise.resolve(null),
    onDone,
  );

  if (!state.connected) {
    return (
      <p role="status" className="text-muted-foreground text-sm">
        {state.failures > 0
          ? 'A conexão direta com o Mestre não abriu. O app tenta pelo servidor de apoio; se demorar, tente outra rede.'
          : `As fichas que ${campaign.gmName} colocar na mesa aparecem aqui quando a sessão abrir.`}
      </p>
    );
  }
  const mine = state.offers.filter((offer) => offer.mine);
  const open = state.offers.filter((offer) => !offer.mine);
  return (
    <>
      <ReservedSheets
        campaign={campaign}
        sheets={mine.map(({ sheet }) => sheet)}
        busy={busy}
        onTake={(id) => void take(id)}
      />
      {open.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-lg font-semibold">
            {mine.length > 0 ? 'Ou escolha outro' : 'Escolha seu personagem'}
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {open.map(({ sheet }) => (
              <li key={sheet.id}>
                <button
                  type="button"
                  onClick={() => setViewing(sheet)}
                  className="hover:bg-accent focus-visible:ring-ring flex w-full items-center gap-3 rounded-md border p-2 text-left focus-visible:ring-2"
                >
                  <CharacterPortrait
                    portrait={sheet.portrait}
                    name={sheet.name}
                    className="size-14 text-2xl"
                  />
                  <span className="font-heading min-w-0 truncate text-xl font-semibold">
                    {sheet.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Dialog open={viewing !== null} onOpenChange={(next) => !next && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          {viewing && (
            <>
              {/* O resumo já mostra o nome. */}
              <DialogHeader className="sr-only">
                <DialogTitle>{viewing.name}</DialogTitle>
                <DialogDescription>{campaign.templateName}</DialogDescription>
              </DialogHeader>
              <Summary sheet={viewing} />
              <DialogFooter>
                <Button variant="outline" size="lg" onClick={() => setViewing(null)}>
                  Voltar
                </Button>
                <Button
                  size="lg"
                  disabled={busy}
                  onClick={() => void take(viewing.id).finally(() => setViewing(null))}
                >
                  Jogar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Summary({ sheet }: { sheet: CharacterSheet }) {
  const { catalog } = useServices();
  const template = useLiveQuery(
    () => catalog.get(sheet.templateRef.id),
    [catalog, sheet.templateRef.id],
  );
  const compiled = useMemo(
    () => (template ? catalog.compile(template) : undefined),
    [catalog, template],
  );
  return compiled ? (
    <CharacterSummary
      sheet={sheet}
      compiled={compiled}
      derived={computeDerived(compiled, sheet.values, sheet.bonuses)}
    />
  ) : null;
}
