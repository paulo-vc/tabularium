import { OfferBox } from './offer-box';
import {
  canSee,
  EMPTY_MURAL,
  EMPTY_SHIP,
  isEmptyShip,
  mergeShip,
  shipChanges,
  isEmptyMural,
  mergeMural,
  muralChanges,
  type Bonus,
  type ChatMessage,
  type Cover,
  MAX_TRACK_BYTES,
  type MusicState,
  sniffAudioMime,
  FieldValueSchema,
  type CharacterSheet,
  type FieldValue,
  type JournalEntry,
  type Cutscene,
  type Mural,
  type Ship,
  type PublicTracker,
  type DuelAction,
  type DuelView,
  type Stage,
  type StageAction,
  type StagePicture,
  type TurnAction,
  type RollEntry,
  type RollRequest,
  type RollSeal,
  type SharedDocument,
  type MemberReply,
  type SessionDates,
  type WorldCalendar,
} from '@tabula/domain';
import * as encoding from 'lib0/encoding';
import * as syncProtocol from 'y-protocols/sync';
import * as Y from 'yjs';
import {
  decodeMessage,
  encodeHello,
  encodeLog,
  encodeBye,
  encodeChat,
  encodeWhisper,
  encodeImageRequest,
  encodeMural,
  encodeShip,
  encodeAction,
  encodeDuelAction,
  encodeStageAction,
  encodeReplies,
  encodeTrackRequest,
  encodeSeal,
  PROTOCOL_VERSION,
  syncEncoder,
  type Hello,
  type Reject,
  type WhisperPeer,
} from './protocol';
import { newChallenge, verifyChallenge } from './identity';
import { FileAssembler } from './file-transfer';
import { ImageAssembler } from './image-transfer';
import { MuralImages, type MuralImageStore } from './mural-images';
import { BONUSES, readBonuses, reconcile, VALUES } from './sheet-doc';
import type { SealOpening } from './seal';
import { generateWhisperKeys, openWhisper, sealWhisper } from './whisper';
import type { ConnectionInfo, SyncTransport } from './transport';

export type ClientStatus =
  /** Na sala, esperando o Mestre aparecer. */
  | { state: 'procurando-mestre' }
  /** Mestre encontrado, trocando o estado inicial. */
  | { state: 'sincronizando' }
  /** Sincronizado: alterações vão para o Mestre na hora. */
  | { state: 'conectado' }
  /** O Mestre recusou a entrada (ex.: ficha de outro sistema). */
  | { state: 'recusado'; reason: Reject };

export interface ClientCampaign {
  id: string;
  gmId: string;
  /**
   * Chave pública do Mestre (do convite). Com ela, só é Mestre quem provar que a possui.
   * Sem ela (campanha em que a pessoa entrou antes da 1.0, com convite sem chave), a primeira
   * chave provada é fixada (`onGmKeyLearned`).
   */
  gmKey?: string;
}

/**
 * Como o Mestre foi reconhecido nesta conexão: `verificada`, provou possuir a chave do Mestre.
 * Um Mestre que não prova nunca é aceito.
 */
export type GmIdentity = 'verificada';

const LOCAL = Symbol('alteração local');

/** Valores alterados pelo Mestre, por ID de campo (já validados quanto ao formato). */
export type RemoteChanges = Record<string, FieldValue>;

export interface ClientCallbacks {
  /** O Mestre alterou valores da ficha (Fase 7a). */
  onRemoteChange?: (changes: RemoteChanges) => void;
  /** O Mestre mudou os bônus da ficha: a lista inteira, já validada. */
  onRemoteBonuses?: (bonuses: Bonus[]) => void;
  /** Rolagens da mesa chegaram (de outros jogadores, do Mestre ou do histórico recente). */
  onRolls?: (entries: RollEntry[]) => void;
  /** Mensagens do chat chegaram (da mesa, sussurros do Mestre ou o histórico recente). */
  onChat?: (messages: ChatMessage[]) => void;
  /** Outros jogadores online a quem dá para sussurrar (lista inteira, a cada mudança). */
  onWhisperPeers?: (peers: { userId: string; displayName: string }[]) => void;
  /** O que toca na mesa mudou (`null`: o Mestre parou a música). */
  onMusic?: (music: MusicState | null) => void;
  /** Chegou, completa e conferida, a trilha pedida com `requestTrack`. */
  onTrack?: (hash: string, data: Uint8Array) => void;
  /** Progresso da trilha que está chegando (partes recebidas, de quantas). */
  onTrackProgress?: (hash: string, received: number, total: number) => void;
  /** A capa da campanha (`null`: o Mestre não tem ou removeu). */
  onCover?: (cover: Cover | null) => void;
  /** As sessões marcadas pelo Mestre (ao entrar e quando mudam). */
  onDates?: (dates: SessionDates) => void;
  /** O calendário do mundo como a mesa o vê (`null`: o Mestre não tem ou apagou). */
  onWorld?: (calendar: WorldCalendar | null) => void;
  /** O duelo mudou, começou ou acabou (`null`). */
  onDuel?: (duel: DuelView | null) => void;
  /** O palco do combate mudou, abriu ou fechou (`null`). */
  onStage?: (stage: Stage | null) => void;
  /** Uma imagem do palco chegou, ou saiu. */
  onStagePicture?: (picture: StagePicture) => void;
  /** A ordem de turno do combate mudou (`null`: o Mestre encerrou o combate). */
  onTurnOrder?: (tracker: PublicTracker | null) => void;
  /** O Mestre compartilhou (ou alterou) uma entrada do diário. */
  onJournalEntry?: (entry: JournalEntry) => void;
  /** As entradas que continuam compartilhadas: as outras devem ser apagadas. */
  onJournalKeep?: (ids: string[]) => void;
  /** O Mestre enviou (ou atualizou) um documento; `present` indica abrir em tela cheia. */
  onDocument?: (document: SharedDocument, present: boolean) => void;
  /** Os documentos que continuam visíveis a este jogador: os outros devem ser apagados. */
  onDocumentKeep?: (ids: string[]) => void;
  /** O que mudou no mural: do Mestre ou, por ele, dos outros jogadores. */
  onMural?: (changes: Mural) => void;
  /** O que mudou no navio do bando, pelo Mestre ou pelos outros jogadores. */
  onShip?: (changes: Ship) => void;
  /** Onde ficam as imagens do mural neste aparelho. */
  muralStore?: MuralImageStore;
  /** O Mestre mostrou uma imagem à mesa (`null`: fechou). */
  onCutscene?: (cutscene: Cutscene | null) => void;
  /** Chegou, completa e conferida, a imagem pedida com `requestImage`. */
  onImage?: (hash: string, data: Uint8Array) => void;
  /** Dados lacrados ligados ou desligados pelo Mestre. */
  onSealMode?: (on: boolean) => void;
  /** O Mestre pediu uma rolagem a este jogador. */
  onRequest?: (request: RollRequest) => void;
  /** O Mestre encerrou a rolagem pedida. */
  onRequestEnd?: (id: string) => void;
  /** Lacres da mesa (rolagens escondidas até o Mestre revelar): novos ou ao entrar. */
  onSeals?: (seals: RollSeal[]) => void;
  /** O Mestre mandou revelar lacres deste jogador: responda com `openSeals`. */
  onRevealAsked?: (ids: string[]) => void;
  /** As fichas que o Mestre separou para este jogador (lista inteira, a cada mudança). */
  onOffers?: (sheets: CharacterSheet[]) => void;
  /** Campanha sem chave do Mestre: a primeira provada foi fixada e deve ser gravada. */
  onGmKeyLearned?: (gmKey: string) => void;
}

/**
 * Lado do jogador. Sincroniza a ficha dele (e só ela) com o Mestre.
 *
 * A ficha local (banco do dispositivo) é a fonte da verdade do jogador: `update()` recebe a
 * versão mais recente, e o documento recebe só a diferença. Para que essas escritas vençam
 * escritas antigas, o documento só é alterado depois de conhecer o estado mais recente:
 * um estado salvo de sessões anteriores, ou o estado do Mestre (após a primeira troca).
 *
 * O Mestre também pode alterar a ficha (Fase 7). Depois que o documento está pronto, o que
 * chega dele é entregue a `onRemoteChange` para gravar na ficha local; antes disso (primeira
 * conexão sem estado salvo), a ficha local prevalece e nada é entregue.
 */
export class SessionClient {
  private readonly doc = new Y.Doc();
  private latest: CharacterSheet;
  private ready: boolean;
  private gmPeer: string | null = null;
  private gmIdentity: GmIdentity | null = null;
  /** Chave do Mestre conhecida: a do convite ou a fixada na primeira prova. */
  private gmKey: string | undefined;
  /** Desafio desta conexão; a prova do Mestre só vale para ele (impede reaproveitar provas). */
  private readonly challenge = newChallenge();
  /** Participantes a quem o desafio já foi reenviado nesta conexão (ver `receive`). */
  private readonly challenged = new Set<string>();
  /** Cutscene atual (para saber qual imagem aceitar) e a imagem sendo recebida. */
  private cutscene: Cutscene | null = null;
  private assembler: ImageAssembler | null = null;
  /** A cópia do mural deste aparelho e o que o Mestre já tem dela. */
  private mural: Mural = EMPTY_MURAL;
  private muralAtGm: Mural = EMPTY_MURAL;
  /** O mural do Mestre chegou inteiro: o que mudar aqui segue na hora. */
  private muralLive = false;
  private readonly muralImages: MuralImages | null;
  /** O navio do bando funciona como o mural. */
  private ship: Ship = EMPTY_SHIP;
  private shipAtGm: Ship = EMPTY_SHIP;
  private shipLive = false;
  /** Se este jogador vai às sessões marcadas, e quando foi cada resposta que o Mestre já tem. */
  private replies: readonly MemberReply[] = [];
  private repliesAtGm: ReadonlyMap<string, number> | null = null;
  /** Música atual (para saber qual trilha aceitar) e a trilha sendo recebida. */
  private music: MusicState | null = null;
  private trackAssembler: FileAssembler | null = null;
  /** Chaves de sussurro desta conexão (nunca saem do aparelho, só a pública). */
  private readonly whisperKeys = generateWhisperKeys();
  /** Chave pública de cada jogador online, pelo ID (vinda do Mestre). */
  private whisperPeers = new Map<string, WhisperPeer>();
  /** Fichas que o Mestre separou para quem já está na mesa com outra. */
  private readonly offers = new OfferBox(() =>
    this.callbacks.onOffers?.(this.offers.list().map((offer) => offer.sheet)),
  );
  private current: ClientStatus = { state: 'procurando-mestre' };
  private readonly listeners = new Set<() => void>();
  private stopped = false;
  private failures = 0;
  private forgeries = 0;

  constructor(
    private readonly transport: SyncTransport,
    private readonly campaign: ClientCampaign,
    private readonly me: { userId: string; displayName: string },
    sheet: CharacterSheet,
    savedState?: Uint8Array,
    private readonly callbacks: ClientCallbacks = {},
  ) {
    this.latest = this.asMine(sheet);
    this.ready = false;
    this.gmKey = campaign.gmKey;
    this.muralImages = callbacks.muralStore
      ? new MuralImages(
          callbacks.muralStore,
          () => this.mural,
          (peerId, data) => !this.stopped && this.transport.send(peerId, data),
        )
      : null;
    if (savedState) {
      try {
        Y.applyUpdate(this.doc, savedState, LOCAL);
        this.ready = true;
        reconcile(this.doc, this.latest, LOCAL);
      } catch {
        // Estado salvo corrompido: começa do zero e espera o Mestre.
      }
    }
    this.doc.getMap<unknown>(VALUES).observe((event) => {
      const origin = event.transaction.origin;
      if (origin === LOCAL || !this.ready || this.stopped) return;
      const values = this.doc.getMap<unknown>(VALUES);
      const changes: RemoteChanges = {};
      for (const fieldId of event.keysChanged) {
        if (!values.has(fieldId)) continue; // remoções não apagam nada na ficha local
        const value = FieldValueSchema.safeParse(values.get(fieldId));
        if (value.success) changes[fieldId] = value.data;
      }
      if (Object.keys(changes).length > 0) this.callbacks.onRemoteChange?.(changes);
    });
    this.doc.getMap<unknown>(BONUSES).observe((event) => {
      if (event.transaction.origin === LOCAL || !this.ready || this.stopped) return;
      this.callbacks.onRemoteBonuses?.(readBonuses(this.doc));
    });
    this.doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin === this.gmPeer || this.gmPeer === null || this.stopped) return;
      if (this.current.state === 'recusado') return;
      const message = syncEncoder(this.latest.id);
      syncProtocol.writeUpdate(message, update);
      this.transport.send(this.gmPeer, encoding.toUint8Array(message));
    });
  }

  start(): void {
    const peers = new Set<string>();
    const greet = (peerId: string) => this.transport.send(peerId, encodeHello(this.hello()));
    this.transport.setSeeking?.(true);
    this.transport.setHandlers({
      onPeerJoin: (peerId) => {
        peers.add(peerId);
        greet(peerId);
      },
      onPeerLeave: (peerId) => {
        peers.delete(peerId);
        this.challenged.delete(peerId);
        if (peerId !== this.gmPeer) return;
        this.gmPeer = null;
        this.leaveTable(peerId);
        this.setWhisperPeers([]);
        if (this.current.state === 'recusado') return;
        this.setStatus({ state: 'procurando-mestre' });
        // O Mestre pode seguir ao alcance por outro caminho, que ficou de reserva.
        for (const other of peers) greet(other);
      },
      onMessage: (peerId, data) => this.receive(peerId, data),
      onConnectionFailure: () => {
        this.failures++;
        for (const listener of this.listeners) listener();
      },
    });
  }

  /**
   * Quantas conexões diretas falharam. Enquanto o Mestre não aparece, um valor maior que
   * zero indica rede restritiva (não adianta só esperar).
   */
  connectionFailures(): number {
    return this.failures;
  }

  async stop(): Promise<void> {
    // Avisa a saída: a conexão pode continuar aberta (o app mantém a sala por um tempo).
    if (this.gmPeer !== null) this.transport.send(this.gmPeer, encodeBye());
    this.stopped = true;
    this.gmPeer = null;
    await this.transport.leave();
  }

  /**
   * Pede ao Mestre a imagem da cutscene atual (quem ainda não a tem). Só vale para a imagem
   * mostrada agora; ela chega em `onImage`, conferida.
   */
  requestImage(hash: string): void {
    if (this.gmPeer === null || this.stopped || this.cutscene?.hash !== hash) return;
    this.assembler = new ImageAssembler(this.cutscene);
    this.transport.send(this.gmPeer, encodeImageRequest(hash));
  }

  /**
   * Pede ao Mestre a trilha da música atual (quem ainda não a tem). Chega em `onTrack`,
   * conferida (hash, tamanho e tipo real do áudio).
   */
  requestTrack(hash: string): void {
    const track = this.music?.track;
    if (this.gmPeer === null || this.stopped || !track || track.hash !== hash) return;
    this.trackAssembler = new FileAssembler(
      track,
      (bytes) => bytes.byteLength <= MAX_TRACK_BYTES && sniffAudioMime(bytes) === track.mime,
    );
    this.transport.send(this.gmPeer, encodeTrackRequest(hash));
  }

  /** A cópia do mural neste aparelho. O que for novo segue para a mesa (já ou ao conectar). */
  setMural(mural: Mural): void {
    this.mural = mergeMural(this.mural, mural);
    this.muralImages?.prune();
    this.sendMural();
  }

  /** A cópia do navio do bando neste aparelho. O que for novo segue para a mesa. */
  setShip(ship: Ship): void {
    this.ship = mergeShip(this.ship, ship);
    this.sendShip();
  }

  private sendShip(): void {
    if (!this.shipLive || this.gmPeer === null || this.stopped) return;
    const changes = shipChanges(this.shipAtGm, this.ship);
    if (isEmptyShip(changes)) return;
    this.shipAtGm = mergeShip(this.shipAtGm, changes);
    this.transport.send(this.gmPeer, encodeShip(changes));
  }

  /** As respostas deste aparelho. As novas seguem ao Mestre (já ou quando ele mandar as datas). */
  setReplies(replies: readonly MemberReply[]): void {
    this.replies = replies;
    this.sendReplies();
  }

  /** No combate: as ações gastas no turno, ou que ele terminou. */
  act(action: TurnAction): void {
    if (this.gmPeer !== null) this.transport.send(this.gmPeer, encodeAction(action));
  }

  /** Joga no duelo, ou pede um. */
  duel(action: DuelAction): void {
    if (this.gmPeer !== null) this.transport.send(this.gmPeer, encodeDuelAction(action));
  }

  /** Mexe no personagem deste jogador, no palco. */
  playStage(action: StageAction): void {
    if (this.gmPeer !== null) this.transport.send(this.gmPeer, encodeStageAction(action));
  }

  private sendReplies(): void {
    const sent = this.repliesAtGm;
    if (!sent || this.gmPeer === null || this.stopped) return;
    const news = this.replies.filter((reply) => sent.get(reply.sessionId) !== reply.at);
    if (news.length === 0) return;
    this.repliesAtGm = new Map([...sent, ...news.map((r) => [r.sessionId, r.at] as const)]);
    this.transport.send(
      this.gmPeer,
      encodeReplies(
        news.map(({ sessionId, startsAt, attendance, at }) => ({
          sessionId,
          startsAt,
          attendance,
          at,
        })),
      ),
    );
  }

  private receiveShip(changes: Ship, done: boolean): void {
    this.shipAtGm = mergeShip(this.shipAtGm, changes);
    const before = this.ship;
    this.ship = mergeShip(before, changes);
    const news = shipChanges(before, this.ship);
    if (!isEmptyShip(news)) this.callbacks.onShip?.(news);
    if (!done) return;
    this.shipLive = true;
    this.sendShip();
  }

  /** Se o mural está ao vivo: o do Mestre chegou inteiro, e as mudanças vão e vêm na hora. */
  muralIsLive(): boolean {
    return this.muralLive;
  }

  private sendMural(): void {
    if (!this.muralLive || this.gmPeer === null || this.stopped) return;
    const changes = muralChanges(this.muralAtGm, this.mural);
    if (isEmptyMural(changes)) return;
    this.muralAtGm = mergeMural(this.muralAtGm, changes);
    for (const message of encodeMural(changes)) this.transport.send(this.gmPeer, message);
  }

  private receiveMural(peerId: string, changes: Mural, done: boolean): void {
    this.muralAtGm = mergeMural(this.muralAtGm, changes);
    const before = this.mural;
    this.mural = mergeMural(before, changes);
    const news = muralChanges(before, this.mural);
    if (!isEmptyMural(news)) this.callbacks.onMural?.(news);
    if (news.removed.length > 0) this.muralImages?.prune();
    void this.muralImages?.want(peerId);
    if (!done) return;
    this.muralLive = true;
    this.sendMural();
    for (const listener of this.listeners) listener();
  }

  /** Pega uma ficha separada para este jogador (`copyId`: o ID da cópia neste aparelho). */
  takeOffer(sheetId: string, copyId?: string): Promise<CharacterSheet | null> {
    const peer = this.gmPeer;
    if (peer === null || this.stopped) return Promise.resolve(null);
    return this.offers.take(sheetId, copyId, (data) => this.transport.send(peer, data));
  }

  private leaveTable(peerId: string): void {
    this.offers.clear();
    this.muralLive = false;
    this.muralAtGm = EMPTY_MURAL;
    this.muralImages?.forget(peerId);
    this.shipLive = false;
    this.shipAtGm = EMPTY_SHIP;
    this.repliesAtGm = null;
  }

  /** Caminho e latência da conexão com o Mestre (`null` sem Mestre ou sem medida). */
  async connectionInfo(): Promise<ConnectionInfo | null> {
    if (this.gmPeer === null || this.stopped || !this.transport.connectionInfo) return null;
    return this.transport.connectionInfo(this.gmPeer);
  }

  status(): ClientStatus {
    return this.current;
  }

  /**
   * Quantas vezes alguém se apresentou como Mestre com uma prova inválida (chave errada
   * ou assinatura que não confere). Indica tentativa de se passar por ele.
   */
  impersonations(): number {
    return this.forgeries;
  }

  /** Como o Mestre atual foi reconhecido (`null` enquanto não há Mestre). */
  identity(): GmIdentity | null {
    return this.gmPeer === null ? null : this.gmIdentity;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** A ficha local mudou: envia a diferença (ou guarda até a primeira sincronização). */
  update(sheet: CharacterSheet): void {
    this.latest = this.asMine(sheet);
    if (this.ready) reconcile(this.doc, this.latest, LOCAL);
  }

  /**
   * Na mesa, a ficha é de quem joga com ela. A que veio de um arquivo guarda o dono de quem a
   * exportou, e o Mestre recusa fichas de outra pessoa (nunca a mostraria).
   */
  private asMine(sheet: CharacterSheet): CharacterSheet {
    return sheet.ownerId === this.me.userId ? sheet : { ...sheet, ownerId: this.me.userId };
  }

  /**
   * Envia uma rolagem ao Mestre, que a repassa à mesa.
   * @returns `false` se não está conectado (a rolagem fica só neste aparelho).
   */
  roll(entry: RollEntry): boolean {
    if (this.gmPeer === null || this.current.state !== 'conectado' || this.stopped) return false;
    this.transport.send(this.gmPeer, encodeLog([entry]));
    return true;
  }

  /**
   * Envia o lacre de uma rolagem ao Mestre (o resultado fica neste aparelho até a revelação).
   * @returns `false` se não está conectado.
   */
  seal(seal: RollSeal): boolean {
    if (this.gmPeer === null || this.current.state !== 'conectado' || this.stopped) return false;
    this.transport.send(this.gmPeer, encodeSeal({ kind: 'lacres', seals: [seal] }));
    return true;
  }

  /** Abre lacres que o Mestre mandou revelar. */
  openSeals(openings: SealOpening[]): boolean {
    if (this.gmPeer === null || this.stopped || openings.length === 0) return false;
    this.transport.send(this.gmPeer, encodeSeal({ kind: 'abrir', openings }));
    return true;
  }

  /**
   * Envia uma mensagem do chat ao Mestre, que a repassa à mesa (ou só a lê, num sussurro).
   * @returns `false` se não está conectado.
   */
  chat(message: ChatMessage): boolean {
    if (this.gmPeer === null || this.current.state !== 'conectado' || this.stopped) return false;
    this.transport.send(this.gmPeer, encodeChat([message]));
    return true;
  }

  /**
   * Sussurra para outro jogador, cifrado: o Mestre repassa, mas não lê.
   * @returns `false` se não está conectado ou o jogador não está (ou não aceita sussurros).
   */
  async whisper(message: ChatMessage & { to: string; toName: string }): Promise<boolean> {
    const peer = this.whisperPeers.get(message.to);
    if (!peer) return false;
    const sealed = await sealWhisper(this.whisperKeys, peer.key, message);
    if (!sealed || this.gmPeer === null || this.current.state !== 'conectado' || this.stopped) {
      return false;
    }
    this.transport.send(this.gmPeer, encodeWhisper(sealed));
    return true;
  }

  private setWhisperPeers(peers: WhisperPeer[]): void {
    this.whisperPeers = new Map(peers.map((peer) => [peer.userId, peer]));
    this.callbacks.onWhisperPeers?.(
      peers.map(({ userId, displayName }) => ({ userId, displayName })),
    );
  }

  /** Estado do documento, para salvar e continuar numa próxima sessão. */
  exportState(): Uint8Array {
    return Y.encodeStateAsUpdate(this.doc);
  }

  private hello(): Hello {
    return {
      protocol: PROTOCOL_VERSION,
      role: 'jogador',
      campaignId: this.campaign.id,
      userId: this.me.userId,
      displayName: this.me.displayName,
      sheetId: this.latest.id,
      templateId: this.latest.templateRef.id,
      challenge: this.challenge,
      whisperKey: this.whisperKeys.publicKey,
    };
  }

  private receive(peerId: string, data: Uint8Array): void {
    if (this.stopped) return;
    const message = decodeMessage(data);
    if (!message) return;

    if (message.type === 'hello') {
      const { hello } = message;
      if (hello.role !== 'mestre' || hello.userId !== this.campaign.gmId) return;
      if (hello.campaignId !== this.campaign.id || this.current.state === 'recusado') return;
      const identity = this.authenticate(hello);
      if (identity === null) {
        // Apresentou-se como Mestre sem prova. O primeiro HELLO deste jogador (com o
        // desafio) pode ter se perdido: o Mestre entrou na sala antes de começar a escutar,
        // como ao recarregar a página. Reenvia o desafio, uma vez por conexão; o Mestre
        // verdadeiro responde com a prova, e um impostor continua sem conseguir.
        if (hello.proof === undefined && !this.challenged.has(peerId)) {
          this.challenged.add(peerId);
          this.transport.send(peerId, encodeHello(this.hello()));
        }
        return;
      }
      // Já conectado ao Mestre por uma camada ativa: ignora o segundo caminho paralelo
      // (evita alternar o peer no meio da sessão; só troca se o atual cair).
      if (this.gmPeer !== null && this.gmPeer !== peerId) return;
      const isNew = this.gmPeer !== peerId;
      this.gmPeer = peerId;
      this.gmIdentity = identity;
      if (isNew) {
        this.setStatus({ state: this.ready ? 'conectado' : 'sincronizando' });
        const step1 = syncEncoder(this.latest.id);
        syncProtocol.writeSyncStep1(step1, this.doc);
        this.transport.send(peerId, encoding.toUint8Array(step1));
      }
      return;
    }

    if (peerId !== this.gmPeer) return; // estrela: só o Mestre fala com o jogador

    if (message.type === 'reject') {
      this.setStatus({ state: 'recusado', reason: message.reject });
      return;
    }

    if (message.type === 'bye') {
      // O Mestre encerrou a sessão (a conexão pode continuar aberta).
      this.gmPeer = null;
      this.leaveTable(peerId);
      this.challenged.delete(peerId);
      if (this.current.state !== 'recusado') this.setStatus({ state: 'procurando-mestre' });
      return;
    }

    if (message.type === 'log') {
      this.callbacks.onRolls?.(message.entries);
      return;
    }

    if (message.type === 'seal') {
      const seal = message.seal;
      if (seal.kind === 'modo') this.callbacks.onSealMode?.(seal.on);
      else if (seal.kind === 'pedido' && seal.request.to.includes(this.me.userId)) {
        this.callbacks.onRequest?.(seal.request);
      } else if (seal.kind === 'fim-pedido') this.callbacks.onRequestEnd?.(seal.id);
      else if (seal.kind === 'lacres') this.callbacks.onSeals?.(seal.seals);
      else if (seal.kind === 'revelar') this.callbacks.onRevealAsked?.(seal.ids);
      return;
    }

    if (message.type === 'music') {
      this.music = message.music;
      if (this.trackAssembler?.hash !== message.music?.track.hash) this.trackAssembler = null;
      this.callbacks.onMusic?.(message.music);
      return;
    }

    if (message.type === 'track-part') {
      const assembler = this.trackAssembler;
      const track = assembler?.add(message.hash, message.index, message.total, message.data);
      if (track) {
        this.trackAssembler = null;
        this.callbacks.onTrack?.(message.hash, track);
      } else if (assembler?.hash === message.hash) {
        const { received, total } = assembler.progress();
        this.callbacks.onTrackProgress?.(message.hash, received, total);
      }
      return;
    }

    if (message.type === 'cover') {
      this.callbacks.onCover?.(message.cover);
      return;
    }

    if (message.type === 'whisper-peers') {
      if (peerId !== this.gmPeer) return;
      this.setWhisperPeers(message.peers.filter((peer) => peer.userId !== this.me.userId));
      return;
    }

    if (message.type === 'whisper') {
      const sealed = message.whisper;
      const sender = this.whisperPeers.get(sealed.authorId);
      if (peerId !== this.gmPeer || sealed.to !== this.me.userId || !sender) return;
      void openWhisper(this.whisperKeys, sender.key, sealed).then((opened) => {
        if (opened && !this.stopped) this.callbacks.onChat?.([opened]);
      });
      return;
    }

    if (message.type === 'chat') {
      // Só o que este jogador pode ver (o Mestre já filtra; aqui, por garantia).
      const visible = message.messages.filter((m) => canSee(m, this.me.userId));
      if (visible.length > 0) this.callbacks.onChat?.(visible);
      return;
    }

    if (message.type === 'cutscene') {
      this.cutscene = message.cutscene;
      if (this.assembler?.hash !== message.cutscene?.hash) this.assembler = null;
      this.callbacks.onCutscene?.(message.cutscene);
      return;
    }

    if (message.type === 'image-part') {
      const image = this.assembler?.add(message.hash, message.index, message.total, message.data);
      if (image) {
        this.assembler = null;
        this.callbacks.onImage?.(message.hash, image);
      }
      void this.muralImages?.part(peerId, message);
      return;
    }

    if (message.type === 'image-request') {
      void this.muralImages?.asked(peerId, message.hash);
      return;
    }

    if (message.type === 'mural') {
      this.receiveMural(peerId, message.changes, message.done);
      return;
    }

    if (message.type === 'ship') {
      this.receiveShip(message.changes, message.done);
      return;
    }

    if (message.type === 'journal-put') {
      this.callbacks.onJournalEntry?.(message.entry);
      return;
    }

    if (message.type === 'journal-keep') {
      this.callbacks.onJournalKeep?.(message.ids);
      return;
    }

    if (message.type === 'document-put') {
      this.callbacks.onDocument?.(message.document, message.present);
      return;
    }

    if (message.type === 'document-keep') {
      this.callbacks.onDocumentKeep?.(message.ids);
      return;
    }

    if (message.type === 'offer') {
      this.offers.receive(message.offer);
      return;
    }

    if (message.type === 'dates') {
      this.callbacks.onDates?.(message.dates);
      this.repliesAtGm ??= new Map();
      this.sendReplies();
      return;
    }

    if (message.type === 'world') {
      this.callbacks.onWorld?.(message.calendar);
      return;
    }

    if (message.type === 'duel') {
      this.callbacks.onDuel?.(message.duel);
      return;
    }

    if (message.type === 'stage') {
      this.callbacks.onStage?.(message.stage);
      return;
    }

    if (message.type === 'stage-picture') {
      this.callbacks.onStagePicture?.(message.picture);
      return;
    }

    if (message.type === 'turn') {
      this.callbacks.onTurnOrder?.(message.tracker);
      return;
    }

    if (message.type !== 'sync' || message.sheetId !== this.latest.id) return;
    const reply = syncEncoder(this.latest.id);
    const headerLength = encoding.length(reply);
    let messageType: number;
    try {
      messageType = syncProtocol.readSyncMessage(message.decoder, reply, this.doc, peerId);
    } catch {
      return; // atualização malformada
    }
    if (encoding.length(reply) > headerLength)
      this.transport.send(peerId, encoding.toUint8Array(reply));

    if (messageType === syncProtocol.messageYjsSyncStep2) {
      if (!this.ready) {
        this.ready = true;
        // Agora o documento conhece o estado do Mestre: escrever a diferença vence o antigo.
        reconcile(this.doc, this.latest, LOCAL);
      }
      this.setStatus({ state: 'conectado' });
    }
  }

  /**
   * Confere quem se apresenta como Mestre. Devolve `null` se não deve ser aceito: só a prova
   * do desafio desta conexão vale, com a chave do convite. Sem chave conhecida (convite de
   * antes da 1.0), a primeira chave provada passa a ser a da campanha.
   */
  private authenticate(hello: Extract<Hello, { role: 'mestre' }>): GmIdentity | null {
    const { gmKey, proof } = hello;
    if (gmKey !== undefined && proof !== undefined) {
      const genuine =
        (this.gmKey === undefined || gmKey === this.gmKey) &&
        verifyChallenge(gmKey, proof, this.campaign.id, this.challenge, this.campaign.gmId);
      if (!genuine) {
        this.forgeries++;
        for (const listener of this.listeners) listener();
        return null;
      }
      if (this.gmKey === undefined) {
        this.gmKey = gmKey;
        this.callbacks.onGmKeyLearned?.(gmKey);
      }
      return 'verificada';
    }
    return null;
  }

  private setStatus(status: ClientStatus): void {
    this.current = status;
    this.transport.setSeeking?.(status.state === 'procurando-mestre');
    for (const listener of this.listeners) listener();
  }
}
