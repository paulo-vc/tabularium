import {
  CHAT_CATCH_UP,
  ChatMessageSchema,
  type ChatMessage,
  compileTemplate,
  CoverSchema,
  type Cover,
  MAX_TRACK_BYTES,
  MusicStateSchema,
  type MusicState,
  GmKeySchema,
  IdSchema,
  LabelSchema,
  LOG_CATCH_UP,
  PublicTrackerSchema,
  DuelActionSchema,
  DuelViewSchema,
  StageActionSchema,
  StagePictureSchema,
  StageSchema,
  TurnActionSchema,
  CutsceneSchema,
  IMAGE_CHUNK_BYTES,
  ImageHashSchema,
  MAX_IMAGE_CHUNKS,
  type Cutscene,
  JOURNAL_SHARED_LIMIT,
  JournalEntrySchema,
  type JournalEntry,
  DOCUMENT_SHARED_LIMIT,
  SharedDocumentSchema,
  type SharedDocument,
  MuralSchema,
  ShipSchema,
  WorldCalendarSchema,
  type WorldCalendar,
  type Mural,
  type Ship,
  type PublicTracker,
  type DuelAction,
  type DuelView,
  type Stage,
  type StageAction,
  type StagePicture,
  type TurnAction,
  RollEntrySchema,
  type RollEntry,
  RollRequestSchema,
  type RollRequest,
  RollSealSchema,
  type RollSeal,
  SystemTemplateSchema,
  type SystemTemplate,
  CharacterSheetSchema,
  type CharacterSheet,
  LIMITS,
  SESSION_DATE_LIMIT,
  SessionDatesSchema,
  type SessionDates,
  SessionReplySchema,
  type SessionReply,
} from '@tabula/domain';
import * as decoding from 'lib0/decoding';
import * as encoding from 'lib0/encoding';
import { z } from 'zod';
import { SealOpeningSchema, type SealOpening } from './seal';
import { SealedWhisperSchema, WhisperKeySchema, type SealedWhisper } from './whisper';

/**
 * Protocolo da sessão (binário, com lib0):
 *
 *   HELLO   [0][json]                 apresentação (papel, usuário, ficha)
 *   SYNC    [1][sheetId][y-protocols] sincronização Yjs de UMA ficha
 *   REJECT  [2][json]                 o Mestre recusou o jogador (motivo)
 *   TEMPLATE_REQUEST [3][json]        pede o sistema da campanha ao Mestre
 *   TEMPLATE         [4][json]        o sistema (validado como um arquivo importado)
 *   LOG              [5][json]        rolagens do registro da sessão
 *   TURN             [6][json]        ordem de turno do combate (versão pública), ou nenhuma
 *   BYE              [7]              saí da sessão (a conexão pode continuar aberta)
 *   JOURNAL_PUT      [8][json]        entrada do diário compartilhada pelo Mestre
 *   JOURNAL_KEEP     [9][json]        entradas que continuam compartilhadas (apaga as outras)
 *   CUTSCENE         [10][json]       imagem que o Mestre mostra à mesa (ou nenhuma)
 *   IMAGE_REQUEST    [11][json]       o jogador pede a imagem que não tem
 *   IMAGE_PART       [12][hash][i][n][bytes]  uma parte da imagem (até 256 KB)
 *   CHAT             [13][json]       mensagens do chat (o Mestre repassa; sussurros só a quem recebe)
 *   COVER            [14][json]       capa da campanha (ou nenhuma), enviada pelo Mestre
 *   MUSIC            [15][json]       o que toca na mesa (trilha, tocando, repetir, ponto) ou nada
 *   TRACK_REQUEST    [16][json]       o jogador pede a trilha que não tem
 *   TRACK_PART       [17][hash][i][n][bytes]  uma parte da trilha (até 256 KB)
 *   WHISPER_PEERS    [18][json]       jogadores online e as chaves de sussurro deles (do Mestre)
 *   WHISPER          [19][json]       sussurro entre jogadores, cifrado (o Mestre só repassa)
 *   SEAL             [20][json]       dados lacrados: modo da mesa, pedido de rolagem, lacres,
 *                                     pedido de revelação e abertura (ver `SealMessage`)
 *   DOCUMENT_PUT     [21][json]       documento enviado pelo Mestre (com `present` se abre na tela)
 *   DOCUMENT_KEEP    [22][json]       documentos que este jogador continua vendo (apaga os outros)
 *   MURAL            [23][json]       o que mudou no mural, nos dois sentidos (ver `encodeMural`). As
 *                                     imagens dele vão por IMAGE_REQUEST e IMAGE_PART, também nos dois
 *   SHIP             [24][json]       o que mudou no navio do bando, nos dois sentidos
 *   OFFER            [25][json]       fichas que o Mestre coloca na mesa para os jogadores
 *                                     (ver `OfferMessageSchema`)
 *   DATES           [26][json]        sessões marcadas, enviadas pelo Mestre
 *   REPLIES         [27][json]        se o jogador vai às sessões marcadas
 *   WORLD           [28][json]        calendário do mundo, só com o que a mesa vê (ou nenhum)
 *   ACTION          [29][json]        no combate, o que o jogador gastou no turno, ou que ele terminou
 *   DUEL            [30][json]        o duelo de cartas como este jogador o vê (ou nenhum)
 *   DUEL_ACTION     [31][json]        o que o jogador faz no duelo, ou que ele quer um
 *   STAGE           [32][json]        o palco do combate, com o que a mesa pode ver (ou nenhum)
 *   STAGE_PICTURE   [33][json]        a imagem de uma figura do palco, ou que ela não tem mais
 *   STAGE_ACTION    [34][json]        o que o jogador faz com o personagem dele no palco
 *
 * Topologia em estrela: jogadores só conversam com o Mestre; cada ficha é um documento
 * separado, sincronizado apenas entre o dono e o Mestre (jogadores não recebem as fichas
 * uns dos outros).
 */
export const PROTOCOL_VERSION = 1;

/** Mensagens maiores são descartadas (proteção contra participantes maliciosos). */
export const MAX_MESSAGE_BYTES = 512 * 1024;

const MessageType = {
  Hello: 0,
  Sync: 1,
  Reject: 2,
  TemplateRequest: 3,
  Template: 4,
  Log: 5,
  Turn: 6,
  Bye: 7,
  JournalPut: 8,
  JournalKeep: 9,
  Cutscene: 10,
  ImageRequest: 11,
  ImagePart: 12,
  Chat: 13,
  Cover: 14,
  Music: 15,
  TrackRequest: 16,
  TrackPart: 17,
  WhisperPeers: 18,
  Whisper: 19,
  Seal: 20,
  DocumentPut: 21,
  DocumentKeep: 22,
  Mural: 23,
  Ship: 24,
  Offer: 25,
  Dates: 26,
  Replies: 27,
  World: 28,
  Action: 29,
  Duel: 30,
  DuelAction: 31,
  Stage: 32,
  StagePicture: 33,
  StageAction: 34,
} as const;

const base = {
  protocol: z.literal(PROTOCOL_VERSION),
  campaignId: IdSchema,
  userId: IdSchema,
  displayName: LabelSchema,
};

/** Desafio do jogador (128 bits, base64url) e prova do Mestre (assinatura Ed25519). */
const ChallengeSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
const ProofSchema = z.string().regex(/^[A-Za-z0-9_-]{86}$/);

/**
 * Identidade do Mestre: o jogador manda um `challenge` aleatório; o Mestre responde com a
 * chave pública (`gmKey`) e a assinatura do desafio (`proof`). Do lado do Mestre, os dois só
 * vêm na resposta a um desafio (o HELLO de quando alguém entra na sala ainda não tem um); o
 * jogador só aceita o Mestre que prova.
 */
export const HelloSchema = z.discriminatedUnion('role', [
  z.object({
    ...base,
    role: z.literal('mestre'),
    gmKey: GmKeySchema.optional(),
    proof: ProofSchema.optional(),
  }),
  z.object({
    ...base,
    role: z.literal('jogador'),
    sheetId: IdSchema,
    templateId: IdSchema,
    challenge: ChallengeSchema,
    /** Chave pública para sussurros entre jogadores. */
    whisperKey: WhisperKeySchema,
  }),
]);
export type Hello = z.infer<typeof HelloSchema>;

export const RejectSchema = z.object({
  code: z.enum([
    'sistema-diferente',
    'ficha-de-outro',
    'campanha-diferente',
    'sala-cheia',
    'versao-incompativel',
  ]),
  message: z.string().max(500),
});
export type Reject = z.infer<typeof RejectSchema>;

export type IncomingMessage =
  | { type: 'hello'; hello: Hello }
  | { type: 'sync'; sheetId: string; decoder: decoding.Decoder }
  | { type: 'reject'; reject: Reject }
  | { type: 'template-request'; request: TemplateRequest }
  | { type: 'template'; template: SystemTemplate }
  | { type: 'log'; entries: RollEntry[] }
  | { type: 'turn'; tracker: PublicTracker | null }
  | { type: 'action'; action: TurnAction }
  | { type: 'duel'; duel: DuelView | null }
  | { type: 'duel-action'; action: DuelAction }
  | { type: 'stage'; stage: Stage | null }
  | { type: 'stage-picture'; picture: StagePicture }
  | { type: 'stage-action'; action: StageAction }
  | { type: 'bye' }
  | { type: 'journal-put'; entry: JournalEntry }
  | { type: 'journal-keep'; ids: string[] }
  | { type: 'cutscene'; cutscene: Cutscene | null }
  | { type: 'image-request'; hash: string }
  | { type: 'image-part'; hash: string; index: number; total: number; data: Uint8Array }
  | { type: 'chat'; messages: ChatMessage[] }
  | { type: 'cover'; cover: Cover | null }
  | { type: 'music'; music: MusicState | null }
  | { type: 'track-request'; hash: string }
  | { type: 'track-part'; hash: string; index: number; total: number; data: Uint8Array }
  | { type: 'whisper-peers'; peers: WhisperPeer[] }
  | { type: 'whisper'; whisper: SealedWhisper }
  | { type: 'seal'; seal: SealMessage }
  | { type: 'document-put'; document: SharedDocument; present: boolean }
  | { type: 'document-keep'; ids: string[] }
  | { type: 'mural'; changes: Mural; done: boolean }
  | { type: 'ship'; changes: Ship; done: boolean }
  | { type: 'offer'; offer: OfferMessage }
  | { type: 'dates'; dates: SessionDates }
  | { type: 'world'; calendar: WorldCalendar | null }
  | { type: 'replies'; replies: SessionReply[] };

/** Quantos lacres abertos a mesa guarda (os mais antigos saem). */
export const SEAL_LIMIT = 100;

/**
 * Dados lacrados (mensagem 20). Do Mestre: `modo` (as rolagens dos jogadores viram lacres),
 * `pedido` e `fim-pedido` (rolagem pedida), `lacres` (os lacres da mesa) e `revelar` (a quem
 * rolou: mande a abertura). Do jogador: `lacres` (o próprio, ao rolar) e `abrir`. Versões
 * antigas ignoram a mensagem: um jogador da 1.1 rola às claras.
 */
export const SealMessageSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('modo'), on: z.boolean() }),
  z.object({ kind: z.literal('pedido'), request: RollRequestSchema }),
  z.object({ kind: z.literal('fim-pedido'), id: IdSchema }),
  z.object({ kind: z.literal('lacres'), seals: z.array(RollSealSchema).min(1).max(SEAL_LIMIT) }),
  z.object({ kind: z.literal('revelar'), ids: z.array(IdSchema).min(1).max(SEAL_LIMIT) }),
  z.object({
    kind: z.literal('abrir'),
    openings: z.array(SealOpeningSchema).min(1).max(SEAL_LIMIT),
  }),
]);
export type SealMessage = z.infer<typeof SealMessageSchema>;
export type { RollRequest, RollSeal, SealOpening };

export function encodeSeal(message: SealMessage): Uint8Array {
  return encodeJson(MessageType.Seal, message);
}

/** Outro jogador online a quem dá para sussurrar. */
export const WhisperPeerSchema = z.object({
  userId: IdSchema,
  displayName: LabelSchema,
  key: WhisperKeySchema,
});
export type WhisperPeer = z.infer<typeof WhisperPeerSchema>;

const WhisperPeersSchema = z.object({ peers: z.array(WhisperPeerSchema).max(64) });

export function encodeWhisperPeers(peers: readonly WhisperPeer[]): Uint8Array {
  return encodeJson(MessageType.WhisperPeers, { peers });
}

export function encodeWhisper(whisper: SealedWhisper): Uint8Array {
  return encodeJson(MessageType.Whisper, whisper);
}

const LogSchema = z.object({ entries: z.array(RollEntrySchema).min(1).max(LOG_CATCH_UP) });

export function encodeLog(entries: RollEntry[]): Uint8Array {
  return encodeJson(MessageType.Log, { entries });
}

const ChatSchema = z.object({ messages: z.array(ChatMessageSchema).min(1).max(CHAT_CATCH_UP) });

const CoverMessageSchema = z.object({ cover: CoverSchema.nullable() });
const MusicMessageSchema = z.object({ music: MusicStateSchema.nullable() });
/** Partes de uma trilha: até 8 MB em partes de 256 KB. */
export const MAX_TRACK_CHUNKS = Math.ceil(MAX_TRACK_BYTES / IMAGE_CHUNK_BYTES);

export function encodeMusic(music: MusicState | null): Uint8Array {
  return encodeJson(MessageType.Music, { music });
}

export function encodeTrackRequest(hash: string): Uint8Array {
  return encodeJson(MessageType.TrackRequest, { hash });
}

/** Uma parte da trilha, em binário (como as partes de imagem). */
export function encodeTrackPart(
  hash: string,
  index: number,
  total: number,
  data: Uint8Array,
): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MessageType.TrackPart);
  encoding.writeVarString(encoder, hash);
  encoding.writeVarUint(encoder, index);
  encoding.writeVarUint(encoder, total);
  encoding.writeVarUint8Array(encoder, data);
  return encoding.toUint8Array(encoder);
}

export function encodeCover(cover: Cover | null): Uint8Array {
  return encodeJson(MessageType.Cover, { cover });
}

export function encodeChat(messages: readonly ChatMessage[]): Uint8Array {
  return encodeJson(MessageType.Chat, { messages });
}

/** Ordem de turno: só a versão pública (sem os ocultos) sai do aparelho do Mestre. */
const TurnSchema = z.object({ tracker: PublicTrackerSchema.nullable() });

/**
 * Saí da sessão. A conexão WebRTC pode continuar aberta (o app mantém a sala para entrar de
 * novo na hora), então a saída precisa ser avisada. Versões antigas ignoram a mensagem.
 */
export function encodeBye(): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MessageType.Bye);
  return encoding.toUint8Array(encoder);
}

// Só entradas compartilhadas viajam: notas do Mestre (shared: false) nunca saem do aparelho.
const JournalPutSchema = z.object({
  entry: JournalEntrySchema.refine((entry) => entry.shared, 'Entrada não compartilhada'),
});
const JournalKeepSchema = z.object({ ids: z.array(IdSchema).max(JOURNAL_SHARED_LIMIT) });

export function encodeJournalPut(entry: JournalEntry): Uint8Array {
  return encodeJson(MessageType.JournalPut, { entry });
}

export function encodeJournalKeep(ids: readonly string[]): Uint8Array {
  return encodeJson(MessageType.JournalKeep, { ids });
}

const DocumentPutSchema = z.object({
  document: SharedDocumentSchema,
  present: z.boolean().optional(),
});
const DocumentKeepSchema = z.object({ ids: z.array(IdSchema).max(DOCUMENT_SHARED_LIMIT) });

export function encodeDocumentPut(document: SharedDocument, present = false): Uint8Array {
  return encodeJson(MessageType.DocumentPut, { document, ...(present ? { present: true } : {}) });
}

export function encodeDocumentKeep(ids: readonly string[]): Uint8Array {
  return encodeJson(MessageType.DocumentKeep, { ids });
}

const MuralMessageSchema = z.object({ changes: MuralSchema, done: z.boolean().optional() });

/** Quanto do mural vai em cada mensagem, em letras (uma letra ocupa até 3 bytes). */
const MURAL_PART_CHARS = 100_000;

/**
 * O que mudou no mural, em quantas mensagens precisar. Os cartões vão antes dos fios, que
 * dependem deles. `done` marca, na última, que quem entrou já recebeu o mural inteiro do Mestre
 * e pode mandar o que fez enquanto estava fora.
 */
export function encodeMural(changes: Mural, done = false): Uint8Array[] {
  const parts: Mural[] = [];
  let part: Mural = { cards: [], threads: [], removed: [] };
  let size = 0;
  const room = (value: unknown) => {
    const chars = JSON.stringify(value).length;
    if (size > 0 && size + chars > MURAL_PART_CHARS) {
      parts.push(part);
      part = { cards: [], threads: [], removed: [] };
      size = 0;
    }
    size += chars;
  };
  for (const id of changes.removed) {
    room(id);
    part.removed.push(id);
  }
  for (const card of changes.cards) {
    room(card);
    part.cards.push(card);
  }
  for (const thread of changes.threads) {
    room(thread);
    part.threads.push(thread);
  }
  if (size > 0 || done) parts.push(part);
  return parts.map((value, index) =>
    encodeJson(MessageType.Mural, {
      changes: value,
      ...(done && index === parts.length - 1 ? { done: true } : {}),
    }),
  );
}

const ShipMessageSchema = z.object({ changes: ShipSchema, done: z.boolean().optional() });

/** O que mudou no navio do bando: cabe inteiro numa mensagem. `done` como em `encodeMural`. */
export const encodeShip = (changes: Ship, done = false): Uint8Array =>
  encodeJson(MessageType.Ship, { changes, ...(done && { done }) });

/**
 * Fichas na mesa (mensagem 25). De quem ainda não tem ficha: `pedir` (apresenta-se, com o
 * desafio que o Mestre responde num HELLO) e `pegar`. Do Mestre: `ficha` (uma que a pessoa pode
 * pegar), `valem` (as que continuam) e `entregue`. Versões antigas ignoram a mensagem.
 */
export const OfferMessageSchema = z.discriminatedUnion('kind', [
  z.object({ ...base, kind: z.literal('pedir'), challenge: ChallengeSchema }),
  z.object({ kind: z.literal('pegar'), sheetId: IdSchema, copyId: IdSchema.optional() }),
  z.object({ kind: z.literal('ficha'), sheet: CharacterSheetSchema, mine: z.boolean() }),
  z.object({ kind: z.literal('valem'), ids: z.array(IdSchema).max(LIMITS.members) }),
  z.object({ kind: z.literal('entregue'), sheetId: IdSchema }),
]);
export type OfferMessage = z.infer<typeof OfferMessageSchema>;

export const encodeOffer = (message: OfferMessage): Uint8Array =>
  encodeJson(MessageType.Offer, message);

/** A ficha cabe numa mensagem da sessão? (Retrato e imagens grandes podem passar do limite.) */
export const sheetFitsOffer = (sheet: CharacterSheet): boolean =>
  encodeOffer({ kind: 'ficha', sheet, mine: true }).byteLength <= MAX_MESSAGE_BYTES;

export const encodeDates = ({ updatedAt, sessions }: SessionDates): Uint8Array =>
  encodeJson(MessageType.Dates, { updatedAt, sessions });

const WorldSchema = z.object({ calendar: WorldCalendarSchema.nullable() });

export const encodeWorld = (calendar: WorldCalendar | null): Uint8Array =>
  encodeJson(MessageType.World, { calendar });

const RepliesSchema = z.object({
  replies: z.array(SessionReplySchema).min(1).max(SESSION_DATE_LIMIT),
});

export const encodeReplies = (replies: readonly SessionReply[]): Uint8Array =>
  encodeJson(MessageType.Replies, { replies });

const CutsceneMessageSchema = z.object({ cutscene: CutsceneSchema.nullable() });
const ImageRequestSchema = z.object({ hash: ImageHashSchema });

export function encodeCutscene(cutscene: Cutscene | null): Uint8Array {
  return encodeJson(MessageType.Cutscene, { cutscene });
}

export function encodeImageRequest(hash: string): Uint8Array {
  return encodeJson(MessageType.ImageRequest, { hash });
}

/** Uma parte da imagem, em binário (sem JSON nem base64). */
export function encodeImagePart(
  hash: string,
  index: number,
  total: number,
  data: Uint8Array,
): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MessageType.ImagePart);
  encoding.writeVarString(encoder, hash);
  encoding.writeVarUint(encoder, index);
  encoding.writeVarUint(encoder, total);
  encoding.writeVarUint8Array(encoder, data);
  return encoding.toUint8Array(encoder);
}

export function encodeTurn(tracker: PublicTracker | null): Uint8Array {
  return encodeJson(MessageType.Turn, { tracker });
}

/** Versões antigas ignoram a mensagem: nelas, só o Mestre passa a vez. */
export function encodeAction(action: TurnAction): Uint8Array {
  return encodeJson(MessageType.Action, action);
}

const DuelMessageSchema = z.object({ duel: DuelViewSchema.nullable() });

/** Só o que este jogador pode ver sai do aparelho do Mestre. Versões antigas ignoram as duas. */
export const encodeDuel = (duel: DuelView | null): Uint8Array =>
  encodeJson(MessageType.Duel, { duel });
export const encodeDuelAction = (action: DuelAction): Uint8Array =>
  encodeJson(MessageType.DuelAction, action);

const StageMessageSchema = z.object({ stage: StageSchema.nullable() });
export const encodeStage = (stage: Stage | null): Uint8Array =>
  encodeJson(MessageType.Stage, { stage });
export const encodeStagePicture = (picture: StagePicture): Uint8Array =>
  encodeJson(MessageType.StagePicture, picture);
export const encodeStageAction = (action: StageAction): Uint8Array =>
  encodeJson(MessageType.StageAction, action);

/** Pedido do sistema da campanha (quem ainda não o tem instalado, nem ficha). */
export const TemplateRequestSchema = z.object({
  protocol: z.literal(PROTOCOL_VERSION),
  campaignId: IdSchema,
  templateId: IdSchema,
});
export type TemplateRequest = z.infer<typeof TemplateRequestSchema>;

export function encodeTemplateRequest(request: TemplateRequest): Uint8Array {
  return encodeJson(MessageType.TemplateRequest, request);
}

export function encodeTemplate(template: SystemTemplate): Uint8Array {
  return encodeJson(MessageType.Template, template);
}

function encodeJson(type: number, value: unknown): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, type);
  encoding.writeVarString(encoder, JSON.stringify(value));
  return encoding.toUint8Array(encoder);
}

export function encodeHello(hello: Hello): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MessageType.Hello);
  encoding.writeVarString(encoder, JSON.stringify(hello));
  return encoding.toUint8Array(encoder);
}

export function encodeReject(reject: Reject): Uint8Array {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MessageType.Reject);
  encoding.writeVarString(encoder, JSON.stringify(reject));
  return encoding.toUint8Array(encoder);
}

/** Começa uma mensagem SYNC; o chamador escreve o conteúdo do y-protocols em seguida. */
export function syncEncoder(sheetId: string): encoding.Encoder {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MessageType.Sync);
  encoding.writeVarString(encoder, sheetId);
  return encoder;
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * Decodifica uma mensagem recebida. Qualquer coisa malformada, grande demais ou fora do
 * schema devolve `null` (e é ignorada): nunca lança exceção por causa do conteúdo.
 */
export function decodeMessage(data: Uint8Array): IncomingMessage | null {
  if (data.byteLength === 0 || data.byteLength > MAX_MESSAGE_BYTES) return null;
  try {
    const decoder = decoding.createDecoder(data);
    switch (decoding.readVarUint(decoder)) {
      case MessageType.TemplateRequest: {
        const request = TemplateRequestSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return request.success ? { type: 'template-request', request: request.data } : null;
      }
      case MessageType.Template: {
        // Vem de outro participante: mesma validação de um arquivo importado (schema e regras).
        const template = SystemTemplateSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        if (!template.success || !compileTemplate(template.data).ok) return null;
        return { type: 'template', template: template.data };
      }
      case MessageType.Log: {
        const log = LogSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return log.success ? { type: 'log', entries: log.data.entries } : null;
      }
      case MessageType.Bye:
        return { type: 'bye' };
      case MessageType.Music: {
        const message = MusicMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'music', music: message.data.music } : null;
      }
      case MessageType.TrackRequest: {
        const request = ImageRequestSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return request.success ? { type: 'track-request', hash: request.data.hash } : null;
      }
      case MessageType.TrackPart: {
        const hash = ImageHashSchema.safeParse(decoding.readVarString(decoder));
        const index = decoding.readVarUint(decoder);
        const total = decoding.readVarUint(decoder);
        const data = decoding.readVarUint8Array(decoder);
        if (!hash.success || total < 1 || total > MAX_TRACK_CHUNKS || index >= total) return null;
        if (data.byteLength < 1 || data.byteLength > IMAGE_CHUNK_BYTES) return null;
        return { type: 'track-part', hash: hash.data, index, total, data };
      }
      case MessageType.Cover: {
        const message = CoverMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'cover', cover: message.data.cover } : null;
      }
      case MessageType.WhisperPeers: {
        const message = WhisperPeersSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'whisper-peers', peers: message.data.peers } : null;
      }
      case MessageType.Whisper: {
        const whisper = SealedWhisperSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return whisper.success ? { type: 'whisper', whisper: whisper.data } : null;
      }
      case MessageType.Seal: {
        const seal = SealMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return seal.success ? { type: 'seal', seal: seal.data } : null;
      }
      case MessageType.Chat: {
        const chat = ChatSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return chat.success ? { type: 'chat', messages: chat.data.messages } : null;
      }
      case MessageType.Cutscene: {
        const message = CutsceneMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'cutscene', cutscene: message.data.cutscene } : null;
      }
      case MessageType.ImageRequest: {
        const request = ImageRequestSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return request.success ? { type: 'image-request', hash: request.data.hash } : null;
      }
      case MessageType.ImagePart: {
        const hash = ImageHashSchema.safeParse(decoding.readVarString(decoder));
        const index = decoding.readVarUint(decoder);
        const total = decoding.readVarUint(decoder);
        const data = decoding.readVarUint8Array(decoder);
        if (!hash.success || total < 1 || total > MAX_IMAGE_CHUNKS || index >= total) return null;
        if (data.byteLength < 1 || data.byteLength > IMAGE_CHUNK_BYTES) return null;
        return { type: 'image-part', hash: hash.data, index, total, data };
      }
      case MessageType.JournalPut: {
        const put = JournalPutSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return put.success ? { type: 'journal-put', entry: put.data.entry } : null;
      }
      case MessageType.JournalKeep: {
        const keep = JournalKeepSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return keep.success ? { type: 'journal-keep', ids: keep.data.ids } : null;
      }
      case MessageType.DocumentPut: {
        const put = DocumentPutSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return put.success
          ? {
              type: 'document-put',
              document: put.data.document,
              present: put.data.present ?? false,
            }
          : null;
      }
      case MessageType.DocumentKeep: {
        const keep = DocumentKeepSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return keep.success ? { type: 'document-keep', ids: keep.data.ids } : null;
      }
      case MessageType.Mural: {
        const mural = MuralMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return mural.success
          ? { type: 'mural', changes: mural.data.changes, done: mural.data.done ?? false }
          : null;
      }
      case MessageType.Ship: {
        const ship = ShipMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return ship.success
          ? { type: 'ship', changes: ship.data.changes, done: ship.data.done ?? false }
          : null;
      }
      case MessageType.Offer: {
        const offer = OfferMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return offer.success ? { type: 'offer', offer: offer.data } : null;
      }
      case MessageType.Dates: {
        const dates = SessionDatesSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return dates.success ? { type: 'dates', dates: dates.data } : null;
      }
      case MessageType.World: {
        const world = WorldSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return world.success ? { type: 'world', calendar: world.data.calendar } : null;
      }
      case MessageType.Replies: {
        const message = RepliesSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'replies', replies: message.data.replies } : null;
      }
      case MessageType.Turn: {
        const turn = TurnSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return turn.success ? { type: 'turn', tracker: turn.data.tracker } : null;
      }
      case MessageType.Duel: {
        const message = DuelMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'duel', duel: message.data.duel } : null;
      }
      case MessageType.DuelAction: {
        const action = DuelActionSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return action.success ? { type: 'duel-action', action: action.data } : null;
      }
      case MessageType.Stage: {
        const message = StageMessageSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return message.success ? { type: 'stage', stage: message.data.stage } : null;
      }
      case MessageType.StagePicture: {
        const picture = StagePictureSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return picture.success ? { type: 'stage-picture', picture: picture.data } : null;
      }
      case MessageType.StageAction: {
        const action = StageActionSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return action.success ? { type: 'stage-action', action: action.data } : null;
      }
      case MessageType.Action: {
        const action = TurnActionSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return action.success ? { type: 'action', action: action.data } : null;
      }
      case MessageType.Hello: {
        const hello = HelloSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return hello.success ? { type: 'hello', hello: hello.data } : null;
      }
      case MessageType.Sync: {
        const sheetId = IdSchema.safeParse(decoding.readVarString(decoder));
        return sheetId.success ? { type: 'sync', sheetId: sheetId.data, decoder } : null;
      }
      case MessageType.Reject: {
        const reject = RejectSchema.safeParse(parseJson(decoding.readVarString(decoder)));
        return reject.success ? { type: 'reject', reject: reject.data } : null;
      }
      default:
        return null;
    }
  } catch {
    return null; // bytes truncados ou inválidos
  }
}
