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

/** Quantas letras cabem em cada detalhe do documento. */
export const DOCUMENT_META_LIMITS = {
  publication: 80,
  date: 80,
  stamp: 30,
  from: 100,
  to: 100,
  caseNumber: 60,
} as const;
export type DocumentMetaKey = keyof typeof DOCUMENT_META_LIMITS;

/**
 * Os detalhes de cada modelo (o nome do jornal, o carimbo, quem assina). Ficam guardados ao
 * trocar de modelo; um que ficou vazio não aparece no documento.
 */
export const DocumentMetaSchema = z.object({
  /** Nome do jornal. */
  publication: z.string().trim().max(DOCUMENT_META_LIMITS.publication).optional(),
  /** Data, edição ou hora. */
  date: z.string().trim().max(DOCUMENT_META_LIMITS.date).optional(),
  /** Carimbo da ficha policial. */
  stamp: z.string().trim().max(DOCUMENT_META_LIMITS.stamp).optional(),
  /** Quem assina, manda ou responde pelo documento. */
  from: z.string().trim().max(DOCUMENT_META_LIMITS.from).optional(),
  /** Para quem é. */
  to: z.string().trim().max(DOCUMENT_META_LIMITS.to).optional(),
  /** Número do caso, na ficha policial. */
  caseNumber: z.string().trim().max(DOCUMENT_META_LIMITS.caseNumber).optional(),
});
export type DocumentMeta = z.infer<typeof DocumentMetaSchema>;

/** O que se escreve num documento. */
export const DocumentContentSchema = z.object({
  template: DocumentTemplateSchema,
  title: LabelSchema,
  body: z.string().max(DOCUMENT_BODY_LIMIT),
  meta: DocumentMetaSchema.optional(),
});
export type DocumentContent = z.infer<typeof DocumentContentSchema>;

/**
 * O que viaja pela sessão ao vivo quando o Mestre manda um documento: só texto e modelo
 * (leve, sem imagem) e sem a lista de quem mais recebeu.
 */
export const SharedDocumentSchema = DocumentContentSchema.extend({
  id: IdSchema,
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
  /**
   * Como estava ao ser mandado, que é o que os jogadores veem. O Mestre continua escrevendo sem
   * que eles acompanhem; mandar de novo troca esta versão.
   */
  sent: DocumentContentSchema.optional(),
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

/** Só o que se escreve, sem os campos de quem guarda. */
export const documentContent = ({
  template,
  title,
  body,
  meta,
}: DocumentContent): DocumentContent => ({
  template,
  title,
  body,
  ...(meta ? { meta } : {}),
});

export function sameDocumentContent(a: DocumentContent, b: DocumentContent): boolean {
  const keys = Object.keys(DOCUMENT_META_LIMITS) as DocumentMetaKey[];
  return (
    a.template === b.template &&
    a.title === b.title &&
    a.body === b.body &&
    keys.every((key) => (a.meta?.[key] ?? '') === (b.meta?.[key] ?? ''))
  );
}

/** O Mestre mexeu no documento depois de mandar: os jogadores ainda veem o de antes. */
export const changedSinceSent = (doc: StoredDocument): boolean =>
  isDocumentShared(doc) && doc.sent !== undefined && !sameDocumentContent(doc, doc.sent);

/** O documento como os jogadores o veem: a versão mandada, sem os campos privados do Mestre. */
export function toSharedDocument(doc: StoredDocument): SharedDocument {
  return {
    ...documentContent(doc.sent ?? doc),
    id: doc.id,
    createdAt: doc.createdAt,
    updatedAt: doc.sentAt ?? doc.updatedAt,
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
): SharedDocument[] =>
  newestDocumentsFirst(
    docs.filter((doc) => canSeeDocument(doc, userId)).map(toSharedDocument),
  ).slice(0, DOCUMENT_SHARED_LIMIT);

// ---------- Conversa de celular ----------

/** Uma mensagem da conversa: `mine` é de quem tem o aparelho na mão (à direita). */
export interface ConversationMessage {
  text: string;
  mine: boolean;
}

/** As mensagens no texto do documento: uma por linha, com `>` nas de quem tem o aparelho. */
export const parseConversation = (body: string): ConversationMessage[] =>
  body.split(/\r?\n/).flatMap((line) => {
    const mine = /^\s*>/.test(line);
    const text = (mine ? line.replace(/^\s*>/, '') : line).trim();
    return text ? [{ text, mine }] : [];
  });

export const formatConversation = (messages: readonly ConversationMessage[]): string =>
  messages
    .map(({ text, mine }) => ({ text: text.replace(/\s+/g, ' ').trim(), mine }))
    .filter(({ text }) => text)
    .map(({ text, mine }) => (mine ? `> ${text}` : text.replace(/^>+\s*/, '')))
    .join('\n');
