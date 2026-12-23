import {
  err,
  ok,
  type ImageGroup,
  type ImageRepository,
  type ImageWithData,
  type Issue,
  type Result,
  type StoredImage,
} from '@tabula/domain';
import { hashImage } from '@tabula/sync';
import type { ImageProcessor } from '@/lib/image-processing';
import type { Clock, IdGenerator } from './sheets';

const invalid = (message: string): Result<never, Issue> =>
  err({ code: 'imagem-invalida', path: [], message });

export interface ImageDetails {
  title: string;
  caption: string;
  group?: ImageGroup | undefined;
}

function checkDetails({ group, ...input }: ImageDetails) {
  const title = input.title.trim();
  if (!title) return invalid('Dê um nome à imagem.');
  if (title.length > 100) return invalid('O nome pode ter até 100 caracteres.');
  if (input.caption.length > 500) return invalid('A legenda pode ter até 500 caracteres.');
  return ok({ title, caption: input.caption.trim(), ...(group && { group }) });
}

/** Galeria de imagens da campanha (do Mestre), para mostrar à mesa na cutscene. */
export class GalleryService {
  constructor(
    private readonly images: ImageRepository,
    private readonly processImage: ImageProcessor,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  /** Das mais recentes para as mais antigas (só os dados, sem o conteúdo). */
  list(campaignId: string): Promise<StoredImage[]> {
    return this.images.list(campaignId, 'galeria');
  }

  /** As que o Mestre já mostrou a este jogador, guardadas para rever. */
  received(campaignId: string): Promise<StoredImage[]> {
    return this.images.list(campaignId, 'recebida');
  }

  get(campaignId: string, imageId: string): Promise<ImageWithData | undefined> {
    return this.images.get(campaignId, imageId);
  }

  /** Imagem pelo conteúdo (o jogador a guarda ao recebê-la). */
  byHash(campaignId: string, hash: string): Promise<ImageWithData | undefined> {
    return this.images.findByHash(campaignId, hash);
  }

  /** Reduz a imagem escolhida e a guarda na galeria. */
  async add(
    campaignId: string,
    file: Blob,
    input: ImageDetails,
  ): Promise<Result<StoredImage, Issue>> {
    const details = checkDetails(input);
    if (!details.ok) return details;
    let processed;
    try {
      processed = await this.processImage(file);
    } catch (error) {
      return invalid(error instanceof Error ? error.message : 'Não foi possível usar a imagem.');
    }
    const meta: StoredImage = {
      id: this.ids.newId(),
      origin: 'galeria',
      hash: hashImage(processed.data),
      mime: processed.mime,
      size: processed.data.byteLength,
      width: processed.width,
      height: processed.height,
      ...details.value,
      createdAt: this.clock.now(),
    };
    await this.images.save(campaignId, { meta, data: processed.data });
    return ok(meta);
  }

  /** Muda o nome, a legenda e o grupo. Quem já a recebeu vê a mudança quando for mostrada. */
  async edit(
    campaignId: string,
    imageId: string,
    input: ImageDetails,
  ): Promise<Result<StoredImage, Issue>> {
    const details = checkDetails(input);
    if (!details.ok) return details;
    const image = await this.images.get(campaignId, imageId);
    if (!image) return invalid('Esta imagem não existe mais.');
    const { group: _group, ...rest } = image.meta;
    const meta: StoredImage = { ...rest, ...details.value };
    await this.images.save(campaignId, { meta, data: image.data });
    return ok(meta);
  }

  async delete(campaignId: string, imageId: string): Promise<void> {
    await this.images.delete(campaignId, imageId);
  }
}
