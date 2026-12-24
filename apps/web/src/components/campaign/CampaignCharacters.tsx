import type { Campaign, CharacterSheet, SheetOffer } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useId, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { Initials } from '@/components/friends/FriendPerson';
import { useLiveSession } from '@/components/live/use-live-session';
import { NewSheetDialog } from '@/components/NewSheetDialog';
import { SheetPoster, type PosterSheet } from '@/components/SheetCard';
import type { HostPlayer } from '@tabula/sync';
import { Button } from '@/components/ui/button';
import { Choice } from '@/components/ui/choice';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type Person = NonNullable<SheetOffer['to']>;

interface TableCharacter {
  key: string;
  sheet: PosterSheet;
  href: string;
  playing: boolean;
  status: string;
  /** A ficha do Mestre por trás do cartão (a que o jogador trouxe não tem). */
  offer?: { sheet: CharacterSheet; taken: boolean; reserved: boolean };
}

const playerPage = (campaignId: string, player: HostPlayer) =>
  `/campanhas/${campaignId}/jogadores/${player.sheetId}`;

/**
 * Os personagens da mesa: as fichas que o Mestre colocou, para alguém ou para quem quiser, e as
 * que os jogadores trouxeram. A ficha de quem está jogando é a dele, ao vivo.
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

  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const waiting = active ? live.waiting : [];
  const players = active ? live.players : [];
  // Quem pegou a ficha joga com a cópia dele. Versões antigas não dizem qual é: vale a atual.
  const holderOf = ({ takenBy }: SheetOffer) =>
    players.find(
      (p) =>
        p.sheet &&
        p.userId === takenBy?.userId &&
        (takenBy.sheetId === undefined || p.sheetId === takenBy.sheetId),
    );
  const cards: TableCharacter[] = offers.map(({ sheet, ...offer }) => {
    const holder = holderOf(offer);
    const { takenBy, to } = offer;
    const elsewhere = !holder && players.some((p) => p.sheet && p.userId === takenBy?.userId);
    return {
      key: sheet.id,
      sheet: holder?.sheet ?? sheet,
      href: holder ? playerPage(campaign.id, holder) : `/fichas/${sheet.id}`,
      playing: takenBy !== undefined && !elsewhere,
      status: takenBy
        ? elsewhere
          ? `${takenBy.displayName} joga com outra ficha`
          : `Com ${takenBy.displayName}`
        : to
          ? `Para ${to.displayName}`
          : 'Livre',
      offer: { sheet, taken: takenBy !== undefined, reserved: to !== undefined },
    };
  });
  const held = new Set(offers.map((offer) => holderOf(offer)?.sheetId));
  for (const player of players) {
    if (!player.sheet || held.has(player.sheetId)) continue;
    cards.push({
      key: player.sheetId,
      sheet: player.sheet,
      href: playerPage(campaign.id, player),
      playing: true,
      status: `Ficha de ${player.displayName}`,
    });
  }
  const served = new Set(offers.map((offer) => (offer.takenBy ?? offer.to)?.userId));
  const without = waiting.filter((person) => !served.has(person.userId));
  const free = own.filter((sheet) => !offers.some((offer) => offer.sheetId === sheet.id));
  const current = offers.find((offer) => offer.sheetId === editing?.sheet?.id);
  // Qualquer um da mesa: quem já joga com uma ficha recebe a oferta sem sair da sessão.
  const people = [
    ...new Map(
      [
        ...(current?.to ? [current.to] : []),
        ...without,
        ...waiting,
        ...players.map(({ userId, displayName, sheet }) => ({
          userId,
          displayName,
          ...(sheet && { playing: sheet.name }),
        })),
      ].map((person) => [person.userId, person] as const),
    ).values(),
  ];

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
      {cards.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4">
          {cards.map(({ key, sheet, href, playing, status, offer }, index) => (
            <li key={key}>
              <SheetPoster sheet={sheet} template={template} position={index} href={href}>
                <p className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={
                      playing
                        ? 'size-2 shrink-0 rounded-full bg-(--sucesso,#2f7a4e)'
                        : 'size-2 shrink-0 rounded-full border border-current'
                    }
                  />
                  <span className="truncate">{status}</span>
                </p>
                {offer && (
                  <div className="flex flex-wrap gap-2">
                    {!offer.taken && (offer.reserved || people.length > 0) && (
                      <Button
                        variant="outline"
                        aria-label={`Para quem vai ${sheet.name}`}
                        onClick={() => setEditing({ sheet: offer.sheet })}
                      >
                        Para quem
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      aria-label={`Tirar ${sheet.name} da mesa`}
                      onClick={() => void campaigns.withdrawOffer(campaign.id, offer.sheet.id)}
                    >
                      Tirar
                    </Button>
                  </div>
                )}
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
  /** `playing`: o personagem com que a pessoa já joga. */
  people: readonly (Person & { playing?: string })[];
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
    const result = await campaigns.offerSheet(
      campaign.id,
      chosen,
      person && { userId: person.userId, displayName: person.displayName },
    );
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
            {[{ userId: '', displayName: 'Quem quiser', playing: '' }, ...people].map((person) => (
              <Choice
                key={person.userId}
                name={`${id}-dono`}
                value={person.userId}
                checked={owner === person.userId}
                onChoose={setOwner}
              >
                {person.displayName}
                {person.playing && (
                  <span className="text-muted-foreground text-sm"> · {person.playing}</span>
                )}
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
