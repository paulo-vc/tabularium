import {
  IdSchema,
  RollEntrySchema,
  RollRequestSchema,
  RollSealSchema,
  type RollEntry,
  type RollRequest,
  type RollSeal,
} from '@tabula/domain';
import { SEAL_LIMIT, SealOpeningSchema, type SealOpening } from '@tabula/sync';
import { z } from 'zod';

/** Rolagem pedida, como o Mestre a vê: com a DT (que só ele sabe) e as respostas. */
export interface GmRequest {
  request: RollRequest;
  /** Dificuldade: só o Mestre vê, e compara com os resultados revelados. */
  dc?: number | undefined;
  /** O Mestre rola junto (uma disputa). */
  gm: boolean;
  /** No sistema, o menor resultado é o melhor (passar é ficar na DT ou abaixo). */
  lowerIsBetter?: boolean | undefined;
  /** A rolagem do Mestre no pedido lacrado, guardada até a revelação. */
  gmEntry?: RollEntry | undefined;
  /** Rolagens que já estão à vista (reveladas, ou de um pedido não lacrado), por quem rolou. */
  answers: RollEntry[];
}

/** Dados lacrados do lado do Mestre. */
export interface GmSeals {
  /** As rolagens dos jogadores viram lacres. */
  mode: boolean;
  /** A rolagem pedida agora (uma por vez), ou `null`. */
  request: GmRequest | null;
  /** Lacres ainda fechados, do mais antigo ao mais novo. */
  open: RollSeal[];
  /** Lacres que o Mestre mandou revelar e esperam quem rolou. */
  revealing: string[];
}

/** Dados lacrados do lado do jogador. */
export interface PlayerSeals {
  mode: boolean;
  /** O pedido do Mestre a este jogador, e se ele já rolou. */
  request: { request: RollRequest; answered: boolean } | null;
  /** Lacres dos outros jogadores (sem resultado). */
  table: RollSeal[];
  /** As rolagens lacradas deste jogador: só ele vê o resultado, até o Mestre revelar. */
  mine: RollEntry[];
}

export const NO_GM_SEALS: GmSeals = { mode: false, request: null, open: [], revealing: [] };
export const NO_PLAYER_SEALS: PlayerSeals = { mode: false, request: null, table: [], mine: [] };

/** Onde o Mestre guarda os lacres (o modo, o pedido e os lacres fechados). */
export const GM_SEALS_KEY = 'lacres';
/** Onde o jogador guarda as próprias rolagens lacradas (e o que abre cada lacre). */
export const playerSealsKey = (sheetId: string) => `lacres:${sheetId}`;

const GmRequestSchema = z.object({
  request: RollRequestSchema,
  dc: z.number().int().min(-999).max(999).optional(),
  gm: z.boolean(),
  lowerIsBetter: z.boolean().optional(),
  gmEntry: RollEntrySchema.optional(),
  answers: z.array(RollEntrySchema).max(64),
});

const GmStoreSchema = z.object({
  mode: z.boolean(),
  request: GmRequestSchema.nullable(),
  seals: z.array(RollSealSchema).max(SEAL_LIMIT),
  revealing: z.array(IdSchema).max(SEAL_LIMIT),
});

const MineSchema = z.object({
  mine: z
    .array(z.object({ entry: RollEntrySchema, seal: RollSealSchema, opening: SealOpeningSchema }))
    .max(SEAL_LIMIT),
});

export interface StoredMine {
  entry: RollEntry;
  seal: RollSeal;
  opening: SealOpening;
}

const decode = (bytes: Uint8Array | undefined): unknown => {
  if (!bytes) return undefined;
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return undefined;
  }
};
const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

export function readGmSeals(bytes: Uint8Array | undefined): GmSeals {
  const parsed = GmStoreSchema.safeParse(decode(bytes));
  if (!parsed.success) return NO_GM_SEALS;
  const { mode, request, seals, revealing } = parsed.data;
  return { mode, request, open: seals, revealing };
}

export function writeGmSeals(seals: GmSeals): Uint8Array {
  return encode({
    mode: seals.mode,
    request: seals.request,
    seals: seals.open,
    revealing: seals.revealing,
  });
}

export function readMine(bytes: Uint8Array | undefined): StoredMine[] {
  const parsed = MineSchema.safeParse(decode(bytes));
  return parsed.success ? parsed.data.mine : [];
}

export function writeMine(mine: readonly StoredMine[]): Uint8Array {
  return encode({ mine });
}
