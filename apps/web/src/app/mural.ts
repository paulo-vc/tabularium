import {
  canEditMuralCard,
  EMPTY_MURAL,
  err,
  mergeMural,
  MURAL_CARD_LIMIT,
  MURAL_IMAGE_BYTES,
  MURAL_IMAGE_LIMIT,
  MURAL_IMAGE_SIDE,
  MURAL_TEXT_LIMIT,
  ok,
  removeMuralCard,
  setMuralThread,
  STORY_CANVAS_REACH,
  type CampaignRepository,
  type DeviceRepository,
  type ImageRepository,
  type ImageWithData,
  type Issue,
  type Mural,
  type MuralCard,
  type MuralImage,
  type MuralRepository,
  type Result,
} from '@tabula/domain';
import { hashImage } from '@tabula/sync';
import { freeSpot, type Point } from '@/lib/canvas-view';
import type { ImageProcessor } from '@/lib/image-processing';
import type { Clock, IdGenerator } from './sheets';

const invalid = (message: string): Result<never, Issue> =>
  err({ code: 'mural-invalido', path: [], message });

export type NewMuralCard = Pick<MuralCard, 'kind' | 'title'> &
  Partial<Pick<MuralCard, 'text' | 'image' | 'document' | 'source'>> & {
    /** Sem lugar, o cartão vai perto dos outros, sem cobrir nenhum. */
    spot?: Point;
  };

/** Uma imagem por conteúdo, à parte da galeria e das cutscenes recebidas. */
const imageId = (hash: string) => `mural-${hash.slice(0, 58)}`;

/** De onde veio o cartão de uma imagem da campanha: a mesma no Mestre e em quem já a viu. */
export const imageSource = (hash: string) => `imagem-${hash.slice(0, 57)}`;

/** Guarda a imagem de um cartão neste aparelho. */
export const storeMuralImage = (
  images: ImageRepository,
  campaignId: string,
  image: MuralImage,
  data: Uint8Array,
  now: number,
): Promise<void> =>
  images.save(campaignId, {
    meta: {
      ...image,
      id: imageId(image.hash),
      origin: 'mural',
      title: '',
      caption: '',
      createdAt: now,
    },
    data,
  });

/** Muda o mural e apaga as imagens que nenhum cartão usa mais. */
export async function changeMural(
  murals: MuralRepository,
  images: ImageRepository,
  campaignId: string,
  change: (mural: Mural) => Mural,
): Promise<Mural> {
  let before = EMPTY_MURAL;
  const after = await murals.change(campaignId, (mural) => change((before = mural)));
  const used = new Set(after.cards.map((card) => card.image?.hash));
  for (const { image } of before.cards) {
    if (image && !used.has(image.hash)) await images.delete(campaignId, imageId(image.hash));
  }
  return after;
}

/**
 * Mural de investigação da campanha, do Mestre e dos jogadores. Cada aparelho muda a própria
 * cópia; com a sessão aberta, o `LiveSessionManager` acompanha o banco e as junta.
 */
export class MuralService {
  constructor(
    private readonly murals: MuralRepository,
    private readonly images: ImageRepository,
    private readonly campaigns: CampaignRepository,
    private readonly device: DeviceRepository,
    private readonly processImage: ImageProcessor,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  get(campaignId: string): Promise<Mural> {
    return this.murals.get(campaignId);
  }

  /** A imagem de um cartão, se já chegou a este aparelho. */
  image(campaignId: string, hash: string): Promise<ImageWithData | undefined> {
    return this.images.findByHash(campaignId, hash);
  }

  async add(campaignId: string, input: NewMuralCard): Promise<Result<MuralCard, Issue>> {
    const { me } = await this.who(campaignId);
    const now = this.clock.now();
    const id = this.ids.newId();
    let problem = '';
    const mural = await this.change(campaignId, (current) => {
      if (current.cards.length >= MURAL_CARD_LIMIT) {
        problem = `O mural está cheio: cabem ${MURAL_CARD_LIMIT} cartões.`;
      } else if (
        input.image &&
        current.cards.filter((card) => card.image).length >= MURAL_IMAGE_LIMIT
      ) {
        problem = `O mural pode ter até ${MURAL_IMAGE_LIMIT} imagens.`;
      }
      if (problem) return current;
      const { spot, text, ...rest } = input;
      const card: MuralCard = {
        ...rest,
        id,
        text: (text ?? '').slice(0, MURAL_TEXT_LIMIT),
        author: me,
        createdAt: now,
        editedAt: now,
        spot: onBoard(spot ?? nearOthers(current)),
        movedAt: now,
      };
      return mergeMural(current, { ...EMPTY_MURAL, cards: [card] });
    });
    const card = mural.cards.find((other) => other.id === id);
    return card ? ok(card) : invalid(problem || 'Não foi possível colocar o cartão.');
  }

  /**
   * Fixa uma anotação ou um documento. Se ele já tem um cartão desta pessoa, o cartão fica com o
   * conteúdo de agora. @returns se o cartão é novo.
   */
  async pin(
    campaignId: string,
    input: NewMuralCard & { source: string },
  ): Promise<Result<'novo' | 'atualizado', Issue>> {
    const { me } = await this.who(campaignId);
    const { cards } = await this.murals.get(campaignId);
    const current = cards.find((card) => card.source === input.source && card.author.id === me.id);
    if (!current) {
      const added = await this.add(campaignId, input);
      return added.ok ? ok('novo') : added;
    }
    await this.edit(campaignId, current.id, input);
    return ok('atualizado');
  }

  /** Muda o conteúdo do cartão. Um título vazio é ignorado: fica o de antes. */
  async edit(
    campaignId: string,
    cardId: string,
    changes: Partial<Pick<MuralCard, 'kind' | 'title' | 'text' | 'document'>>,
  ): Promise<void> {
    const { me, gmId } = await this.who(campaignId);
    await this.change(campaignId, (mural) => {
      const card = mural.cards.find(({ id }) => id === cardId);
      if (!card || !canEditMuralCard(card, me.id, gmId)) return mural;
      const next: MuralCard = {
        ...card,
        kind: changes.kind ?? card.kind,
        title: changes.title?.trim().slice(0, 100).trim() || card.title,
        text: (changes.text ?? card.text).slice(0, MURAL_TEXT_LIMIT),
        ...(changes.document ? { document: changes.document } : {}),
        editedAt: Math.max(this.clock.now(), card.editedAt + 1),
      };
      return mergeMural(mural, { ...EMPTY_MURAL, cards: [next] });
    });
  }

  async move(campaignId: string, cardId: string, spot: Point): Promise<void> {
    await this.change(campaignId, (mural) => {
      const card = mural.cards.find(({ id }) => id === cardId);
      if (!card) return mural;
      const movedAt = Math.max(this.clock.now(), card.movedAt + 1);
      return mergeMural(mural, {
        ...EMPTY_MURAL,
        cards: [{ ...card, spot: onBoard(spot), movedAt }],
      });
    });
  }

  /** Liga dois cartões com um fio, muda o que está escrito nele ou, com `null`, o corta. */
  async thread(
    campaignId: string,
    from: string,
    to: string,
    thread: { label?: string } | null,
  ): Promise<void> {
    await this.change(campaignId, (mural) =>
      setMuralThread(mural, from, to, thread, this.clock.now()),
    );
  }

  /** Tira o cartão do mural, para todos. */
  async remove(campaignId: string, cardId: string): Promise<void> {
    const { me, gmId } = await this.who(campaignId);
    await this.change(campaignId, (mural) => removeMuralCard(mural, cardId, me.id, gmId));
  }

  /** Reduz a imagem escolhida e a prende num cartão novo. */
  async addImage(
    campaignId: string,
    file: Blob,
    card: Pick<NewMuralCard, 'title' | 'text' | 'source' | 'spot'>,
  ): Promise<Result<MuralCard, Issue>> {
    let processed;
    try {
      processed = await this.processImage(file, {
        maxSide: MURAL_IMAGE_SIDE,
        maxBytes: MURAL_IMAGE_BYTES,
      });
    } catch (error) {
      return invalid(error instanceof Error ? error.message : 'Não foi possível usar a imagem.');
    }
    const { data, mime, width, height } = processed;
    const image = { hash: hashImage(data), mime, size: data.byteLength, width, height };
    // A imagem antes do cartão: assim que ele aparece, a mesa já pode pedi-la.
    await storeMuralImage(this.images, campaignId, image, data, this.clock.now());
    const added = await this.add(campaignId, { ...card, kind: 'imagem', image });
    if (!added.ok) {
      const { cards } = await this.murals.get(campaignId);
      const used = cards.some((other) => other.image?.hash === image.hash);
      if (!used) await this.images.delete(campaignId, imageId(image.hash));
    }
    return added;
  }

  /**
   * Fixa uma imagem da campanha, com o nome e a legenda. Se ela já está no mural, colocada por
   * qualquer pessoa, devolve o cartão que existe.
   */
  async pinImage(
    campaignId: string,
    imageId: string,
    spot?: Point,
  ): Promise<Result<{ card: MuralCard; fresh: boolean }, Issue>> {
    const stored = await this.images.get(campaignId, imageId);
    if (!stored) return invalid('Esta imagem não existe mais.');
    const { hash, mime, title, caption } = stored.meta;
    const source = imageSource(hash);
    const { cards } = await this.murals.get(campaignId);
    const current = cards.find((card) => card.source === source);
    if (current) return ok({ card: current, fresh: false });
    const file = new Blob([stored.data as Uint8Array<ArrayBuffer>], { type: mime });
    const added = await this.addImage(campaignId, file, {
      title: title.trim() || 'Imagem',
      text: caption,
      source,
      ...(spot && { spot }),
    });
    return added.ok ? ok({ card: added.value, fresh: true }) : added;
  }

  private change(campaignId: string, change: (mural: Mural) => Mural): Promise<Mural> {
    return changeMural(this.murals, this.images, campaignId, change);
  }

  /** Esta pessoa na campanha, com o nome que a mesa vê, e o Mestre. */
  private async who(campaignId: string) {
    const campaign = await this.campaigns.get(campaignId);
    const id = await this.device.getDeviceId();
    const name =
      campaign?.gmId === id
        ? campaign.gmName
        : campaign?.members.find((member) => member.userId === id)?.displayName;
    return { me: { id, name: name ?? 'Jogador' }, gmId: campaign?.gmId ?? '' };
  }
}

const coordinate = (value: number) =>
  Math.round(Math.max(-STORY_CANVAS_REACH, Math.min(STORY_CANVAS_REACH, value)));
const onBoard = ({ x, y }: Point) => ({ x: coordinate(x), y: coordinate(y) });

/**
 * Se cartões novos (criados com a sessão fechada) chegam cobrindo outro que já está no quadro,
 * afasta-os para o lugar livre mais perto. O Mestre faz isso ao juntar; a mesa toda recebe o
 * ajuste pela regra normal de movimento mais recente.
 */
export function separateNewCards(current: Mural, incoming: Mural, now: number): Mural {
  if (incoming.cards.length === 0) return incoming;
  const known = new Set(current.cards.map((card) => card.id));
  const gone = new Set([...current.removed, ...incoming.removed]);
  const occupied = current.cards.filter((card) => !gone.has(card.id)).map((card) => card.spot);
  let moved = false;
  const cards = incoming.cards.map((card) => {
    if (known.has(card.id) || gone.has(card.id)) return card;
    const spot = onBoard(freeSpot(occupied, card.spot));
    occupied.push(spot);
    if (spot.x === card.spot.x && spot.y === card.spot.y) return card;
    moved = true;
    return { ...card, spot, movedAt: Math.max(now, card.movedAt + 1) };
  });
  return moved ? { ...incoming, cards } : incoming;
}

/** Um lugar livre perto do meio dos cartões. */
function nearOthers({ cards }: Mural): Point {
  const middle = (axis: 'x' | 'y') =>
    cards.length ? cards.reduce((sum, card) => sum + card.spot[axis], 0) / cards.length : 0;
  return freeSpot(
    cards.map((card) => card.spot),
    { x: middle('x'), y: middle('y') },
  );
}
