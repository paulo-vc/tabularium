import { z } from 'zod';
import { CutsceneSchema } from '../cutscene/schema';
import { DocumentContentSchema } from '../document/schema';
import { IdSchema, LabelSchema, TimestampSchema } from '../schema/primitives';
import { STORY_CANVAS_REACH } from '../story/schema';

/** Quantos cartões cabem no mural. */
export const MURAL_CARD_LIMIT = 300;
/** Quantos deles podem ter imagem: cada aparelho da mesa guarda todas. */
export const MURAL_IMAGE_LIMIT = 100;
export const MURAL_THREAD_LIMIT = 1000;
/** Quantos cartões tirados o mural lembra, para não voltarem da cópia de quem estava fora. */
export const MURAL_REMOVED_LIMIT = 2000;
/** Tamanho máximo do texto de um cartão. */
export const MURAL_TEXT_LIMIT = 2000;
/** Imagens do mural são menores que as da cutscene. */
export const MURAL_IMAGE_SIDE = 1200;
export const MURAL_IMAGE_BYTES = 500 * 1024;

export const MURAL_KINDS = ['pista', 'pessoa', 'imagem', 'documento'] as const;
export type MuralKind = (typeof MURAL_KINDS)[number];

const CoordinateSchema = z.number().int().min(-STORY_CANVAS_REACH).max(STORY_CANVAS_REACH);

/** Os dados da imagem de um cartão: o conteúdo viaja à parte, conferido pelo hash. */
export const MuralImageSchema = CutsceneSchema.pick({
  hash: true,
  mime: true,
  width: true,
  height: true,
}).extend({ size: z.number().int().min(1).max(MURAL_IMAGE_BYTES) });
export type MuralImage = z.infer<typeof MuralImageSchema>;

/**
 * Cartão do mural. O conteúdo e o lugar têm horários separados: quem arrasta e quem escreve ao
 * mesmo tempo não desfazem um ao outro.
 */
export const MuralCardSchema = z.object({
  id: IdSchema,
  kind: z.enum(MURAL_KINDS),
  title: LabelSchema,
  text: z.string().max(MURAL_TEXT_LIMIT),
  image: MuralImageSchema.optional(),
  document: DocumentContentSchema.optional(),
  /** A anotação ou o documento de onde veio: fixar de novo muda este cartão. */
  source: IdSchema.optional(),
  /** Quem colocou. */
  author: z.object({ id: IdSchema, name: LabelSchema }),
  createdAt: TimestampSchema,
  /** Última mudança do conteúdo. */
  editedAt: TimestampSchema,
  /** Canto superior esquerdo. */
  spot: z.object({ x: CoordinateSchema, y: CoordinateSchema }),
  movedAt: TimestampSchema,
});
export type MuralCard = z.infer<typeof MuralCardSchema>;

/** O fio entre dois cartões, um por par (`a` antes de `b`). */
export const MuralThreadSchema = z
  .object({
    a: IdSchema,
    b: IdSchema,
    label: z.string().trim().min(1).max(60).optional(),
    at: TimestampSchema,
    /** Cortado: fica guardado para não voltar da cópia de quem estava fora. */
    cut: z.literal(true).optional(),
  })
  .refine(({ a, b }) => a < b, 'Par fora de ordem');
export type MuralThread = z.infer<typeof MuralThreadSchema>;

/** Mural de investigação da campanha: cada aparelho tem uma cópia, e as cópias se juntam. */
export const MuralSchema = z.object({
  cards: z.array(MuralCardSchema).max(MURAL_CARD_LIMIT),
  threads: z.array(MuralThreadSchema).max(MURAL_THREAD_LIMIT),
  /** Cartões tirados, do mais antigo ao mais novo. Tirar é definitivo. */
  removed: z.array(IdSchema).max(MURAL_REMOVED_LIMIT),
});
export type Mural = z.infer<typeof MuralSchema>;

export const EMPTY_MURAL: Mural = { cards: [], threads: [], removed: [] };

/** Só quem colocou o cartão e o Mestre mudam o texto ou o tiram. Arrastar e ligar, todos. */
export const canEditMuralCard = (
  card: Pick<MuralCard, 'author'>,
  userId: string,
  gmId: string,
): boolean => userId === gmId || card.author.id === userId;
