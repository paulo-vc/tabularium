import type { Campaign, CharacterSheet, SheetOffer } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Initials } from '@/components/friends/FriendPerson';
import { useLiveSession } from '@/components/live/use-live-session';
import { NewSheetDialog } from '@/components/NewSheetDialog';
import { SheetPoster } from '@/components/SheetCard';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type Person = NonNullable<SheetOffer['to']>;

/** Uma opção grande de tocar, com a marca do navegador. */
function Choice({
  name,
  value,
  checked,
  onChoose,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChoose: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="has-checked:border-foreground has-checked:bg-accent has-focus-visible:ring-ring flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-1.5 has-focus-visible:ring-2">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChoose(value)}
        className="accent-foreground size-4 shrink-0"
      />
      <span className="min-w-0 truncate text-base">{children}</span>
    </label>
  );
}

/**
 * Personagens prontos que o Mestre coloca na mesa, para alguém ou para quem quiser. Quem ainda
 * não tem ficha escolhe na própria campanha, com a sessão aberta.
 */
export function CampaignCharacters({ campaign }: { campaign: Campaign }) {
  const { campaigns, catalog, sheetRepository } = useServices();
  const live = useLiveSession();
  const [editing, setEditing] = useState<{ sheet?: CharacterSheet } | null>(null);
  const template = useLiveQuery(
    () => catalog.get(campaign.templateRef.id),
    [catalog, campaign.templateRef.id],
  );
  const offers = useLiveQuery(async () => {
    const found = await Promise.all(
      (campaign.offers ?? []).map(async (offer) => {
        const sheet = await sheetRepository.get(offer.sheetId);
        return sheet ? [{ ...offer, sheet }] : [];
      }),
    );
    return found.flat();
  }, [sheetRepository, campaign.offers]);
  const own = useLiveQuery(() => campaigns.compatibleSheets(campaign), [campaigns, campaign]);
  if (!offers || !own) return null;

  const waiting = live.kind === 'mestre' && live.campaignId === campaign.id ? live.waiting : [];
  const served = new Set(offers.map((offer) => (offer.takenBy ?? offer.to)?.userId));
  const without = waiting.filter((person) => !served.has(person.userId));
  const free = own.filter((sheet) => !offers.some((offer) => offer.sheetId === sheet.id));
  const current = offers.find((offer) => offer.sheetId === editing?.sheet?.id);
  const people = current?.to ? [current.to, ...without] : without;

  return (
    <section aria-labelledby="personagens-da-mesa" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="personagens-da-mesa" className="text-2xl font-semibold">
          Personagens
        </h2>
        <Button variant="outline" size="lg" onClick={() => setEditing({})}>
          Colocar ficha
        </Button>
      </div>
      {offers.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4">
          {offers.map(({ sheet, to, takenBy }, index) => (
            <li key={sheet.id}>
              <SheetPoster sheet={sheet} template={template} position={index}>
                <p className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={
                      takenBy
                        ? 'size-2 shrink-0 rounded-full bg-(--sucesso,#2f7a4e)'
                        : 'size-2 shrink-0 rounded-full border border-current'
                    }
                  />
                  <span className="truncate">
                    {takenBy
                      ? `Com ${takenBy.displayName}`
                      : to
                        ? `Para ${to.displayName}`
                        : 'Livre'}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {!takenBy && (to || without.length > 0) && (
                    <Button
                      variant="outline"
                      aria-label={`Para quem vai ${sheet.name}`}
                      onClick={() => setEditing({ sheet })}
                    >
                      Para quem
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    aria-label={`Tirar ${sheet.name} da mesa`}
                    onClick={() => void campaigns.withdrawOffer(campaign.id, sheet.id)}
                  >
                    Tirar
                  </Button>
                </div>
              </SheetPoster>
            </li>
          ))}
        </ul>
      )}
      {without.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Sem ficha</h3>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {without.map((person) => (
              <li key={person.userId} className="flex items-center gap-2.5">
                <Initials name={person.displayName} className="size-9" />
                {person.displayName}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          {editing && (
            <OfferForm
              key={editing.sheet?.id ?? 'nova'}
              campaign={campaign}
              sheet={editing.sheet}
              sheets={free}
              to={current?.to}
              people={people}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function OfferForm({
  campaign,
  sheet,
  sheets,
  to,
  people,
  onDone,
}: {
  campaign: Campaign;
  /** A ficha que já está na mesa, para trocar só o dono. */
  sheet: CharacterSheet | undefined;
  sheets: readonly CharacterSheet[];
  to: Person | undefined;
  people: readonly Person[];
  onDone: () => void;
}) {
  const { campaigns } = useServices();
  const id = useId();
  const [chosen, setChosen] = useState(sheet?.id ?? sheets[0]?.id);
  const [owner, setOwner] = useState(to?.userId ?? '');
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!chosen) return;
    const person = people.find((p) => p.userId === owner);
    const result = await campaigns.offerSheet(campaign.id, chosen, person);
    if (result.ok) onDone();
    else toast.error('Não foi possível colocar a ficha', { description: result.error.message });
  };
  return (
    <form onSubmit={save} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{sheet?.name ?? 'Colocar ficha na mesa'}</DialogTitle>
        <DialogDescription>
          {chosen
            ? 'Quem pegar leva uma cópia. A sua continua com você.'
            : `Crie uma ficha de ${campaign.templateName} para colocar na mesa.`}
        </DialogDescription>
      </DialogHeader>
      {!sheet && sheets.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-base font-medium">Ficha</legend>
          <div className="grid gap-2">
            {sheets.map(({ id: sheetId, name }) => (
              <Choice
                key={sheetId}
                name={`${id}-ficha`}
                value={sheetId}
                checked={chosen === sheetId}
                onChoose={setChosen}
              >
                {name}
              </Choice>
            ))}
          </div>
        </fieldset>
      )}
      {chosen && people.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-base font-medium">Para quem</legend>
          <div className="flex flex-wrap gap-2">
            {[{ userId: '', displayName: 'Quem quiser' }, ...people].map((person) => (
              <Choice
                key={person.userId}
                name={`${id}-dono`}
                value={person.userId}
                checked={owner === person.userId}
                onChoose={setOwner}
              >
                {person.displayName}
              </Choice>
            ))}
          </div>
        </fieldset>
      )}
      {chosen && (
        <DialogFooter>
          <Button type="button" variant="outline" size="lg" onClick={onDone}>
            Cancelar
          </Button>
          <Button type="submit" size="lg">
            {sheet ? 'Salvar' : 'Colocar'}
          </Button>
        </DialogFooter>
      )}
      {!chosen && <NewSheetDialog />}
    </form>
  );
}
