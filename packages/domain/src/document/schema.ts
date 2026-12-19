import { z } from 'zod';
import { IdSchema, LabelSchema, TimestampSchema } from '../schema/primitives';

/** Modelos prontos de documento da campanha. */
export const DOCUMENT_TEMPLATES = [
  'pergaminho',
  'carta',
  'jornal',
  'policial',
  'email',
  'celular',
] as const;
export type DocumentTemplate = (typeof DOCUMENT_TEMPLATES)[number];

export const DocumentTemplateSchema = z.enum(DOCUMENT_TEMPLATES);

/** Tamanho máximo do texto de um documento (cabe com folga numa mensagem da sessão). */
export const DOCUMENT_BODY_LIMIT = 20_000;
/** Quantos documentos compartilhados o Mestre mantém em sincronia com cada jogador. */
export const DOCUMENT_SHARED_LIMIT = 200;

/**
 * Campos extras opcionais conforme o modelo (ex.: nome do jornal, carimbo da ficha policial,
 * remetente e destinatário do e-mail). Ficam guardados mesmo ao trocar de modelo.
 */
export const DocumentMetaSchema = z.object({
  /** Nome da publicação (jornal). */
  publication: z.string().trim().max(80).optional(),
  /** Data, edição ou horário (jornal, carta, policial, e-mail). */
  date: z.string().trim().max(80).optional(),
  /** Carimbo (ficha policial, ex.: "SIGILOSO"). */
  stamp: z.string().trim().max(30).optional(),
  /** Remetente ou responsável (e-mail, carta, policial). */
  from: z.string().trim().max(100).optional(),
  /** Destinatário ou número do caso (e-mail, carta, policial). */
  to: z.string().trim().max(100).optional(),
});
export type DocumentMeta = z.infer<typeof DocumentMetaSchema>;

/**
 * O que viaja pela sessão ao vivo quando o Mestre manda um documento: só texto e modelo
 * (leve, sem imagem) e sem a lista de quem mais recebeu.
 */
export const SharedDocumentSchema = z.object({
  id: IdSchema,
  template: DocumentTemplateSchema,
  title: LabelSchema,
  body: z.string().max(DOCUMENT_BODY_LIMIT),
  meta: DocumentMetaSchema.optional(),
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
});
export type SharedDocument = z.infer<typeof SharedDocumentSchema>;

/**
 * Quem pode ver um documento do Mestre:
 * - `'ninguem'`: rascunho guardado só no aparelho do Mestre;
 * - `'todos'`: toda a mesa;
 * - `string[]`: apenas os jogadores cujos IDs estão na lista.
 */
export const DocumentAudienceSchema = z.union([
  z.literal('ninguem'),
  z.literal('todos'),
  z.array(IdSchema).max(64),
]);
export type DocumentAudience = z.infer<typeof DocumentAudienceSchema>;

/**
 * Documento guardado na campanha: do Mestre (`mestre`, no Acervo) ou recebido pelo jogador
 * (`recebido`, para reler mesmo fora da sessão).
 */
export const StoredDocumentSchema = SharedDocumentSchema.extend({
  origin: z.enum(['mestre', 'recebido']),
  audience: DocumentAudienceSchema.optional(),
  sentAt: TimestampSchema.optional(),
});
export type StoredDocument = z.infer<typeof StoredDocumentSchema>;

/** Se o documento está compartilhado com pelo menos alguém. */
export function isDocumentShared(doc: Pick<StoredDocument, 'audience'>): boolean {
  if (doc.audience === 'todos') return true;
  return Array.isArray(doc.audience) && doc.audience.length > 0;
}

/** Se um jogador específico (`userId`) pode ver este documento. */
export function canSeeDocument(doc: Pick<StoredDocument, 'audience'>, userId: string): boolean {
  if (doc.audience === 'todos') return true;
  return Array.isArray(doc.audience) && doc.audience.includes(userId);
}

/** Junta um novo destino (`'todos'` ou um jogador) à audiência atual do documento. */
export function addDocumentRecipient(
  current: DocumentAudience | undefined,
  target: 'todos' | string,
): DocumentAudience {
  if (target === 'todos' || current === 'todos') return 'todos';
  const existing = Array.isArray(current) ? current : [];
  return existing.includes(target) ? existing : [...existing, target];
}

/** Remove campos privados do Mestre antes de enviar o documento pela sessão. */
export function toSharedDocument(doc: StoredDocument): SharedDocument {
  return {
    id: doc.id,
    template: doc.template,
    title: doc.title,
    body: doc.body,
    ...(doc.meta ? { meta: doc.meta } : {}),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/** Da alteração mais recente para a mais antiga. */
export const newestDocumentsFirst = <
  T extends Pick<SharedDocument, 'id' | 'createdAt' | 'updatedAt'>,
>(
  docs: readonly T[],
): T[] =>
  [...docs].sort(
    (a, b) => b.updatedAt - a.updatedAt || b.createdAt - a.createdAt || a.id.localeCompare(b.id),
  );

/** Documentos visíveis a um jogador, mais recentes primeiro, até o limite da sessão. */
export const documentsForPlayer = (
  docs: readonly StoredDocument[],
  userId: string,
): StoredDocument[] =>
  newestDocumentsFirst(docs.filter((doc) => canSeeDocument(doc, userId))).slice(
    0,
    DOCUMENT_SHARED_LIMIT,
  );
