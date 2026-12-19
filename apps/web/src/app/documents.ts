import {
  addDocumentRecipient,
  DOCUMENT_BODY_LIMIT,
  DocumentMetaSchema,
  DocumentTemplateSchema,
  err,
  newestDocumentsFirst,
  ok,
  type DocumentMeta,
  type DocumentRepository,
  type DocumentTemplate,
  type Issue,
  type Result,
  type StoredDocument,
} from '@tabula/domain';
import type { Clock, IdGenerator } from './sheets';

export interface DocumentDraft {
  template: DocumentTemplate;
  title: string;
  body: string;
  meta?: DocumentMeta;
}

const invalid = (message: string): Result<never, Issue> =>
  err({ code: 'documento-invalido', path: [], message });

function cleanMeta(meta: DocumentMeta | undefined): DocumentMeta | undefined {
  if (!meta) return undefined;
  const cleaned: DocumentMeta = {};
  if (meta.publication?.trim()) cleaned.publication = meta.publication.trim();
  if (meta.date?.trim()) cleaned.date = meta.date.trim();
  if (meta.stamp?.trim()) cleaned.stamp = meta.stamp.trim();
  if (meta.from?.trim()) cleaned.from = meta.from.trim();
  if (meta.to?.trim()) cleaned.to = meta.to.trim();
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function check(draft: DocumentDraft): Result<DocumentDraft, Issue> {
  const template = DocumentTemplateSchema.safeParse(draft.template);
  if (!template.success) return invalid('Modelo de documento inválido.');
  const title = draft.title.trim();
  if (!title) return invalid('Dê um título ao documento.');
  if (title.length > 100) return invalid('O título pode ter até 100 caracteres.');
  if (draft.body.length > DOCUMENT_BODY_LIMIT) {
    return invalid(
      `O texto pode ter até ${DOCUMENT_BODY_LIMIT.toLocaleString('pt-BR')} caracteres.`,
    );
  }
  const meta = cleanMeta(draft.meta);
  if (meta) {
    const parsedMeta = DocumentMetaSchema.safeParse(meta);
    if (!parsedMeta.success) {
      return invalid(parsedMeta.error.issues[0]?.message ?? 'Detalhes do documento inválidos.');
    }
  }
  return ok({ template: template.data, title, body: draft.body, ...(meta ? { meta } : {}) });
}

/**
 * Documentos da campanha (Acervo do Mestre e documentos recebidos pelo jogador). Com a
 * sessão aberta, os compartilhados seguem para quem tem permissão de vê-los sozinhos (o
 * `LiveSessionManager` acompanha o banco).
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

  get(campaignId: string, documentId: string): Promise<StoredDocument | undefined> {
    return this.documents.get(campaignId, documentId);
  }

  async create(campaignId: string, draft: DocumentDraft): Promise<Result<StoredDocument, Issue>> {
    const checked = check(draft);
    if (!checked.ok) return checked;
    const now = this.clock.now();
    const doc: StoredDocument = {
      id: this.ids.newId(),
      ...checked.value,
      origin: 'mestre',
      audience: 'ninguem',
      createdAt: now,
      updatedAt: now,
    };
    await this.documents.save(campaignId, doc);
    return ok(doc);
  }

  async update(
    campaignId: string,
    documentId: string,
    draft: DocumentDraft,
  ): Promise<Result<StoredDocument, Issue>> {
    const checked = check(draft);
    if (!checked.ok) return checked;
    const current = await this.documents.get(campaignId, documentId);
    if (!current) return invalid('Este documento não existe mais.');
    const doc: StoredDocument = {
      ...current,
      template: checked.value.template,
      title: checked.value.title,
      body: checked.value.body,
      updatedAt: Math.max(this.clock.now(), current.updatedAt + 1),
    };
    if (checked.value.meta) doc.meta = checked.value.meta;
    else delete doc.meta;
    await this.documents.save(campaignId, doc);
    return ok(doc);
  }

  /**
   * Registra que o documento foi enviado para todos ou para um jogador específico.
   * Quem já havia recebido continua tendo acesso; a nova audiência se soma à anterior.
   */
  async markSent(
    campaignId: string,
    documentId: string,
    target: 'todos' | string,
  ): Promise<Result<StoredDocument, Issue>> {
    const current = await this.documents.get(campaignId, documentId);
    if (!current) return invalid('Este documento não existe mais.');
    const now = Math.max(this.clock.now(), current.updatedAt + 1);
    const doc: StoredDocument = {
      ...current,
      audience: addDocumentRecipient(current.audience, target),
      sentAt: now,
      updatedAt: now,
    };
    await this.documents.save(campaignId, doc);
    return ok(doc);
  }

  /** Retira o documento da lista dos jogadores (volta a ficar só com o Mestre). */
  async unshare(campaignId: string, documentId: string): Promise<Result<StoredDocument, Issue>> {
    const current = await this.documents.get(campaignId, documentId);
    if (!current) return invalid('Este documento não existe mais.');
    const doc: StoredDocument = {
      ...current,
      audience: 'ninguem',
      updatedAt: Math.max(this.clock.now(), current.updatedAt + 1),
    };
    delete doc.sentAt;
    await this.documents.save(campaignId, doc);
    return ok(doc);
  }

  async delete(campaignId: string, documentId: string): Promise<void> {
    await this.documents.delete(campaignId, documentId);
  }
}
