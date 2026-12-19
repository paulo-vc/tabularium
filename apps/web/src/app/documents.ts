import {
  addDocumentRecipient,
  DOCUMENT_BODY_LIMIT,
  DOCUMENT_META_LIMITS,
  documentContent,
  err,
  newestDocumentsFirst,
  ok,
  sameDocumentContent,
  type DocumentContent,
  type DocumentMeta,
  type DocumentMetaKey,
  type DocumentRepository,
  type Issue,
  type Result,
  type StoredDocument,
} from '@tabula/domain';
import type { Clock, IdGenerator } from './sheets';

const TITLE_LIMIT = 100;

/** Só os detalhes preenchidos, no tamanho que cabe. */
function cleanMeta(meta: DocumentMeta | undefined): DocumentMeta | undefined {
  const cleaned: DocumentMeta = {};
  for (const key of Object.keys(DOCUMENT_META_LIMITS) as DocumentMetaKey[]) {
    const value = meta?.[key]?.trim().slice(0, DOCUMENT_META_LIMITS[key]).trim();
    if (value) cleaned[key] = value;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

/**
 * Documentos da campanha (Acervo do Mestre e documentos recebidos pelo jogador). Com a
 * sessão aberta, os compartilhados seguem sozinhos para quem pode vê-los (o
 * `LiveSessionManager` acompanha o banco), na versão em que foram mandados.
 */
export class DocumentService {
  constructor(
    private readonly documents: DocumentRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  /** Da alteração mais recente para a mais antiga. */
  async list(campaignId: string): Promise<StoredDocument[]> {
    return newestDocumentsFirst(await this.documents.list(campaignId));
  }

  /** Documento novo, só do Mestre. O título provisório é numerado se já existir ("Carta 2"). */
  async create(
    campaignId: string,
    draft: Pick<DocumentContent, 'template' | 'title'> & Partial<DocumentContent>,
  ): Promise<StoredDocument> {
    const taken = new Set((await this.documents.list(campaignId)).map((doc) => doc.title));
    let title = draft.title;
    for (let n = 2; taken.has(title); n++) title = `${draft.title} ${n}`;
    const now = this.clock.now();
    const meta = cleanMeta(draft.meta);
    const doc: StoredDocument = {
      id: this.ids.newId(),
      template: draft.template,
      title,
      body: draft.body ?? '',
      ...(meta ? { meta } : {}),
      origin: 'mestre',
      audience: 'ninguem',
      createdAt: now,
      updatedAt: now,
    };
    await this.documents.save(campaignId, doc);
    return doc;
  }

  /**
   * Guarda o que mudou. Os jogadores que já receberam continuam com a versão mandada. Um título
   * vazio é ignorado: fica o de antes.
   */
  async update(
    campaignId: string,
    documentId: string,
    changes: Partial<DocumentContent>,
  ): Promise<void> {
    await this.documents.change(campaignId, documentId, (current) => {
      const { meta: currentMeta, ...rest } = current;
      const meta = cleanMeta(changes.meta ?? currentMeta);
      const next: StoredDocument = {
        ...rest,
        template: changes.template ?? current.template,
        title: changes.title?.trim().slice(0, TITLE_LIMIT).trim() || current.title,
        body: (changes.body ?? current.body).slice(0, DOCUMENT_BODY_LIMIT),
        ...(meta ? { meta } : {}),
      };
      return sameDocumentContent(current, next)
        ? null
        : { ...next, updatedAt: this.after(current) };
    });
  }

  /**
   * Manda a versão de agora para todos ou para um jogador. Quem já tinha recebido continua
   * vendo, agora nesta versão.
   */
  async send(
    campaignId: string,
    documentId: string,
    target: 'todos' | string,
  ): Promise<Result<StoredDocument, Issue>> {
    const sent = await this.documents.change(campaignId, documentId, (current) => {
      const now = this.after(current);
      return {
        ...current,
        audience: addDocumentRecipient(current.audience, target),
        sent: documentContent(current),
        sentAt: now,
        updatedAt: now,
      };
    });
    return sent
      ? ok(sent)
      : err({
          code: 'documento-ausente',
          path: [],
          message: 'Este documento não existe mais.',
        });
  }

  /** Tira o documento dos jogadores: volta a ficar só com o Mestre. */
  async unshare(campaignId: string, documentId: string): Promise<void> {
    await this.documents.change(campaignId, documentId, (current) => {
      const next: StoredDocument = {
        ...current,
        audience: 'ninguem',
        updatedAt: this.after(current),
      };
      delete next.sent;
      delete next.sentAt;
      return next;
    });
  }

  async delete(campaignId: string, documentId: string): Promise<void> {
    await this.documents.delete(campaignId, documentId);
  }

  private after(doc: StoredDocument): number {
    return Math.max(this.clock.now(), doc.updatedAt + 1);
  }
}
