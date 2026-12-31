import {
  allowedMuralChanges,
  canSee,
  canSeeDocument,
  CHAT_CATCH_UP,
  CHAT_LIMIT,
  documentsForPlayer,
  EMPTY_MURAL,
  duelView,
  EMPTY_SHIP,
  isEmptyShip,
  mergeShip,
  reviewShipChanges,
  shipChanges,
  isDocumentShared,
  isEmptyMural,
  mergeMural,
  muralChanges,
  toSharedDocument,
  type Bonus,
  type ChatMessage,
  type Cover,
  type MusicState,
  LIMITS,
  LOG_CATCH_UP,
  type FieldValue,
  type JournalEntry,
  type Cutscene,
  type Mural,
  type Ship,
  type PublicTracker,
  type DuelAction,
  type LiveDuel,
  type Stage,
  type StageAction,
  type TurnAction,
  type RollEntry,
  type RollRequest,
  type RollSeal,
  type StoredDocument,
  type SystemTemplate,
  offerIsFor,
  type SheetOffer,
  type CharacterSheet,
  type MemberReply,
  type SessionDates,
  publicCalendar,
  type WorldCalendar,
  type SessionReply,
} from '@tabula/domain';
import * as encoding from 'lib0/encoding';
import * as syncProtocol from 'y-protocols/sync';
import * as Y from 'yjs';
import { signChallenge, type GmKeyPair } from './identity';
import { chunkBytes } from './file-transfer';
import { chunkImage } from './image-transfer';
import {
  decodeMessage,
  encodeHello,
  encodeLog,
  encodeReject,
  encodeTemplate,
  encodeDuel,
  encodeStage,
  encodeStagePicture,
  encodeTurn,
  encodeBye,
  encodeChat,
  encodeWhisper,
  encodeWhisperPeers,
  encodeCover,
  encodeMusic,
  encodeTrackPart,
  encodeJournalKeep,
  encodeJournalPut,
  encodeDocumentKeep,
  encodeDocumentPut,
  encodeMural,
  encodeShip,
  encodeCutscene,
  encodeDates,
  encodeWorld,
  encodeImagePart,
  encodeOffer,
  encodeSeal,
  PROTOCOL_VERSION,
  SEAL_LIMIT,
  syncEncoder,
  type Hello,
  type OfferMessage,
  type Reject,
  type SealMessage,
} from './protocol';
import { MuralImages, type MuralImageStore } from './mural-images';
import { openSeal, type SealOpening } from './seal';
import { deepEqual, readSheet, VALUES, writeBonuses, type SheetSnapshot } from './sheet-doc';
import type { ConnectionInfo, SyncTransport } from './transport';
import { RateLimiter } from './rate-limit';
import type { SealedWhisper } from './whisper';

export interface HostCampaign {
  id: string;
  gmId: string;
  gmName: string;
  templateId: string;
  /** O sistema da campanha, enviado a quem pedir (jogador que ainda não o tem instalado). */
  template?: SystemTemplate;
  /** Par de chaves do Mestre: ele prova sua identidade a cada jogador (desafio-resposta). */
  identity: GmKeyPair;
}

/**
 * Quanto cada jogador pode mandar à mesa: mensagens e sussurros, e rolagens, por janela de
 * 10 s. Muito acima de uma mesa animada; só barra quem tenta inundar.
 */
export const TALK_LIMIT = { max: 20, windowMs: 10_000 };
export const ROLL_LIMIT = { max: 40, windowMs: 10_000 };
/** Mudanças no mural ou no navio: quem o usa arrasta bastante, e quem volta manda tudo o que fez. */
export const MURAL_LIMIT = { max: 150, windowMs: 10_000 };

/** Quantas vezes um participante pode pedir a mesma imagem numa conexão. */
const MAX_IMAGE_REQUESTS = 3;

/** Origem das alterações feitas pelo próprio Mestre. */
const GM_EDIT = Symbol('alteração do Mestre');

/** Um jogador da sessão, do ponto de vista do Mestre. */
export interface HostPlayer {
  sheetId: string;
  userId: string;
  displayName: string;
  online: boolean;
  /** Última versão da ficha recebida (`null` se ainda nada válido chegou). */
  sheet: SheetSnapshot | null;
}

/** Uma ficha que o Mestre colocou na mesa (já sem o que é só dele). */
export interface HostOffer extends SheetOffer {
  sheet: CharacterSheet;
}

/** Alguém a quem mostrar as fichas da mesa. */
interface Waiting {
  userId: string;
  displayName: string;
  /** O que esta pessoa já recebeu, para mandar só a diferença. */
  sent: Map<string, string>;
}

/** Estado salvo de uma ficha, para continuar de onde parou numa próxima sessão. */
export interface SavedSheetState {
  userId: string;
  displayName: string;
  state: Uint8Array;
  /** É a ficha com que o jogador está na mesa (as outras são de antes de ele trocar). */
  seated?: boolean;
}

interface Entry {
  doc: Y.Doc;
  userId: string;
  displayName: string;
  /** Participante conectado que é o dono da ficha agora, ou `null`. */
  peerId: string | null;
  /** Chave pública de sussurro da conexão atual (versões antigas não têm). */
  whisperKey?: string | undefined;
  snapshot: SheetSnapshot | null | undefined; // undefined = recalcular
}

/**
 * Lado do Mestre. Mantém um documento Yjs por ficha de jogador e o sincroniza só com o
 * dono dela. Tudo o que chega é validado; mensagens inválidas são ignoradas.
 */
export class SessionHost {
  private readonly entries = new Map<string, Entry>();
  /**
   * A ficha com que cada pessoa está na mesa (`userId` → `sheetId`): uma posição por jogador.
   * As fichas anteriores ficam em `entries`, com o que o Mestre mudou nelas, caso ele volte.
   */
  private readonly seats = new Map<string, string>();
  private readonly talk = new RateLimiter(TALK_LIMIT.max, TALK_LIMIT.windowMs);
  private readonly rolling = new RateLimiter(ROLL_LIMIT.max, ROLL_LIMIT.windowMs);
  private readonly pinning = new RateLimiter(MURAL_LIMIT.max, MURAL_LIMIT.windowMs);
  private readonly sailing = new RateLimiter(MURAL_LIMIT.max, MURAL_LIMIT.windowMs);
  private readonly sheetOfPeer = new Map<string, string>();
  /** Fichas na mesa e quem ainda não tem ficha, por participante. */
  private offers: HostOffer[] = [];
  private storedOffers: readonly HostOffer[] = [];
  private readonly waitingPeers = new Map<string, Waiting>();
  /** Quem já joga com uma ficha: vê só as que o Mestre separou para ele. */
  private readonly seatedPeers = new Map<string, Waiting>();
  /** Pegas nesta sessão, até a campanha guardada dizer o mesmo. */
  private readonly justTaken = new Map<string, NonNullable<SheetOffer['takenBy']>>();
  private readonly takeListeners = new Set<
    (sheetId: string, player: NonNullable<SheetOffer['takenBy']>) => void
  >();
  private readonly taking = new RateLimiter(TALK_LIMIT.max, TALK_LIMIT.windowMs);
  /** Quem já recebeu o sistema nesta conexão (evita reenviar sem parar a quem insiste). */
  private readonly templateSent = new Set<string>();
  private readonly listeners = new Set<() => void>();
  private readonly acting = new RateLimiter(MURAL_LIMIT.max, MURAL_LIMIT.windowMs);
  private duel: LiveDuel | null = null;
  private readonly duelListeners = new Set<(sheetId: string, action: DuelAction) => void>();
  private stage: Stage | null = null;
  /** As imagens do palco, pelo que mostram. */
  private stagePictures: ReadonlyMap<string, string> = new Map();
  private readonly stageListeners = new Set<(sheetId: string, action: StageAction) => void>();
  private readonly actionListeners = new Set<(sheetId: string, action: TurnAction) => void>();
  private readonly rollListeners = new Set<(entry: RollEntry) => void>();
  private readonly chatListeners = new Set<(message: ChatMessage) => void>();
  /** Mensagens recentes do chat (com os sussurros), para quem entra no meio da sessão. */
  private recentChat: ChatMessage[] = [];
  /** Rolagens públicas recentes, enviadas a quem entra no meio da sessão. */
  private recentRolls: RollEntry[] = [];
  /** Ordem de turno atual (versão pública), enviada também a quem entra no meio do combate. */
  private turnOrder: PublicTracker | null = null;
  /** Entradas do diário compartilhadas com a mesa (por ID), já enviadas aos online. */
  private journal = new Map<string, JournalEntry>();
  /** Documentos compartilhados com a mesa ou com jogadores específicos (por ID). */
  private documents = new Map<string, StoredDocument>();
  /** O mural de investigação, que a mesa toda vê e muda. */
  private mural: Mural = EMPTY_MURAL;
  private muralImages: MuralImages | null = null;
  private readonly muralListeners = new Set<(changes: Mural) => void>();
  /** O navio do bando (One Piece), que a mesa toda vê e muda. */
  private ship: Ship = EMPTY_SHIP;
  private readonly shipListeners = new Set<(changes: Ship) => void>();
  /** Música que toca na mesa agora (e o conteúdo da trilha, enviado a quem pedir). */
  private music: { state: MusicState; data: Uint8Array } | null = null;
  /** Quantas vezes cada participante pediu a trilha atual (contra pedidos sem fim). */
  private readonly trackRequests = new Map<string, number>();
  /** Sessões marcadas, enviadas a quem entra e a todos quando mudam. */
  private dates: SessionDates | null = null;
  /** O calendário do mundo como a mesa o vê, já escrito. */
  private world: Uint8Array | null = null;
  private readonly replyListeners = new Set<(replies: MemberReply[]) => void>();
  /** Capa da campanha, enviada a quem entra e a todos quando muda. */
  private cover: Cover | null = null;
  /** Imagem mostrada à mesa agora (e o conteúdo, enviado a quem pedir). */
  private cutscene: { info: Cutscene; data: Uint8Array } | null = null;
  /** Quantas vezes cada participante pediu a imagem atual (contra pedidos sem fim). */
  private readonly imageRequests = new Map<string, number>();
  /** Dados lacrados ligados: as rolagens dos jogadores viram lacres. */
  private sealMode = false;
  /** Rolagens pedidas pelo Mestre e ainda abertas (enviadas a quem rola). */
  private readonly requests = new Map<string, RollRequest>();
  /** Lacres ainda fechados, do mais antigo ao mais novo. */
  private openSeals: RollSeal[] = [];
  /** Lacres que o Mestre mandou revelar (quem rolou ainda não mandou a abertura). */
  private readonly toReveal = new Set<string>();
  private stopped = false;
  private failures = 0;

  constructor(
    private readonly transport: SyncTransport,
    private readonly campaign: HostCampaign,
    saved: ReadonlyMap<string, SavedSheetState> = new Map(),
    private readonly maxPlayers: number = LIMITS.members,
  ) {
    for (const [sheetId, { userId, displayName, state, seated }] of saved) {
      // Estados salvos por versões antigas não dizem qual é a atual: vale uma até ele voltar.
      if (seated || !this.seats.has(userId)) this.seats.set(userId, sheetId);
      const entry = this.createEntry(sheetId, userId, displayName);
      try {
        Y.applyUpdate(entry.doc, state);
      } catch {
        // Estado salvo corrompido: começa vazio; o jogador reenvia tudo ao conectar.
      }
    }
  }

  start(): void {
    this.transport.setHandlers({
      onPeerJoin: (peerId) => this.send(peerId, encodeHello(this.hello())),
      onPeerLeave: (peerId) => {
        this.templateSent.delete(peerId);
        this.detach(peerId);
      },
      onMessage: (peerId, data) => this.receive(peerId, data),
      onConnectionFailure: () => {
        this.failures++;
        this.notify();
      },
    });
  }

  /** Quantas conexões diretas falharam nesta sessão (alguém não conseguiu entrar). */
  connectionFailures(): number {
    return this.failures;
  }

  async stop(): Promise<void> {
    // Avisa a saída: a conexão pode continuar aberta (o app mantém a sala por um tempo).
    const bye = encodeBye();
    for (const peerId of [...this.sheetOfPeer.keys(), ...this.waitingPeers.keys()]) {
      this.transport.send(peerId, bye);
    }
    this.stopped = true;
    await this.transport.leave();
    for (const entry of this.entries.values()) entry.peerId = null;
    this.notify();
  }

  /** Jogadores conhecidos nesta sessão (online ou não), cada um com a ficha atual. */
  players(): HostPlayer[] {
    return [...this.seats.values()].flatMap((sheetId) => {
      const entry = this.entries.get(sheetId);
      if (!entry) return [];
      if (entry.snapshot === undefined) {
        const snapshot = readSheet(entry.doc);
        // A ficha precisa ser a anunciada e do jogador que a anunciou.
        entry.snapshot =
          snapshot && snapshot.id === sheetId && snapshot.ownerId === entry.userId
            ? snapshot
            : null;
      }
      return [
        {
          sheetId,
          userId: entry.userId,
          displayName: entry.displayName,
          online: entry.peerId !== null,
          sheet: entry.snapshot,
        },
      ];
    });
  }

  /**
   * Tira da mesa quem está offline, com as fichas que ele já usou (ex.: voltou por outro aparelho,
   * e o lugar antigo ficou vazio). Se a pessoa entrar de novo, volta com a ficha dela.
   * @returns as fichas tiradas; nenhuma, se ela está conectada ou não está na mesa.
   */
  removePlayer(userId: string): string[] {
    const theirs = [...this.entries].filter(([, entry]) => entry.userId === userId);
    if (this.stopped || theirs.some(([, entry]) => entry.peerId !== null)) return [];
    this.seats.delete(userId);
    for (const [sheetId, entry] of theirs) {
      this.entries.delete(sheetId);
      entry.doc.destroy();
    }
    if (theirs.length > 0) this.notify();
    return theirs.map(([sheetId]) => sheetId);
  }

  /** Quem está com a campanha aberta e ainda não tem ficha. */
  waiting(): { userId: string; displayName: string }[] {
    const people = new Map([...this.waitingPeers.values()].map((p) => [p.userId, p]));
    return [...people.values()].map(({ userId, displayName }) => ({ userId, displayName }));
  }

  /** As fichas na mesa. Quem ainda não tem ficha recebe na hora o que mudou. */
  setOffers(offers: readonly HostOffer[]): void {
    if (this.stopped) return;
    for (const sheetId of this.justTaken.keys()) {
      const offer = offers.find((o) => o.sheetId === sheetId);
      if (!offer || offer.takenBy) this.justTaken.delete(sheetId);
    }
    this.storedOffers = offers;
    this.applyOffers();
  }

  private applyOffers(): void {
    this.offers = this.storedOffers.map((offer) => {
      const takenBy = this.justTaken.get(offer.sheetId);
      return takenBy ? { ...offer, takenBy } : offer;
    });
    for (const peerId of [...this.waitingPeers.keys(), ...this.seatedPeers.keys()]) {
      this.showOffers(peerId);
    }
  }

  /** Avisa quando alguém pega uma ficha, para guardar na campanha. */
  onTake(listener: (sheetId: string, player: NonNullable<SheetOffer['takenBy']>) => void) {
    this.takeListeners.add(listener);
    return () => this.takeListeners.delete(listener);
  }

  private showOffers(peerId: string): void {
    const seated = this.seatedPeers.get(peerId);
    const person = seated ?? this.waitingPeers.get(peerId);
    if (!person) return;
    const visible = this.offers.filter((offer) =>
      seated
        ? !offer.takenBy && offer.to?.userId === person.userId
        : offerIsFor(offer, person.userId),
    );
    const ids = new Set(visible.map((offer) => offer.sheetId));
    if ([...person.sent.keys()].some((id) => !ids.has(id))) {
      this.send(peerId, encodeOffer({ kind: 'valem', ids: [...ids] }));
      for (const id of person.sent.keys()) if (!ids.has(id)) person.sent.delete(id);
    }
    for (const offer of visible) {
      const mine = (offer.takenBy ?? offer.to) !== undefined;
      const version = `${offer.sheet.updatedAt}:${mine}`;
      if (person.sent.get(offer.sheetId) === version) continue;
      person.sent.set(offer.sheetId, version);
      this.send(peerId, encodeOffer({ kind: 'ficha', sheet: offer.sheet, mine }));
    }
  }

  private receiveOffer(peerId: string, message: OfferMessage): void {
    if (!this.taking.allow(peerId)) return;
    if (message.kind === 'pedir') {
      const { userId, displayName, challenge, campaignId } = message;
      if (campaignId !== this.campaign.id || userId === this.campaign.gmId) return;
      if (this.sheetOfPeer.has(peerId)) return;
      if (!this.waitingPeers.has(peerId) && this.waitingPeers.size >= this.maxPlayers) return;
      this.send(peerId, encodeHello(this.hello(challenge)));
      this.waitingPeers.set(peerId, { userId, displayName, sent: new Map() });
      this.showOffers(peerId);
      this.notify();
    } else if (message.kind === 'pegar') {
      const person = this.waitingPeers.get(peerId) ?? this.seatedPeers.get(peerId);
      const offer = this.offers.find((o) => o.sheetId === message.sheetId);
      if (!person || !offer || !offerIsFor(offer, person.userId)) return;
      const { copyId } = message;
      const player = {
        userId: person.userId,
        displayName: person.displayName,
        ...(copyId !== undefined && { sheetId: copyId }),
      };
      // A entrega vai antes: para quem já joga, a ficha pega sai da lista das oferecidas.
      this.send(peerId, encodeOffer({ kind: 'entregue', sheetId: offer.sheetId }));
      // Pegar de novo (a cópia não chegou a ser guardada) só troca qual é a cópia.
      if (!offer.takenBy || (copyId !== undefined && offer.takenBy.sheetId !== copyId)) {
        this.justTaken.set(offer.sheetId, player);
        this.applyOffers();
        for (const listener of this.takeListeners) listener(offer.sheetId, player);
      }
    }
  }

  /** Caminho e latência da conexão com o dono de uma ficha (`null` se offline ou sem medida). */
  async connectionInfo(sheetId: string): Promise<ConnectionInfo | null> {
    const peerId = this.entries.get(sheetId)?.peerId;
    if (!peerId || this.stopped || !this.transport.connectionInfo) return null;
    return this.transport.connectionInfo(peerId);
  }

  /** Avisa quando jogadores entram, saem ou alteram fichas. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * O Mestre altera valores da ficha de um jogador. Seguem na hora se ele estiver online;
   * senão, ficam no documento e chegam quando ele reconectar.
   * @returns `false` se a ficha não é conhecida nesta campanha.
   */
  setValues(sheetId: string, values: Record<string, FieldValue>): boolean {
    const entry = this.entries.get(sheetId);
    if (!entry || this.stopped) return false;
    const map = entry.doc.getMap<unknown>(VALUES);
    entry.doc.transact(() => {
      for (const [fieldId, value] of Object.entries(values)) {
        if (!deepEqual(map.get(fieldId), value)) map.set(fieldId, value);
      }
    }, GM_EDIT);
    return true;
  }

  /**
   * O Mestre troca os bônus da ficha de um jogador (ex.: aplica uma maldição). Como os
   * valores, seguem na hora se ele estiver online, ou quando reconectar.
   * @returns `false` se a ficha não é conhecida nesta campanha.
   */
  setBonuses(sheetId: string, bonuses: readonly Bonus[]): boolean {
    const entry = this.entries.get(sheetId);
    if (!entry || this.stopped) return false;
    entry.doc.transact(() => writeBonuses(entry.doc, bonuses), GM_EDIT);
    return true;
  }

  /** Rolagens recentes de sessões anteriores (para quem entrar receber o contexto). */
  seedRolls(entries: readonly RollEntry[]): void {
    this.recentRolls = entries.filter((entry) => !entry.secret).slice(-LOG_CATCH_UP);
  }

  /**
   * Rolagem do Mestre. Pública: vai para todos os jogadores online. Secreta: não sai
   * deste aparelho.
   */
  roll(entry: RollEntry): void {
    if (entry.secret || this.stopped) return;
    this.remember(entry);
    this.broadcast(entry, null);
  }

  /** Liga ou desliga os dados lacrados da mesa: as rolagens dos jogadores viram lacres. */
  setSealMode(on: boolean): void {
    if (this.stopped || this.sealMode === on) return;
    this.sealMode = on;
    const message = encodeSeal({ kind: 'modo', on });
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /** Pede uma rolagem a alguns jogadores (os online recebem já; os outros, ao entrar). */
  openRequest(request: RollRequest): void {
    if (this.stopped) return;
    this.requests.set(request.id, request);
    this.sendTo(request.to, encodeSeal({ kind: 'pedido', request }));
  }

  /** Encerra a rolagem pedida: o pedido some da tela de quem ainda não rolou. */
  endRequest(id: string): void {
    const request = this.requests.get(id);
    if (!request || this.stopped) return;
    this.requests.delete(id);
    this.sendTo(request.to, encodeSeal({ kind: 'fim-pedido', id }));
  }

  /** Lacres ainda fechados de sessões anteriores (o Mestre os guarda para revelar depois). */
  seedSeals(seals: readonly RollSeal[]): void {
    this.openSeals = seals.slice(-SEAL_LIMIT);
  }

  /** Lacres ainda fechados, do mais antigo ao mais novo. */
  seals(): RollSeal[] {
    return this.openSeals;
  }

  /** Lacres que o Mestre já mandou revelar e esperam quem rolou (offline, por exemplo). */
  revealing(): string[] {
    return [...this.toReveal];
  }

  /**
   * O Mestre revela lacres: pede a abertura a quem rolou. Cada lacre se abre para a mesa
   * quando a abertura chega e confere; quem está offline abre ao voltar.
   */
  reveal(ids: readonly string[]): void {
    if (this.stopped) return;
    const wanted = this.openSeals.filter((seal) => ids.includes(seal.id));
    for (const seal of wanted) this.toReveal.add(seal.id);
    const authors = new Set(wanted.map((seal) => seal.authorId));
    for (const authorId of authors) this.askToOpen(authorId);
    this.notify();
  }

  /** Pede a abertura dos lacres de um jogador que o Mestre mandou revelar (se ele está online). */
  private askToOpen(userId: string): void {
    const ids = this.openSeals
      .filter((seal) => seal.authorId === userId && this.toReveal.has(seal.id))
      .map((seal) => seal.id);
    const peerId = this.entries.get(this.seats.get(userId) ?? '')?.peerId;
    if (ids.length > 0 && peerId) this.send(peerId, encodeSeal({ kind: 'revelar', ids }));
  }

  /** Envia a mensagem aos jogadores online da lista (pelo ID do jogador). */
  private sendTo(userIds: readonly string[], message: Uint8Array): void {
    for (const entry of this.entries.values()) {
      if (entry.peerId !== null && userIds.includes(entry.userId)) this.send(entry.peerId, message);
    }
  }

  private receiveSeal(peerId: string, message: SealMessage): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const player = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!player) return;
    if (message.kind === 'lacres') {
      const known = new Set([
        ...this.openSeals.map((seal) => seal.id),
        ...this.recentRolls.map((roll) => roll.id),
      ]);
      const fresh: RollSeal[] = [];
      for (const seal of message.seals) {
        // Cada jogador só lacra rolagens próprias (com o nome com que entrou) e novas.
        if (seal.authorId !== player.userId || seal.authorName !== player.displayName) continue;
        if (known.has(seal.id) || !this.rolling.allow(peerId)) continue;
        known.add(seal.id);
        fresh.push(seal);
      }
      if (fresh.length === 0) return;
      const kept = [...this.openSeals, ...fresh];
      for (const dropped of kept.slice(0, -SEAL_LIMIT)) this.toReveal.delete(dropped.id);
      this.openSeals = kept.slice(-SEAL_LIMIT);
      const data = encodeSeal({ kind: 'lacres', seals: fresh });
      for (const other of this.sheetOfPeer.keys()) if (other !== peerId) this.send(other, data);
      this.notify();
    } else if (message.kind === 'abrir') {
      this.receiveOpenings(player.userId, message.openings);
    }
  }

  /** Aberturas de lacres: só as que o Mestre mandou revelar, de quem rolou, e que conferem. */
  private receiveOpenings(userId: string, openings: readonly SealOpening[]): void {
    let opened = false;
    for (const opening of openings) {
      const seal = this.openSeals.find((s) => s.id === opening.id);
      if (!seal || seal.authorId !== userId || !this.toReveal.has(seal.id)) continue;
      const entry = openSeal(seal, opening);
      if (!entry) continue;
      this.openSeals = this.openSeals.filter((s) => s.id !== seal.id);
      this.toReveal.delete(seal.id);
      this.remember(entry);
      this.broadcast(entry, null);
      for (const listener of this.rollListeners) listener(entry);
      opened = true;
    }
    if (opened) this.notify();
  }

  /**
   * Atualiza a ordem de turno da mesa (`null` encerra o combate). Recebe só a versão
   * pública: participantes ocultos nunca chegam a este motor.
   */
  setTurnOrder(view: PublicTracker | null): void {
    if (this.stopped) return;
    this.turnOrder = view;
    const message = encodeTurn(view);
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /** O duelo em curso (`null`: nenhum). Cada jogador recebe só o que pode ver dele. */
  setDuel(duel: LiveDuel | null): void {
    if (this.stopped) return;
    this.duel = duel;
    for (const [peerId, sheetId] of this.sheetOfPeer) {
      this.send(peerId, encodeDuel(duel && duelView(duel, sheetId)));
    }
  }

  /** O que os jogadores fazem no duelo, com a ficha de quem mandou. */
  onDuel(listener: (sheetId: string, action: DuelAction) => void): () => void {
    this.duelListeners.add(listener);
    return () => this.duelListeners.delete(listener);
  }

  /** O palco do combate (`null`: nenhum) e as imagens dele. Só vai a imagem que mudou. */
  setStage(stage: Stage | null, pictures: ReadonlyMap<string, string> = new Map()): void {
    if (this.stopped) return;
    const before = this.stagePictures;
    this.stage = stage;
    this.stagePictures = pictures;
    const messages = [
      ...[...before.keys()]
        .filter((id) => !pictures.has(id))
        .map((id) => encodeStagePicture({ id, src: null })),
      ...[...pictures]
        .filter(([id, src]) => before.get(id) !== src)
        .map(([id, src]) => encodeStagePicture({ id, src })),
      encodeStage(stage),
    ];
    for (const peerId of this.sheetOfPeer.keys()) {
      for (const message of messages) this.send(peerId, message);
    }
  }

  /** O que os jogadores fazem no palco, com a ficha de quem mandou. */
  onStage(listener: (sheetId: string, action: StageAction) => void): () => void {
    this.stageListeners.add(listener);
    return () => this.stageListeners.delete(listener);
  }

  /** O que os jogadores fazem no turno deles, com a ficha de quem mandou. */
  onAction(listener: (sheetId: string, action: TurnAction) => void): () => void {
    this.actionListeners.add(listener);
    return () => this.actionListeners.delete(listener);
  }

  /**
   * Atualiza as entradas do diário compartilhadas com a mesa. Envia aos jogadores online só
   * o que mudou (e a lista das que continuam, para apagarem as outras). Recebe só as
   * compartilhadas: as notas do Mestre nunca chegam a este motor.
   */
  setJournal(entries: readonly JournalEntry[]): void {
    if (this.stopped) return;
    const next = new Map(entries.filter((e) => e.shared).map((e) => [e.id, e]));
    const changed = [...next.values()].filter(
      (entry) => this.journal.get(entry.id)?.updatedAt !== entry.updatedAt,
    );
    const removed = [...this.journal.keys()].some((id) => !next.has(id));
    this.journal = next;
    for (const peerId of this.sheetOfPeer.keys()) {
      if (removed) this.send(peerId, encodeJournalKeep([...next.keys()]));
      for (const entry of changed) this.send(peerId, encodeJournalPut(entry));
    }
  }

  /**
   * Atualiza os documentos compartilhados do Acervo. Cada jogador online recebe apenas os
   * documentos que pode ver (os de todos e os destinados a ele) — nunca sabe da existência
   * de rascunhos ou de documentos enviados a outro jogador.
   */
  setDocuments(docs: readonly StoredDocument[]): void {
    if (this.stopped) return;
    const prev = this.documents;
    const next = new Map(docs.filter(isDocumentShared).map((doc) => [doc.id, doc]));
    this.documents = next;
    const nextList = [...next.values()];
    for (const entry of this.entries.values()) {
      if (entry.peerId === null) continue;
      const visible = documentsForPlayer(nextList, entry.userId);
      const visibleIds = new Set(visible.map((doc) => doc.id));
      const hadRemoved = [...prev.values()].some(
        (doc) => canSeeDocument(doc, entry.userId) && !visibleIds.has(doc.id),
      );
      if (hadRemoved) {
        this.send(entry.peerId, encodeDocumentKeep(visible.map((doc) => doc.id)));
      }
      for (const doc of visible) {
        const before = prev.get(doc.id);
        const known = before !== undefined && canSeeDocument(before, entry.userId);
        // Só uma versão mandada de novo segue: o que o Mestre escreve depois não aparece.
        if (!known || toSharedDocument(before).updatedAt !== doc.updatedAt) {
          this.send(entry.peerId, encodeDocumentPut(doc));
        }
      }
    }
  }

  /**
   * Manda um documento agora para toda a mesa (`'todos'`) ou para um jogador específico,
   * abrindo-o em tela cheia na tela de quem recebe (como a cutscene).
   */
  presentDocument(doc: StoredDocument, target: 'todos' | string): void {
    if (this.stopped || !isDocumentShared(doc)) return;
    this.documents.set(doc.id, doc);
    const message = encodeDocumentPut(toSharedDocument(doc), true);
    if (target === 'todos') {
      for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
    } else {
      this.sendTo([target], message);
    }
  }

  /** Onde ficam as imagens do mural: para entregar a quem pedir e guardar as que chegam. */
  keepMuralImages(store: MuralImageStore): void {
    this.muralImages = new MuralImages(
      store,
      () => this.mural,
      (peerId, data) => this.send(peerId, data),
    );
  }

  /** O mural como está no aparelho do Mestre. O que for novo segue para a mesa. */
  setMural(mural: Mural): void {
    if (!this.stopped) this.joinMural(mural, null);
  }

  /** Avisa o que os jogadores mudaram no mural (já conferido e repassado). */
  onMural(listener: (changes: Mural) => void): () => void {
    this.muralListeners.add(listener);
    return () => this.muralListeners.delete(listener);
  }

  /** Junta as mudanças e manda aos jogadores o que há de novo, exceto a `except`. */
  private joinMural(theirs: Mural, except: string | null): Mural {
    const before = this.mural;
    this.mural = mergeMural(before, theirs);
    const changes = muralChanges(before, this.mural);
    if (isEmptyMural(changes)) return changes;
    if (changes.removed.length > 0) this.muralImages?.prune();
    const messages = encodeMural(changes);
    for (const peerId of this.sheetOfPeer.keys()) {
      if (peerId !== except) for (const message of messages) this.send(peerId, message);
    }
    return changes;
  }

  private receiveMural(peerId: string, theirs: Mural): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const player = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!player || !this.pinning.allow(peerId)) return;
    const allowed = allowedMuralChanges(this.mural, theirs, {
      id: player.userId,
      name: player.displayName,
    });
    const changes = this.joinMural(allowed, peerId);
    if (isEmptyMural(changes)) return;
    for (const listener of this.muralListeners) listener(changes);
    void this.muralImages?.want(peerId);
  }

  /** O navio do bando como está no aparelho do Mestre. O que for novo segue para a mesa. */
  setShip(ship: Ship): void {
    if (!this.stopped) this.joinShip(ship, null);
  }

  /** Avisa o que os jogadores mudaram no navio (já conferido e repassado). */
  onShip(listener: (changes: Ship) => void): () => void {
    this.shipListeners.add(listener);
    return () => this.shipListeners.delete(listener);
  }

  /** Junta as mudanças e manda aos jogadores o que há de novo, exceto a `except`. */
  private joinShip(theirs: Ship, except: string | null): void {
    const before = this.ship;
    this.ship = mergeShip(before, theirs);
    const changes = shipChanges(before, this.ship);
    if (isEmptyShip(changes)) return;
    const message = encodeShip(changes);
    for (const peerId of this.sheetOfPeer.keys()) {
      if (peerId !== except) this.send(peerId, message);
    }
  }

  private receiveShip(peerId: string, theirs: Ship): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const player = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!player || !this.sailing.allow(peerId)) return;
    const before = this.ship;
    const { allowed, corrections } = reviewShipChanges(before, theirs, player.userId);
    this.joinShip(allowed, peerId);
    // O que foi recusado volta ao valor certo também para quem mandou.
    this.joinShip(corrections, null);
    const changes = shipChanges(before, this.ship);
    if (isEmptyShip(changes)) return;
    for (const listener of this.shipListeners) listener(changes);
  }

  /**
   * Mostra uma imagem à mesa em tela cheia (`null` fecha). O conteúdo só vai a quem pedir
   * (quem ainda não tem a imagem) e só o da imagem mostrada: ninguém baixa o resto da galeria.
   */
  setCutscene(info: Cutscene | null, data?: Uint8Array): void {
    if (this.stopped) return;
    this.cutscene = info && data ? { info, data } : null;
    this.imageRequests.clear();
    const message = encodeCutscene(this.cutscene?.info ?? null);
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /**
   * Toca (ou pausa, ou para, com `null`) a música da mesa. Como a cutscene, o conteúdo só vai
   * a quem pedir e só o da trilha atual. Trocar a trilha libera novos pedidos.
   */
  setMusic(state: MusicState | null, data?: Uint8Array): void {
    if (this.stopped) return;
    if (this.music?.state.track.hash !== state?.track.hash) this.trackRequests.clear();
    this.music = state && data ? { state, data } : null;
    const message = encodeMusic(this.music?.state ?? null);
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /** Troca a capa da campanha (`null`: sem capa) e avisa os jogadores online. */
  setCover(cover: Cover | null): void {
    if (this.stopped || (cover?.src ?? null) === (this.cover?.src ?? null)) return;
    this.cover = cover;
    const message = encodeCover(cover);
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /** As sessões marcadas pelo Mestre. A mesma versão não segue de novo. */
  setDates(dates: SessionDates): void {
    if (this.stopped || dates.updatedAt === this.dates?.updatedAt) return;
    this.dates = dates;
    const message = encodeDates(dates);
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /** O calendário do mundo (`null`: não tem). O que é só do Mestre não sai daqui. */
  setWorld(calendar: WorldCalendar | null): void {
    if (this.stopped) return;
    const message = encodeWorld(calendar && publicCalendar(calendar));
    // Mudou só o que é do Mestre: a mesa não recebe nada, nem fica sabendo.
    if (this.world && String(this.world) === String(message)) return;
    this.world = message;
    for (const peerId of this.sheetOfPeer.keys()) this.send(peerId, message);
  }

  /** Avisa quando um jogador diz se vai (com o ID e o nome com que está na mesa). */
  onReplies(listener: (replies: MemberReply[]) => void): () => void {
    this.replyListeners.add(listener);
    return () => this.replyListeners.delete(listener);
  }

  private receiveReplies(peerId: string, replies: SessionReply[]): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const player = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!player || !this.talk.allow(peerId)) return;
    const { userId, displayName: name } = player;
    const signed = replies.map((reply) => ({ ...reply, userId, name }));
    for (const listener of this.replyListeners) listener(signed);
  }

  /** Mensagens do chat de sessões anteriores (para quem entrar receber o contexto). */
  seedChat(messages: readonly ChatMessage[]): void {
    this.recentChat = messages.slice(-CHAT_LIMIT);
  }

  /**
   * Mensagem do Mestre no chat: vai para a mesa toda ou, num sussurro (`to`), só para
   * aquele jogador.
   */
  chat(message: ChatMessage): void {
    if (this.stopped || message.authorId !== this.campaign.gmId) return;
    this.rememberChat(message);
    this.deliverChat(message, null);
  }

  /** Avisa quando chega uma mensagem de um jogador (já conferida e repassada). */
  onChat(listener: (message: ChatMessage) => void): () => void {
    this.chatListeners.add(listener);
    return () => this.chatListeners.delete(listener);
  }

  private rememberChat(message: ChatMessage): void {
    this.recentChat = [...this.recentChat, message].slice(-CHAT_LIMIT);
  }

  /**
   * Envia a mensagem a quem pode vê-la, exceto `except` (quem a mandou): a mesa toda, ou só
   * o destinatário do sussurro. Sussurros para o Mestre não saem daqui.
   */
  private deliverChat(message: ChatMessage, except: string | null): void {
    const data = encodeChat([message]);
    for (const [peerId, sheetId] of this.sheetOfPeer) {
      const userId = this.entries.get(sheetId)?.userId;
      if (peerId === except || userId === undefined || !canSee(message, userId)) continue;
      this.send(peerId, data);
    }
  }

  private receiveChat(peerId: string, messages: ChatMessage[]): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const entry = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!entry) return;
    const known = new Set(this.recentChat.map((message) => message.id));
    for (const message of messages) {
      // Cada jogador só manda mensagens próprias (com o nome com que entrou), novas, e às
      // claras sussurra só ao Mestre (entre jogadores, o sussurro vai cifrado: `relayWhisper`).
      if (message.authorId !== entry.userId || message.authorName !== entry.displayName) continue;
      if (known.has(message.id)) continue;
      if (message.to !== undefined && message.to !== this.campaign.gmId) continue;
      if (!this.talk.allow(peerId)) continue;
      known.add(message.id);
      this.rememberChat(message);
      this.deliverChat(message, peerId);
      for (const listener of this.chatListeners) listener(message);
    }
  }

  /** Avisa quando um jogador rola (a rolagem já foi validada e repassada à mesa). */
  onRoll(listener: (entry: RollEntry) => void): () => void {
    this.rollListeners.add(listener);
    return () => this.rollListeners.delete(listener);
  }

  private remember(entry: RollEntry): void {
    this.recentRolls = [...this.recentRolls, entry].slice(-LOG_CATCH_UP);
  }

  /** Envia a rolagem a todos os jogadores online, exceto `except` (quem rolou). */
  private broadcast(entry: RollEntry, except: string | null): void {
    const message = encodeLog([entry]);
    for (const peerId of this.sheetOfPeer.keys()) {
      if (peerId !== except) this.send(peerId, message);
    }
  }

  private receiveRolls(peerId: string, entries: RollEntry[]): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const entry = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!entry) return;
    const known = new Set(this.recentRolls.map((roll) => roll.id));
    for (const roll of entries) {
      // Cada jogador só registra rolagens próprias, públicas e novas. Rolagem lacrada só entra
      // pela abertura do lacre, conferida (`receiveOpenings`).
      if (roll.authorId !== entry.userId || roll.secret || known.has(roll.id)) continue;
      if (roll.sealed !== undefined) continue;
      if (!this.rolling.allow(peerId)) continue;
      known.add(roll.id);
      this.remember(roll);
      this.broadcast(roll, peerId);
      for (const listener of this.rollListeners) listener(roll);
    }
  }

  /** Estado das fichas para salvar e continuar numa próxima sessão. */
  exportState(): Map<string, SavedSheetState> {
    return new Map(
      [...this.entries].map(([sheetId, entry]) => [
        sheetId,
        {
          userId: entry.userId,
          displayName: entry.displayName,
          state: Y.encodeStateAsUpdate(entry.doc),
          ...(this.seats.get(entry.userId) === sheetId && { seated: true }),
        },
      ]),
    );
  }

  /**
   * Apresentação do Mestre. Com `challenge` (o desafio do jogador) e uma identidade, vai
   * assinada; sem eles, é só uma declaração, que jogadores com a chave do Mestre ignoram.
   */
  private hello(challenge?: string): Hello {
    const { identity } = this.campaign;
    return {
      protocol: PROTOCOL_VERSION,
      role: 'mestre',
      campaignId: this.campaign.id,
      userId: this.campaign.gmId,
      displayName: this.campaign.gmName,
      ...(challenge !== undefined && {
        gmKey: identity.publicKey,
        proof: signChallenge(identity.secretKey, this.campaign.id, challenge, this.campaign.gmId),
      }),
    };
  }

  private receive(peerId: string, data: Uint8Array): void {
    if (this.stopped) return;
    const message = decodeMessage(data);
    if (!message) return;
    if (message.type === 'hello' && message.hello.role === 'jogador') {
      this.admit(peerId, message.hello);
    } else if (message.type === 'template-request') {
      const { template } = this.campaign;
      const { request } = message;
      if (!template || this.templateSent.has(peerId)) return;
      if (request.campaignId !== this.campaign.id || request.templateId !== template.id) return;
      this.templateSent.add(peerId);
      this.send(peerId, encodeTemplate(template));
    } else if (message.type === 'offer') {
      this.receiveOffer(peerId, message.offer);
    } else if (message.type === 'action') {
      const sheetId = this.sheetOfPeer.get(peerId);
      if (sheetId === undefined || !this.acting.allow(peerId)) return;
      for (const listener of this.actionListeners) listener(sheetId, message.action);
    } else if (message.type === 'duel-action') {
      const sheetId = this.sheetOfPeer.get(peerId);
      if (sheetId === undefined || !this.acting.allow(peerId)) return;
      for (const listener of this.duelListeners) listener(sheetId, message.action);
    } else if (message.type === 'stage-action') {
      const sheetId = this.sheetOfPeer.get(peerId);
      if (sheetId === undefined || !this.acting.allow(peerId)) return;
      for (const listener of this.stageListeners) listener(sheetId, message.action);
    } else if (message.type === 'replies') {
      this.receiveReplies(peerId, message.replies);
    } else if (message.type === 'image-request') {
      if (this.cutscene?.info.hash === message.hash) this.sendImage(peerId, message.hash);
      else if (this.sheetOfPeer.has(peerId)) void this.muralImages?.asked(peerId, message.hash);
    } else if (message.type === 'image-part') {
      void this.muralImages?.part(peerId, message);
    } else if (message.type === 'mural') {
      this.receiveMural(peerId, message.changes);
    } else if (message.type === 'ship') {
      this.receiveShip(peerId, message.changes);
    } else if (message.type === 'track-request') {
      this.sendTrack(peerId, message.hash);
    } else if (message.type === 'bye') {
      this.templateSent.delete(peerId);
      this.detach(peerId);
    } else if (message.type === 'log') {
      this.receiveRolls(peerId, message.entries);
    } else if (message.type === 'chat') {
      this.receiveChat(peerId, message.messages);
    } else if (message.type === 'whisper') {
      this.relayWhisper(peerId, message.whisper);
    } else if (message.type === 'seal') {
      this.receiveSeal(peerId, message.seal);
    } else if (message.type === 'sync') {
      const sheetId = this.sheetOfPeer.get(peerId);
      const entry = sheetId === undefined ? undefined : this.entries.get(sheetId);
      // Só o dono atual da ficha sincroniza esta ficha.
      if (!entry || message.sheetId !== sheetId) return;
      const reply = syncEncoder(sheetId);
      const headerLength = encoding.length(reply);
      try {
        syncProtocol.readSyncMessage(message.decoder, reply, entry.doc, peerId);
      } catch {
        return; // atualização Yjs malformada
      }
      if (encoding.length(reply) > headerLength) this.send(peerId, encoding.toUint8Array(reply));
    }
  }

  private admit(peerId: string, hello: Extract<Hello, { role: 'jogador' }>): void {
    const reject = (code: Reject['code'], message: string) =>
      this.send(peerId, encodeReject({ code, message }));

    if (hello.userId === this.campaign.gmId) return; // ninguém entra como jogador com o ID do Mestre
    // A prova de identidade vem antes de qualquer resposta: o jogador só dá ouvidos (inclusive
    // a recusas) a um Mestre autenticado. O HELLO pode se repetir; reenviar é inofensivo.
    this.send(peerId, encodeHello(this.hello(hello.challenge)));

    if (hello.campaignId !== this.campaign.id) {
      return reject('campanha-diferente', 'Este convite é de outra campanha.');
    }
    if (hello.templateId !== this.campaign.templateId) {
      return reject('sistema-diferente', 'A ficha não é do sistema desta campanha.');
    }
    const existing = this.entries.get(hello.sheetId);
    if (existing && existing.userId !== hello.userId) {
      return reject('ficha-de-outro', 'Esta ficha pertence a outro jogador da campanha.');
    }
    // Quem já está na mesa e volta com outra ficha não ocupa mais um lugar.
    const others = [...this.entries.values()].filter(
      (entry) => entry.peerId !== null && entry.userId !== hello.userId,
    );
    if (!existing && others.length >= this.maxPlayers) {
      return reject('sala-cheia', 'A sessão atingiu o limite de jogadores.');
    }

    // O participante trocou de ficha: solta a anterior.
    const previous = this.sheetOfPeer.get(peerId);
    if (previous !== undefined && previous !== hello.sheetId) this.detach(peerId);
    // Ou trocou por outra conexão, e a antiga ainda não caiu: a mais nova assume.
    const seat = this.seats.get(hello.userId);
    const before = seat === undefined ? undefined : this.entries.get(seat);
    if (seat !== hello.sheetId && before?.peerId) this.detach(before.peerId);
    this.seats.set(hello.userId, hello.sheetId);

    const entry = existing ?? this.createEntry(hello.sheetId, hello.userId, hello.displayName);
    const firstHello = entry.peerId !== peerId;
    // O mesmo jogador reconectando (outra aba, rede trocada): a conexão mais nova assume.
    if (entry.peerId !== null && entry.peerId !== peerId) this.sheetOfPeer.delete(entry.peerId);
    const peersChanged =
      firstHello ||
      entry.whisperKey !== hello.whisperKey ||
      entry.displayName !== hello.displayName;
    entry.peerId = peerId;
    entry.displayName = hello.displayName;
    entry.whisperKey = hello.whisperKey;
    this.sheetOfPeer.set(peerId, hello.sheetId);
    this.waitingPeers.delete(peerId);
    if (firstHello) {
      const { userId, displayName } = hello;
      this.seatedPeers.set(peerId, { userId, displayName, sent: new Map() });
    }
    if (peersChanged) this.shareWhisperPeers();

    const step1 = syncEncoder(hello.sheetId);
    syncProtocol.writeSyncStep1(step1, entry.doc);
    this.send(peerId, encoding.toUint8Array(step1));
    // O HELLO pode se repetir (o transporte reanuncia quem já está conectado): o histórico
    // vai uma vez por conexão.
    if (firstHello && this.recentRolls.length > 0) this.send(peerId, encodeLog(this.recentRolls));
    if (firstHello) {
      // A conversa recente que este jogador pode ver (a mesa e os sussurros dele).
      const visible = this.recentChat
        .filter((message) => canSee(message, hello.userId))
        .slice(-CHAT_CATCH_UP);
      if (visible.length > 0) this.send(peerId, encodeChat(visible));
    }
    // A capa vai sempre (mesmo nenhuma): o jogador apaga a antiga se o Mestre a removeu.
    if (firstHello) this.send(peerId, encodeCover(this.cover));
    if (firstHello && this.dates) this.send(peerId, encodeDates(this.dates));
    if (firstHello && this.world) this.send(peerId, this.world);
    if (firstHello && this.turnOrder) this.send(peerId, encodeTurn(this.turnOrder));
    // Sempre, mesmo nenhum: o duelo pode ter acabado enquanto ele esteve fora.
    if (firstHello) {
      this.send(peerId, encodeDuel(this.duel && duelView(this.duel, hello.sheetId)));
      for (const [id, src] of this.stagePictures) {
        this.send(peerId, encodeStagePicture({ id, src }));
      }
      this.send(peerId, encodeStage(this.stage));
    }
    if (firstHello && this.cutscene) this.send(peerId, encodeCutscene(this.cutscene.info));
    if (firstHello && this.music) this.send(peerId, encodeMusic(this.music.state));
    if (firstHello) {
      // Dados lacrados: o modo, os pedidos para ele, os lacres da mesa e o que já foi mandado
      // revelar (a abertura que ele guardou).
      if (this.sealMode) this.send(peerId, encodeSeal({ kind: 'modo', on: true }));
      for (const request of this.requests.values()) {
        if (request.to.includes(hello.userId)) {
          this.send(peerId, encodeSeal({ kind: 'pedido', request }));
        }
      }
      if (this.openSeals.length > 0) {
        this.send(peerId, encodeSeal({ kind: 'lacres', seals: this.openSeals }));
      }
      this.askToOpen(hello.userId);
    }
    if (firstHello) {
      // O diário inteiro a quem chega: a lista das que valem e cada entrada.
      this.send(peerId, encodeJournalKeep([...this.journal.keys()]));
      for (const entry of this.journal.values()) this.send(peerId, encodeJournalPut(entry));
      // Os documentos que este jogador pode ver (sem abrir em tela cheia na reconexão).
      const visibleDocs = documentsForPlayer([...this.documents.values()], hello.userId);
      this.send(peerId, encodeDocumentKeep(visibleDocs.map((doc) => doc.id)));
      for (const doc of visibleDocs) this.send(peerId, encodeDocumentPut(doc));
      // O mural inteiro: depois dele, o jogador manda o que fez enquanto estava fora.
      for (const message of encodeMural(this.mural, true)) this.send(peerId, message);
      this.send(peerId, encodeShip(this.ship, true));
      void this.muralImages?.want(peerId);
      this.showOffers(peerId);
    }
    this.notify();
  }

  /** Envia a imagem da cutscene, em partes, a um jogador da sessão que a pediu. */
  private sendImage(peerId: string, hash: string): void {
    const current = this.cutscene;
    if (!current || current.info.hash !== hash || !this.sheetOfPeer.has(peerId)) return;
    const asked = (this.imageRequests.get(peerId) ?? 0) + 1;
    if (asked > MAX_IMAGE_REQUESTS) return;
    this.imageRequests.set(peerId, asked);
    const parts = chunkImage(current.data);
    parts.forEach((part, index) =>
      this.send(peerId, encodeImagePart(hash, index, parts.length, part)),
    );
  }

  /** Envia a trilha atual, em partes, a um jogador da sessão que a pediu. */
  private sendTrack(peerId: string, hash: string): void {
    const current = this.music;
    if (!current || current.state.track.hash !== hash || !this.sheetOfPeer.has(peerId)) return;
    const asked = (this.trackRequests.get(peerId) ?? 0) + 1;
    if (asked > MAX_IMAGE_REQUESTS) return;
    this.trackRequests.set(peerId, asked);
    const parts = chunkBytes(current.data);
    parts.forEach((part, index) =>
      this.send(peerId, encodeTrackPart(hash, index, parts.length, part)),
    );
  }

  private createEntry(sheetId: string, userId: string, displayName: string): Entry {
    const entry: Entry = {
      doc: new Y.Doc(),
      userId,
      displayName,
      peerId: null,
      snapshot: undefined,
    };
    entry.doc.on('update', (update: Uint8Array, origin: unknown) => {
      entry.snapshot = undefined;
      // Alterações do Mestre (e de estados salvos) seguem para o dono da ficha.
      if (entry.peerId !== null && origin !== entry.peerId) {
        const message = syncEncoder(sheetId);
        syncProtocol.writeUpdate(message, update);
        this.send(entry.peerId, encoding.toUint8Array(message));
      }
      this.notify();
    });
    this.entries.set(sheetId, entry);
    return entry;
  }

  private detach(peerId: string): void {
    this.talk.forget(peerId);
    this.rolling.forget(peerId);
    this.pinning.forget(peerId);
    this.sailing.forget(peerId);
    this.taking.forget(peerId);
    this.seatedPeers.delete(peerId);
    if (this.waitingPeers.delete(peerId)) this.notify();
    this.muralImages?.forget(peerId);
    const sheetId = this.sheetOfPeer.get(peerId);
    if (sheetId === undefined) return;
    this.sheetOfPeer.delete(peerId);
    const entry = this.entries.get(sheetId);
    if (entry?.peerId === peerId) {
      entry.peerId = null;
      entry.whisperKey = undefined;
    }
    this.shareWhisperPeers();
    this.notify();
  }

  /** Cada jogador online recebe os outros (com chave) a quem pode sussurrar. */
  private shareWhisperPeers(): void {
    const online = [...this.entries.values()].filter(
      (entry) => entry.peerId !== null && entry.whisperKey !== undefined,
    );
    for (const entry of this.entries.values()) {
      if (entry.peerId === null) continue;
      const peers = online
        .filter((other) => other.userId !== entry.userId)
        .map((other) => ({
          userId: other.userId,
          displayName: other.displayName,
          key: other.whisperKey as string,
        }));
      this.send(entry.peerId, encodeWhisperPeers(peers));
    }
  }

  /**
   * Sussurro cifrado entre jogadores: o Mestre confere quem manda e repassa só a quem recebe.
   * Não guarda nem consegue ler.
   */
  private relayWhisper(peerId: string, whisper: SealedWhisper): void {
    const sheetId = this.sheetOfPeer.get(peerId);
    const sender = sheetId === undefined ? undefined : this.entries.get(sheetId);
    if (!sender || whisper.authorId !== sender.userId) return;
    if (whisper.authorName !== sender.displayName) return;
    if (!this.talk.allow(peerId)) return;
    const recipient = [...this.entries.values()].find(
      (entry) => entry.userId === whisper.to && entry.peerId !== null,
    );
    if (!recipient?.peerId || recipient.whisperKey === undefined) return;
    this.send(recipient.peerId, encodeWhisper(whisper));
  }

  private send(peerId: string, data: Uint8Array): void {
    if (!this.stopped) this.transport.send(peerId, data);
  }

  private notify(): void {
    for (const listener of this.listeners) listener();
  }
}
