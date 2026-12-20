import type { Campaign, SheetOffer } from './schema';

/**
 * Fichas que o Mestre coloca na mesa para quem ainda não tem personagem. Ficam só na campanha
 * dele; quem pega leva uma cópia, e a original continua com o Mestre.
 */

type Player = SheetOffer['to'];

/** Quem pode pegar: o dono escolhido ou qualquer um. Depois de pega, só quem a pegou a vê. */
export const offerIsFor = (offer: Pick<SheetOffer, 'to' | 'takenBy'>, userId: string): boolean => {
  const owner = offer.takenBy ?? offer.to;
  return owner === undefined || owner.userId === userId;
};

const withOffers = (campaign: Campaign, offers: SheetOffer[], now: number): Campaign => ({
  ...campaign,
  offers,
  updatedAt: now,
});

/** Coloca a ficha na mesa ou troca para quem ela vai. A que já foi pega não muda. */
export function offerSheet(campaign: Campaign, sheetId: string, to: Player, now: number): Campaign {
  const offers = campaign.offers ?? [];
  const current = offers.find((offer) => offer.sheetId === sheetId);
  if (current?.takenBy) return campaign;
  const next: SheetOffer = { sheetId, ...(to && { to }) };
  return withOffers(
    campaign,
    current ? offers.map((offer) => (offer === current ? next : offer)) : [...offers, next],
    now,
  );
}

export const withdrawOffer = (campaign: Campaign, sheetId: string, now: number): Campaign =>
  withOffers(
    campaign,
    (campaign.offers ?? []).filter((offer) => offer.sheetId !== sheetId),
    now,
  );

/** Marca quem pegou a ficha. A primeira pessoa fica com ela. */
export const takeOffer = (
  campaign: Campaign,
  sheetId: string,
  player: NonNullable<Player>,
  now: number,
): Campaign =>
  withOffers(
    campaign,
    (campaign.offers ?? []).map((offer) =>
      offer.sheetId === sheetId && offerIsFor(offer, player.userId)
        ? { sheetId, takenBy: player }
        : offer,
    ),
    now,
  );
