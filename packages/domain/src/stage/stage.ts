import { z } from 'zod';
import { WOUND_CONDITIONS } from '../bestiary/schema';
import { COMBATANT_LIMIT } from '../initiative/tracker';
import { embeddedImageSchema } from '../image/embedded';
import { IdSchema, LabelSchema } from '../schema/primitives';

/*
 * O palco: o combate visto de lado, em sistemas que lutam em duas fileiras, com lugares fixos. Quem
 * o arruma é o Mestre. Os jogadores recebem os números dos personagens e, das criaturas, só o
 * estado aproximado.
 */

/** Lugares de cada lado. O 1 é o da frente. */
export const STAGE_PLACES = 4;

const PlaceSchema = z.number().int().min(1).max(STAGE_PLACES);
const AmountSchema = z.number().int().min(0).max(999);
const MoveSchema = z.string().max(60);
const MeterSchema = z.object({ value: AmountSchema, max: AmountSchema });

const StageFigureSchema = z.object({
  id: IdSchema,
  name: LabelSchema,
  /** 0: o lado dos personagens. */
  side: z.union([z.literal(0), z.literal(1)]),
  /** Ausente: está na reserva, fora dos lugares. */
  place: PlaceSchema.optional(),
  /** A silhueta, pelo nome que o sistema dá a ela, e a cor. */
  icon: z.string().max(40),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  /** A imagem olha para o outro lado. */
  flipped: z.boolean().optional(),
  /** O ajuste do Mestre, em centésimos: o tamanho dela e quanto ela sobe do chão. */
  scale: z.number().int().min(50).max(200).optional(),
  lift: z.number().int().min(0).max(50).optional(),
  /** Do jogador: assim ele reconhece o personagem dele. */
  sheetId: IdSchema.optional(),
  /** Só dos personagens. */
  stress: MeterSchema.optional(),
  armor: MeterSchema.optional(),
  points: MeterSchema.optional(),
  /** Das criaturas, no lugar do número. */
  condition: z.enum(WOUND_CONDITIONS).optional(),
  /** Sem proteção: o próximo golpe fere. */
  open: z.boolean().optional(),
  down: z.boolean().optional(),
  /** As condições de cada um, à vista da mesa. */
  marks: z.array(z.string().max(40)).max(20),
});
export type StageFigure = z.infer<typeof StageFigureSchema>;

export const StageSchema = z.object({
  /** 0: ainda não começou. */
  round: z.number().int().min(0).max(9999),
  activeId: IdSchema.nullable(),
  /** O cenário, pelo nome que o sistema dá a ele. */
  backdrop: z.string().max(40),
  /** Na ordem em que agem. */
  figures: z.array(StageFigureSchema).max(COMBATANT_LIMIT),
  /** O palco só representa: os números mudam à mão, e nada é rolado por ele. */
  manual: z.boolean().optional(),
  /** Os golpes que acertaram e esperam o jogador dizer onde recebe. */
  pending: z
    .array(
      z.object({
        id: IdSchema,
        /** Quem recebe: o `id` da figura. */
        to: IdSchema,
        from: z.string().max(80),
        move: z.string().max(60),
        damage: AmountSchema,
        /** As condições que vêm junto, pelo nome que o sistema dá a elas. */
        marks: z.array(z.string().max(40)).max(20),
      }),
    )
    .max(40)
    .optional(),
  /** O que acabou de acontecer. O número muda a cada golpe. */
  beat: z
    .object({
      n: z.number().int().min(0),
      from: IdSchema.optional(),
      to: IdSchema.optional(),
      text: z.string().max(60),
      /** O golpe usado. */
      move: z.string().max(60).optional(),
      kind: z.enum(['dano', 'protecao', 'cura', 'nada']),
    })
    .optional(),
});
export type Stage = z.infer<typeof StageSchema>;

/** A imagem do cenário. As das figuras vão pelo `id` de cada uma. */
export const BACKDROP_PICTURE = 'cenario';
/** As imagens do palco vão uma a uma, e só quando mudam. */
export const StagePictureSchema = z.object({
  id: IdSchema,
  src: embeddedImageSchema({ maxChars: 300_000, maxSide: 4096 }).shape.src.nullable(),
});
export type StagePicture = z.infer<typeof StagePictureSchema>;

/** O que um jogador faz com o personagem dele no palco. */
export const StageActionSchema = z.discriminatedUnion('kind', [
  /** Põe o personagem dele na cena. */
  z.object({ kind: z.literal('entrar') }),
  z.object({ kind: z.literal('sair') }),
  /** Já recebeu, na ficha dele, o golpe que esperava. */
  z.object({ kind: z.literal('receber'), hit: IdSchema }),
  z.object({ kind: z.literal('mover'), place: PlaceSchema }),
  z.object({
    kind: z.literal('ferir'),
    to: IdSchema,
    /** Quanto tira da proteção e quanto causa de dano. */
    armor: AmountSchema,
    damage: AmountSchema,
    /** O golpe ou a habilidade usada. */
    move: MoveSchema.optional(),
    /** O dano entra mesmo com proteção. */
    direct: z.boolean().optional(),
    /** Abre mão da própria proteção para derrubar a do alvo. */
    ram: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal('curar'),
    to: z.array(IdSchema).min(1).max(COMBATANT_LIMIT),
    amount: AmountSchema,
    move: MoveSchema,
  }),
  /** Põe ou tira uma condição, pelo nome que o sistema dá a ela. */
  z.object({
    kind: z.literal('marcar'),
    to: IdSchema,
    mark: z.string().max(40),
    on: z.boolean(),
    move: MoveSchema,
  }),
  /** Dá proteção a mais até o fim da cena. */
  z.object({
    kind: z.literal('proteger'),
    to: IdSchema,
    armor: AmountSchema,
    move: MoveSchema,
  }),
  /** Só aparece no palco: o efeito é de quem recebe. */
  z.object({
    kind: z.literal('apoiar'),
    to: IdSchema,
    text: z.string().max(60),
    move: MoveSchema,
  }),
]);
export type StageAction = z.infer<typeof StageActionSchema>;
