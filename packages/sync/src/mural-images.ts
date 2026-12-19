import { muralImages, type Mural, type MuralImage } from '@tabula/domain';
import { chunkImage, ImageAssembler } from './image-transfer';
import { encodeImagePart, encodeImageRequest } from './protocol';

/** Onde este aparelho guarda as imagens do mural. */
export interface MuralImageStore {
  read: (hash: string) => Promise<Uint8Array | undefined>;
  save: (image: MuralImage, data: Uint8Array) => Promise<void>;
}

/** Quantas vezes um participante pode pedir a mesma imagem numa conexão. */
const MAX_REQUESTS = 3;

/**
 * Imagens dos cartões do mural entre dois aparelhos, igual dos dois lados: quem recebe um cartão
 * pede a imagem a quem o mandou, e só saem as que estão no mural. Um pedido de imagem que ainda
 * está chegando aqui espera e é atendido quando ela chega.
 */
export class MuralImages {
  private readonly here = new Set<string>();
  /** Imagens chegando, por participante e hash. */
  private readonly receiving = new Map<
    string,
    Map<string, { image: MuralImage; assembler: ImageAssembler }>
  >();
  private readonly requests = new Map<string, Map<string, number>>();
  private readonly waiting = new Map<string, Set<string>>();

  constructor(
    private readonly store: MuralImageStore,
    private readonly mural: () => Mural,
    private readonly send: (peerId: string, data: Uint8Array) => void,
  ) {}

  /** Pede ao participante as imagens do mural que faltam neste aparelho. */
  async want(peerId: string): Promise<void> {
    const coming = this.receiving.get(peerId) ?? new Map();
    this.receiving.set(peerId, coming);
    for (const image of muralImages(this.mural())) {
      if (this.here.has(image.hash) || coming.has(image.hash)) continue;
      coming.set(image.hash, { image, assembler: new ImageAssembler(image) });
      if (await this.store.read(image.hash)) {
        this.here.add(image.hash);
        coming.delete(image.hash);
      } else if (this.receiving.get(peerId) === coming) {
        this.send(peerId, encodeImageRequest(image.hash));
      }
    }
  }

  /** Saíram cartões: uma imagem que ninguém usa mais pode ter sido apagada daqui. */
  prune(): void {
    const used = new Set(muralImages(this.mural()).map(({ hash }) => hash));
    for (const hash of this.here) if (!used.has(hash)) this.here.delete(hash);
  }

  /** O participante pediu uma imagem. */
  async asked(peerId: string, hash: string): Promise<void> {
    if (!muralImages(this.mural()).some((image) => image.hash === hash)) return;
    const counts = this.requests.get(peerId) ?? new Map<string, number>();
    const count = (counts.get(hash) ?? 0) + 1;
    if (count > MAX_REQUESTS) return;
    this.requests.set(peerId, counts.set(hash, count));
    const data = await this.store.read(hash);
    if (data) this.deliver(peerId, hash, data);
    else this.waiting.set(hash, (this.waiting.get(hash) ?? new Set()).add(peerId));
  }

  /** Chegou uma parte de uma imagem pedida com `want`. */
  async part(
    peerId: string,
    { hash, index, total, data }: { hash: string; index: number; total: number; data: Uint8Array },
  ): Promise<void> {
    const coming = this.receiving.get(peerId);
    const entry = coming?.get(hash);
    const complete = entry?.assembler.add(hash, index, total, data);
    if (!entry || !complete) return;
    coming?.delete(hash);
    const used = muralImages(this.mural()).some((image) => image.hash === hash);
    if (!used || this.here.has(hash)) return;
    this.here.add(hash);
    await this.store.save(entry.image, complete);
    for (const peer of this.waiting.get(hash) ?? []) this.deliver(peer, hash, complete);
    this.waiting.delete(hash);
  }

  /** A conexão caiu: o que faltava é pedido de novo na próxima. */
  forget(peerId: string): void {
    this.receiving.delete(peerId);
    this.requests.delete(peerId);
    for (const peers of this.waiting.values()) peers.delete(peerId);
  }

  private deliver(peerId: string, hash: string, data: Uint8Array): void {
    const parts = chunkImage(data);
    parts.forEach((part, index) =>
      this.send(peerId, encodeImagePart(hash, index, parts.length, part)),
    );
  }
}
