import {
  CampaignRepliesSchema,
  FriendInviteSchema,
  IdSchema,
  LabelSchema,
  MAX_FRIEND_SCHEDULES,
  MAX_FRIEND_SHEETS,
  PresenceKeySchema,
  PresenceSchema,
  SentSheetSchema,
  SignedDatesSchema,
  TimestampSchema,
  type Presence,
  type PresenceKey,
  type SentSheet,
} from '@tabula/domain';
import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { schnorr } from '@noble/curves/secp256k1.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { z } from 'zod';
import { fromBase64Url, generateGmKeyPair, toBase64Url } from '../identity';
import { concat, formatShortCode, text } from '../short-code';
import { MAX_MESSAGE_BYTES } from '../protocol';
import { createPost, MAX_POST_CHARS, type PostEvent } from './post-office';

/**
 * As mensagens entre amigos, todas cifradas, em três tipos de caixa (ver `post-office.ts`):
 *
 * - **Pedidos:** a caixa e a chave saem do código de amigo. Quem tem o código consegue deixar
 *   um pedido (e ler os que estão lá); quem só vê o relay, não. O pedido leva a chave pública
 *   de quem pede e vai assinado, amarrado ao código de destino.
 * - **Bilhete:** entre dois amigos, um em cada direção. A caixa, a chave e até a assinatura do
 *   Nostr saem do segredo que só os dois calculam (X25519): nada no relay liga um ao outro.
 *   Leva o nome, o convite para a mesa e como ler a presença.
 * - **Presença:** uma caixa por pessoa, lida por todos os amigos dela, que só ela assina. A
 *   chave troca quando ela remove alguém.
 *
 * O código de amigo é um resumo de 100 bits da chave pública: quem recebe um pedido ou um
 * aceite confere que a chave é mesmo a daquele código.
 */

const CONTEXT = 'tabula/amigos/1';

/** Identidade para os amigos (Ed25519). Fica no aparelho e na cópia de segurança. */
export interface FriendKeys {
  publicKey: string;
  secretKey: string;
}

export const generateFriendKeys: () => FriendKeys = generateGmKeyPair;

const bytes32 = (value: string): Uint8Array | null => {
  const bytes = fromBase64Url(value);
  return bytes?.length === 32 ? bytes : null;
};

const secretOf = (keys: FriendKeys): Uint8Array => {
  const secret = bytes32(keys.secretKey);
  if (!secret) throw new Error('Chave de amigo inválida.');
  return secret;
};

const derive = (secret: Uint8Array, purpose: string, length = 32) =>
  hkdf(sha256, secret, undefined, text(`${CONTEXT}\n${purpose}`), length);

/** O código de amigo de uma chave pública, em grupos de 4. `null` se a chave for inválida. */
export function friendCode(publicKey: string): string | null {
  const key = bytes32(publicKey);
  return key && formatShortCode(sha256(concat(text(`${CONTEXT}\ncodigo\n`), key)).slice(0, 13));
}

/** Resumo do ID da campanha: serve para comparar mesas, não para entrar nelas. */
export const friendTableId = (campaignId: string) =>
  toBase64Url(sha256(text(`${CONTEXT}\nmesa\n${campaignId}`)).slice(0, 16));

// ---------------------------------------------------------------------------------------------
// Cifra

const toBuffer = (bytes: Uint8Array) => Uint8Array.from(bytes) as Uint8Array<ArrayBuffer>;

const aesKey = (raw: Uint8Array) =>
  crypto.subtle.importKey('raw', toBuffer(raw), 'AES-GCM', false, ['encrypt', 'decrypt']);

/** A caixa entra como "dado adicional": a mensagem de uma não vale em outra. */
async function sealBytes(key: Uint8Array, box: string, value: unknown): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: toBuffer(text(box)) },
    await aesKey(key),
    toBuffer(text(JSON.stringify(value))),
  );
  return concat(iv, new Uint8Array(sealed));
}

const seal = async (key: Uint8Array, box: string, value: unknown): Promise<string> =>
  toBase64Url(await sealBytes(key, box, value));

async function open<T>(
  key: Uint8Array,
  box: string,
  content: string,
  schema: z.ZodType<T>,
): Promise<T | null> {
  const data = fromBase64Url(content);
  return data && openBytes(key, box, data, schema);
}

async function openBytes<T>(
  key: Uint8Array,
  box: string,
  data: Uint8Array,
  schema: z.ZodType<T>,
): Promise<T | null> {
  if (data.length < 29) return null;
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toBuffer(data.slice(0, 12)), additionalData: toBuffer(text(box)) },
      await aesKey(key),
      toBuffer(data.slice(12)),
    );
    const parsed = schema.safeParse(JSON.parse(new TextDecoder().decode(plain)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Pedidos

const RequestSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('pedido'), id: IdSchema }),
  /** `id`: o pedido aceito. `bond`: identifica a amizade que começa. */
  z.object({ type: z.literal('aceite'), id: IdSchema, bond: IdSchema }),
  z.object({ type: z.literal('cancelado'), id: IdSchema }),
]);
type RequestBody = z.infer<typeof RequestSchema>;

const SignedRequestSchema = z.object({
  body: RequestSchema,
  name: LabelSchema,
  at: TimestampSchema,
  key: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  sig: z.string().regex(/^[A-Za-z0-9_-]{86}$/),
});

/** Um pedido aberto e conferido: o código é o de quem mandou. */
export type FriendRequest = RequestBody & { code: string; key: string; name: string; at: number };

const codeSecret = (code: string) => sha256(text(`${CONTEXT}\ncaixa\n${code}`));

/** A caixa de pedidos de um código. */
export const inboxOf = (code: string) => bytesToHex(derive(codeSecret(code), 'endereco', 16));

const signedRequest = (to: string, body: RequestBody, name: string, at: number) =>
  text(
    `${CONTEXT}\npedido\n${JSON.stringify([to, body.type, body.id, 'bond' in body ? body.bond : '', name, at])}`,
  );

export async function sealRequest(
  keys: FriendKeys,
  to: string,
  body: RequestBody,
  { name, at }: { name: string; at: number },
): Promise<PostEvent> {
  const secret = secretOf(keys);
  const sig = toBase64Url(ed25519.sign(signedRequest(to, body, name, at), secret));
  const box = inboxOf(to);
  const content = await seal(derive(codeSecret(to), 'chave'), box, {
    body,
    name,
    at,
    key: keys.publicKey,
    sig,
  });
  // Uma assinatura Nostr por destino: o relay não vê que os pedidos são da mesma pessoa.
  return createPost(derive(secret, `remetente\n${to}`), { box, content, at });
}

/** @returns `null` se não abrir, se a assinatura não conferir ou se for para outro código. */
export async function openRequest(myCode: string, event: PostEvent): Promise<FriendRequest | null> {
  const key = derive(codeSecret(myCode), 'chave');
  const request = await open(key, inboxOf(myCode), event.content, SignedRequestSchema);
  if (!request) return null;
  const { body, name, at, key: publicKey, sig } = request;
  const signer = bytes32(publicKey);
  const signature = fromBase64Url(sig);
  const code = friendCode(publicKey);
  if (!signer || !signature || !code) return null;
  try {
    if (!ed25519.verify(signature, signedRequest(myCode, body, name, at), signer)) return null;
  } catch {
    return null;
  }
  return { ...body, code, key: publicKey, name, at };
}

// ---------------------------------------------------------------------------------------------
// Bilhetes

const LetterSchema = z.object({
  bond: IdSchema,
  at: TimestampSchema,
  name: LabelSchema,
  presence: PresenceKeySchema.optional(),
  invite: FriendInviteSchema.optional(),
  /** Fichas que ela tem para mandar: os dois aparelhos se encontram numa sala (`pairRoom`). */
  sheets: z.array(IdSchema).max(MAX_FRIEND_SHEETS).optional(),
  /**
   * Datas das campanhas dela em que o amigo joga, e se ela vai às dele. Um formato futuro que
   * este app não entenda fica de fora, sem perder o resto do bilhete.
   */
  schedules: z.array(SignedDatesSchema).max(MAX_FRIEND_SCHEDULES).optional().catch(undefined),
  replies: z.array(CampaignRepliesSchema).max(MAX_FRIEND_SCHEDULES).optional().catch(undefined),
  /** A pessoa desfez a amizade. */
  gone: z.boolean().optional(),
});
export type FriendLetter = z.infer<typeof LetterSchema>;

/** O bilhete cabe numa mensagem dos relays? (Cifrado: 28 bytes a mais, em base64.) */
export const fitsLetter = (letter: FriendLetter): boolean =>
  Math.ceil(((text(JSON.stringify(letter)).length + 28) * 4) / 3) <= MAX_POST_CHARS;

interface Box {
  box: string;
  key: Uint8Array;
  signer: Uint8Array;
}

/** As duas caixas de um par de amigos: a que eu escrevo e a que eu leio. */
export interface PairBoxes {
  outgoing: Box;
  incoming: Box;
  /** Quem assina a caixa que eu leio. */
  author: string;
  /** A sala só dos dois, para passar fichas direto de um aparelho ao outro. */
  room: { roomId: string; secret: string };
}

export function pairBoxes(keys: FriendKeys, peerKey: string): PairBoxes | null {
  const peer = bytes32(peerKey);
  if (!peer) return null;
  let shared: Uint8Array;
  try {
    shared = x25519.getSharedSecret(
      ed25519.utils.toMontgomerySecret(secretOf(keys)),
      ed25519.utils.toMontgomery(peer),
    );
  } catch {
    return null; // chave inválida (ponto fraco da curva)
  }
  const boxFrom = (from: string, to: string): Box => ({
    box: bytesToHex(derive(shared, `bilhete\n${from}\n${to}\nendereco`, 16)),
    key: derive(shared, `bilhete\n${from}\n${to}\nchave`),
    signer: derive(shared, `bilhete\n${from}\n${to}\nassinatura`),
  });
  const incoming = boxFrom(peerKey, keys.publicKey);
  return {
    outgoing: boxFrom(keys.publicKey, peerKey),
    incoming,
    author: bytesToHex(schnorr.getPublicKey(incoming.signer)),
    room: {
      roomId: bytesToHex(derive(shared, 'sala\nendereco', 16)),
      secret: toBase64Url(derive(shared, 'sala\nsegredo')),
    },
  };
}

export async function sealLetter(boxes: PairBoxes, letter: FriendLetter): Promise<PostEvent> {
  const { box, key, signer } = boxes.outgoing;
  return createPost(signer, { box, content: await seal(key, box, letter), at: letter.at });
}

export const openLetter = (boxes: PairBoxes, event: PostEvent): Promise<FriendLetter | null> =>
  open(boxes.incoming.key, boxes.incoming.box, event.content, LetterSchema);

// ---------------------------------------------------------------------------------------------
// Fichas entre amigos, na sala dos dois

const bond = { bond: IdSchema };

/**
 * Quem chega diz `ola`; o outro responde com o que tem (`tenho`). Quem recebe pede uma a uma
 * (`quero`) e confirma depois de guardar (`recebi`): só então o envio termina. Se a conexão cair
 * no meio, a conversa recomeça sem perder nem repetir ficha.
 */
const SheetTalkSchema = z.discriminatedUnion('type', [
  z.object({ ...bond, type: z.literal('ola') }),
  z.object({ ...bond, type: z.literal('tenho'), ids: z.array(IdSchema).max(MAX_FRIEND_SHEETS) }),
  z.object({ ...bond, type: z.literal('quero'), id: IdSchema }),
  z.object({ ...bond, type: z.literal('ficha'), sent: SentSheetSchema }),
  z.object({ ...bond, type: z.literal('recebi'), id: IdSchema }),
]);
export type SheetTalk = z.infer<typeof SheetTalkSchema>;

/** Cifrada com a chave do par: mesmo dentro da sala, só o amigo escreve e só ele lê. */
export const sealSheetTalk = (boxes: PairBoxes, message: SheetTalk): Promise<Uint8Array> =>
  sealBytes(boxes.outgoing.key, `${boxes.outgoing.box} ficha`, message);

export const openSheetTalk = async (
  boxes: PairBoxes,
  data: Uint8Array,
): Promise<SheetTalk | null> =>
  data.length > MAX_MESSAGE_BYTES
    ? null
    : openBytes(boxes.incoming.key, `${boxes.incoming.box} ficha`, data, SheetTalkSchema);

/** A ficha cabe numa mensagem? (Imagens grandes podem passar do limite; 500: o que vai em volta.) */
export const fitsSheetTalk = (sent: SentSheet): boolean =>
  text(JSON.stringify(sent)).length + 500 <= MAX_MESSAGE_BYTES;

// ---------------------------------------------------------------------------------------------
// Presença

/** A chave que assina a presença (só deste aparelho) e a que a abre (vai aos amigos). */
export interface PresenceKeys {
  secret: string;
  key: string;
}

const PRESENCE_BOX = 'presenca';

export const newPresenceKeys = (): PresenceKeys => ({
  secret: toBase64Url(schnorr.utils.randomSecretKey()),
  key: toBase64Url(crypto.getRandomValues(new Uint8Array(32))),
});

const presenceSecret = (keys: PresenceKeys) => secretOf({ publicKey: '', secretKey: keys.secret });

/** O que os amigos precisam para ler a presença. */
export const presenceKeyOf = (keys: PresenceKeys): PresenceKey => ({
  author: bytesToHex(schnorr.getPublicKey(presenceSecret(keys))),
  key: keys.key,
});

export async function sealPresence(keys: PresenceKeys, presence: Presence): Promise<PostEvent> {
  const content = await seal(bytes32(keys.key) as Uint8Array, PRESENCE_BOX, presence);
  return createPost(presenceSecret(keys), { box: PRESENCE_BOX, content, at: presence.at });
}

export async function openPresence(key: PresenceKey, event: PostEvent): Promise<Presence | null> {
  const raw = bytes32(key.key);
  if (!raw || event.pubkey !== key.author) return null;
  return open(raw, PRESENCE_BOX, event.content, PresenceSchema);
}
