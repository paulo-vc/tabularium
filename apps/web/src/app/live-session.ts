import {
  mergeMural,
  type Mural,
  type MuralRepository,
  mergeShip,
  type Ship,
  type ShipRepository,
  addReply,
  receiveDates,
  type Schedule,
  type ScheduleRepository,
  type WorldCalendarRepository,
  type MusicState,
  RECEIVED_TRACKS_BYTES,
  type TrackRepository,
  BonusSchema,
  type Bonus,
  type ChatMessage,
  type ChatRepository,
  CHAT_TEXT_LIMIT,
  ChatMessageSchema,
  parseChatInput,
  inviteFor,
  err,
  followSheets,
  linkedSheetId,
  ok,
  INITIATIVE_RANGE,
  parseDice,
  updateCombatant,
  canPlayCard,
  changeTurn,
  dealCard,
  FRESH_TURN,
  LiveDuelSchema,
  passTurn,
  playDuel,
  publicView,
  TrackerSchema,
  type PublicTracker,
  type DuelAction,
  type DuelSide,
  type DuelView,
  type LiveDuel,
  type Stage,
  type StageAction,
  type TurnAction,
  type TurnSpent,
  type Tracker,
  roleOf,
  rollDice,
  valueProblem,
  withCover,
  withGmKey,
  takeOffer,
  type Cover,
  type DieRoller,
  type RollEntry,
  type RollLogRepository,
  type RollRequest,
  type Campaign,
  type CharacterSheet,
  type CompiledTemplate,
  type CustomDie,
  type FieldValue,
  type SecretValuesRepository,
  type CampaignRepository,
  type DeviceRepository,
  type GmKeyRepository,
  sharedEntries,
  sideOf,
  type JournalRepository,
  type DocumentRepository,
  type SharedDocument,
  type StoredDocument,
  type Cutscene,
  type ImageRepository,
  type Issue,
  type Result,
  type SessionStateRepository,
  type SheetRepository,
} from '@tabula/domain';
import {
  watchOffers,
  type OffersState,
  type OfferWatch,
  fetchTemplate,
  SessionClient,
  SessionHost,
  type ClientStatus,
  type GmIdentity,
  type GmKeyPair,
  type HostPlayer,
  type MuralImageStore,
  type RemoteChanges,
  type SavedSheetState,
  type ConnectionInfo,
  type SyncTransport,
  fetchInviteByCode,
  inviteLobbyRoom,
  serveInviteLobby,
  shortInviteCode,
  type InviteLobbyResult,
  sealRoll,
} from '@tabula/sync';
import { liveQuery, type Subscription } from 'dexie';
import type { ZodType } from 'zod';
import type { TemplateCatalog } from './catalog';
import { ensureGmIdentity } from './gm-identity';
import type { FileService, ImportResult } from './files';
import { changeMural, separateNewCards, storeMuralImage } from './mural';
import type { Clock } from './sheets';
import { TransportPool, type TransportFactory } from './transport-pool';
import {
  GM_SEALS_KEY,
  NO_PLAYER_SEALS,
  playerSealsKey,
  readGmSeals,
  readMine,
  writeGmSeals,
  writeMine,
  type GmRequest,
  type GmSeals,
  type PlayerSeals,
  type StoredMine,
} from './seal-state';

export type { TransportFactory };

/** Estado da sessão ao vivo deste dispositivo (no máximo uma por vez). */
/** Uma jogada no palco, na ordem em que chegou. */
export interface StageCall {
  n: number;
  sheetId: string;
  action: StageAction;
}

export type LiveSession =
  | { kind: 'nenhuma' }
  | {
      kind: 'mestre';
      campaignId: string;
      players: HostPlayer[];
      /** Quem está com a campanha aberta e ainda não tem ficha. */
      waiting: { userId: string; displayName: string }[];
      connectionFailures: number;
      /** Ordem de turno completa (com os ocultos), ou `null` fora de combate. */
      initiative: Tracker | null;
      /** O duelo de cartas em curso, com as mãos dos dois, ou `null`. */
      duel: LiveDuel | null;
      /** As fichas que pediram um duelo. */
      duelCalls: readonly string[];
      /** O que os jogadores fizeram no palco e a mesa do Mestre ainda não aplicou. */
      stageCalls: readonly StageCall[];
      /** Caminho e latência da conexão com cada jogador online, por ficha. */
      connections: Record<string, ConnectionInfo>;
      /** Imagem que o Mestre está mostrando à mesa (cutscene), ou `null`. */
      cutscene: Cutscene | null;
      /** Música que toca na mesa, ou `null`. */
      music: MusicState | null;
      /** Dados lacrados: o modo, a rolagem pedida e os lacres fechados. */
      seals: GmSeals;
    }
  | {
      kind: 'jogador';
      campaignId: string;
      sheetId: string;
      /** Este jogador (para reconhecer a própria vez na ordem de turno). */
      userId: string;
      status: ClientStatus;
      connectionFailures: number;
      /** Como o Mestre foi reconhecido (`null` enquanto não há Mestre conectado). */
      gmIdentity: GmIdentity | null;
      /** Tentativas de se passar pelo Mestre (prova inválida) nesta sessão. */
      impersonations: number;
      /** Ordem de turno como o Mestre a mostra (sem os ocultos), ou `null` fora de combate. */
      initiative: PublicTracker | null;
      /** O duelo de cartas da mesa, como este jogador o vê, ou `null`. */
      duel: DuelView | null;
      /** O palco do combate, com o que a mesa vê, e as imagens dele. */
      stage: Stage | null;
      stagePictures: ReadonlyMap<string, string>;
      /** Outros jogadores online, a quem dá para sussurrar (cifrado, o Mestre não lê). */
      peers: { userId: string; displayName: string }[];
      /** Desde quando procura o Mestre (`null` quando conectado), para mostrar o tempo. */
      searchingSince: number | null;
      /** Quanto levou a última conexão com o Mestre, em ms. */
      connectedInMs: number | null;
      /** Caminho e latência da conexão com o Mestre. */
      connection: ConnectionInfo | null;
      /**
       * Imagem que o Mestre está mostrando (`ready`: já está neste aparelho; `since`: quando
       * chegou, para distinguir a mesma imagem mostrada de novo), ou `null`.
       */
      cutscene: { info: Cutscene; ready: boolean; since: number } | null;
      /**
       * Documento que o Mestre acabou de mandar para abrir na tela (`since`: quando chegou,
       * para distinguir o mesmo documento enviado de novo), ou `null`.
       */
      presentedDocument: { doc: SharedDocument; since: number } | null;
      /** O mural do Mestre já chegou: o que cada um muda aparece para todos na hora. */
      muralLive: boolean;
      /**
       * Música da mesa: o estado mandado pelo Mestre, se a trilha já está neste aparelho
       * (`ready`), o progresso do download (`received` de `total` partes) e quando o estado
       * chegou (`since`, para continuar do ponto certo).
       */
      music: {
        state: MusicState;
        ready: boolean;
        since: number;
        received?: number;
        total?: number;
        /** A trilha não foi baixada: este aparelho desligou "Baixar músicas". */
        skipped?: boolean;
      } | null;
      /** Fichas que o Mestre separou para este jogador, que já está com outra. */
      offers: CharacterSheet[];
      /** Última alteração feita pelo Mestre na ficha (IDs dos campos), para avisar o jogador. */
      gmChange?: { fieldIds: string[]; count: number };
      /** Dados lacrados: o modo, o pedido do Mestre e os lacres da mesa. */
      seals: PlayerSeals;
    };

/** Resultado de pedir o sistema ao Mestre: instalado, recusado pela instalação, ou sem resposta. */
export type TemplateReceipt =
  | ImportResult
  | { ok: false; reason: 'mestre-ausente' | 'falha-de-conexao' | 'cancelado' | 'campanha-ausente' };

/** Pausa antes de salvar o estado da sessão (as alterações chegam em rajadas). */
const SAVE_DELAY = 2000;

/** Espera para mandar o que mudou no mural: arrastar e escrever mudam em rajadas. */
const MURAL_SEND_DELAY = 120;

const IDLE: LiveSession = { kind: 'nenhuma' };

/** De quanto em quanto tempo medir a conexão (caminho e latência) durante a sessão. */
const MEASURE_EVERY_MS = 5000;

/** Onde a ordem de turno do Mestre fica salva, junto do estado da sessão. */
const INITIATIVE_KEY = 'iniciativa';
/** E o duelo. */
const DUEL_KEY = 'duelo';
/** Quantas jogadas no palco esperam a mesa do Mestre abrir, e quantas imagens ele tem. */
const STAGE_CALLS_MAX = 50;
const STAGE_PICTURES_MAX = 60;

/** Lê a ordem de turno ou o duelo salvo; qualquer coisa inválida vira nenhum. */
function readSaved<T>(schema: ZodType<T>, bytes: Uint8Array | undefined): T | null {
  if (!bytes) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Liga o motor de sincronização ao banco local e ao transporte. Expõe um retrato imutável
 * (`getSnapshot`) e avisos de mudança (`subscribe`), no formato do `useSyncExternalStore`.
 */
export class LiveSessionManager {
  private snapshot: LiveSession = IDLE;
  private readonly listeners = new Set<() => void>();
  private active: {
    stop: () => Promise<void>;
    save: () => Promise<void>;
    /** Só na sessão do Mestre: altera a ficha de um jogador. */
    setPlayerValues?: (sheetId: string, values: Record<string, FieldValue>) => boolean;
    /** Só na sessão do Mestre: troca os bônus da ficha de um jogador. */
    setPlayerBonuses?: (sheetId: string, bonuses: Bonus[]) => boolean;
    /** Só na sessão do Mestre: tira da mesa quem está offline. */
    removePlayer?: (userId: string) => Promise<boolean>;
    campaignId: string;
    /** Quem rola nesta sessão (nome exibido no registro). */
    author: { id: string; name: string };
    /** Envia a rolagem à mesa (o Mestre não envia as secretas). */
    shareRoll: (entry: RollEntry) => void;
    /** Envia a mensagem do chat (`false`: sem conexão com o Mestre). */
    shareChat: (message: ChatMessage) => boolean | Promise<boolean>;
    /** Só na sessão do Mestre: troca a ordem de turno. */
    setInitiative?: (tracker: Tracker | null) => void;
    /** Só na sessão do jogador: as ações gastas no turno, ou que ele terminou. */
    act?: (action: TurnAction) => void;
    /** Só na sessão do jogador: joga no duelo, ou pede um. */
    playDuel?: (action: DuelAction) => void;
    /** Só na sessão do Mestre: troca o duelo da mesa. */
    setDuel?: (duel: LiveDuel | null) => void;
    /** Só na sessão do jogador: mexe no personagem dele, no palco. */
    playStage?: (action: StageAction) => void;
    /** Só na sessão do Mestre: troca o palco da mesa. */
    setStage?: (stage: Stage | null, pictures: ReadonlyMap<string, string>) => void;
    /** Só na sessão do Mestre: esquece o que já foi aplicado no palco. */
    clearStageCalls?: (until: number) => void;
    /** Só na sessão do Mestre: mostra uma imagem à mesa (ou fecha, com `null`). */
    setCutscene?: (cutscene: { info: Cutscene; data: Uint8Array } | null) => void;
    /** Só na sessão do Mestre: manda um documento agora para abrir na tela de quem recebe. */
    presentDocument?: (doc: StoredDocument, target: 'todos' | string) => void;
    /** Só na sessão do jogador: pega uma ficha que o Mestre separou para ele. */
    takeOffer?: (sheetId: string, copyId: string) => Promise<CharacterSheet | null>;
    /** Só na sessão do jogador: baixa já a trilha que toca (ex.: "Baixar músicas" foi ligado). */
    fetchMusic?: () => void;
    /** Só na sessão do Mestre: toca, pausa ou para a música da mesa. */
    setMusic?: (music: { state: MusicState; data: Uint8Array } | null) => void;
    /**
     * Rolagem que não vai à mesa agora (lacrada): guarda e devolve como ficou; `null` segue
     * o caminho de sempre.
     */
    holdRoll?: (entry: RollEntry) => RollEntry | null;
    /** Só na sessão do Mestre: muda os dados lacrados (modo, pedido, revelação). */
    changeSeals?: (change: (seals: GmSeals) => GmSeals, reveal?: readonly string[]) => void;
  } | null = null;
  private readonly rollListeners = new Set<(entry: RollEntry) => void>();
  private readonly ownRollListeners = new Set<(entry: RollEntry) => void>();
  private readonly chatListeners = new Set<(message: ChatMessage) => void>();
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  /** Mantém a sala aberta um tempo depois de sair, para reentrar na hora. */
  private readonly rooms: TransportPool;

  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly sheets: SheetRepository,
    private readonly states: SessionStateRepository,
    private readonly device: DeviceRepository,
    private readonly createTransport: TransportFactory,
    private readonly clock: Clock,
    private readonly catalog: TemplateCatalog,
    private readonly files: FileService,
    private readonly secrets: SecretValuesRepository,
    private readonly rollLog: RollLogRepository,
    private readonly dieRoller: DieRoller,
    private readonly newId: () => string,
    private readonly gmKeys: GmKeyRepository,
    private readonly newGmKey: () => GmKeyPair,
    private readonly journal: JournalRepository,
    private readonly images: ImageRepository,
    private readonly chatLog: ChatRepository,
    private readonly tracks: TrackRepository,
    private readonly documents: DocumentRepository,
    private readonly murals: MuralRepository,
    private readonly ships: ShipRepository,
    private readonly schedules: ScheduleRepository,
    private readonly worlds: WorldCalendarRepository,
  ) {
    this.rooms = new TransportPool(createTransport);
  }

  getSnapshot = (): LiveSession => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** O Mestre abre a sessão: os jogadores com o convite podem se conectar. */
  async startAsGameMaster(campaignId: string): Promise<Result<void, Issue>> {
    const stored = await this.campaigns.get(campaignId);
    if (!stored) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (roleOf(stored, await this.device.getDeviceId()) !== 'mestre') {
      return failure('nao-e-mestre', 'Só o Mestre pode iniciar a sessão.');
    }
    const proven = await ensureGmIdentity(
      this.campaigns,
      this.gmKeys,
      this.newGmKey,
      stored,
      this.clock.now(),
    );
    if (!proven.ok) return proven;
    const { campaign, identity } = proven.value;
    await this.stop();

    const saved = new Map<string, SavedSheetState>();
    for (const record of await this.states.list(campaignId)) {
      if (!record.key.startsWith('mestre:') || !record.userId) continue;
      saved.set(record.key.slice('mestre:'.length), {
        userId: record.userId,
        displayName: record.displayName ?? 'Jogador',
        state: record.state,
        ...(record.seated && { seated: true }),
      });
    }

    // O sistema vai junto para quem ainda não o tem (exceto nativos: todos já têm).
    const template = this.catalog.isBuiltin(campaign.templateRef.id)
      ? undefined
      : await this.catalog.get(campaign.templateRef.id);
    const host = new SessionHost(
      this.transportFor(campaign),
      {
        id: campaign.id,
        gmId: campaign.gmId,
        gmName: campaign.gmName,
        templateId: campaign.templateRef.id,
        identity,
        ...(template ? { template } : {}),
      },
      saved,
    );
    // Convite curto: enquanto a sessão está aberta, o Mestre entrega o convite a quem digita
    // o código (assinado; o código prende a chave dele e o segredo da campanha).
    const invite = inviteFor(campaign);
    const lobbyCode = shortInviteCode(invite);
    const closeLobby = lobbyCode
      ? serveInviteLobby(this.rooms.lease(inviteLobbyRoom(lobbyCode)), invite, identity)
      : null;
    // O mural antes de abrir a mesa: o que os jogadores mandam é conferido com ele.
    host.keepMuralImages(this.muralImages(campaignId));
    host.setMural(await this.murals.get(campaignId));
    const stopMural = host.onMural((changes) => this.receiveMural(campaignId, changes, true));
    const unwatchMural = this.watch(
      () => this.murals.get(campaignId),
      (mural) => host.setMural(mural),
    );
    host.setShip(await this.ships.get(campaignId));
    const stopShip = host.onShip((changes) => this.receiveShip(campaignId, changes));
    const unwatchShip = this.watch(
      () => this.ships.get(campaignId),
      (ship) => host.setShip(ship),
    );
    // Sessões marcadas: vão a quem entra, e cada um diz se vai.
    const schedule = await this.schedules.get(campaignId);
    if (schedule) host.setDates(schedule);
    const stopReplies = host.onReplies((replies) =>
      this.changeSchedule(campaignId, (current) => replies.reduce(addReply, current)),
    );
    const unwatchSchedule = this.watch(
      () => this.schedules.get(campaignId),
      (current) => current && host.setDates(current),
    );
    host.setWorld((await this.worlds.get(campaignId)) ?? null);
    const unwatchWorld = this.watch(
      async () => ({ calendar: await this.worlds.get(campaignId) }),
      ({ calendar }) => host.setWorld(calendar ?? null),
    );
    // Fichas na mesa: seguem sem os campos do Mestre nem as anotações dele.
    const compiled = await this.compiledFor(campaign);
    const readOffers = async () => {
      const offers = (await this.campaigns.get(campaignId))?.offers ?? [];
      const found = await Promise.all(
        offers.map(async (offer) => {
          const stored = await this.sheets.get(offer.sheetId);
          if (!stored) return [];
          const { notes: _notes, orphaned: _orphaned, ...sheet } = stored;
          return [{ ...offer, sheet: withoutSecrets(sheet, compiled) }];
        }),
      );
      return found.flat();
    };
    host.setOffers(await readOffers());
    const unwatchOffers = this.watch(readOffers, (offers) => host.setOffers(offers));
    // Uma de cada vez: duas pessoas podem pegar fichas quase ao mesmo tempo.
    let keeping: Promise<unknown> = Promise.resolve();
    const stopTakes = host.onTake((sheetId, taker) => {
      keeping = keeping
        .then(async () => {
          const current = await this.campaigns.get(campaignId);
          if (!current) return;
          await this.campaigns.save(takeOffer(current, sheetId, taker, this.clock.now()));
        })
        .catch((error: unknown) => console.error('Falha ao guardar quem pegou a ficha', error));
    });
    host.seedRolls(await this.rollLog.list(campaignId));
    host.seedChat(await this.chatLog.list(campaignId));
    const stopChat = host.onChat((message) => this.recordChat(campaignId, [message]));
    const records = await this.states.list(campaignId);
    let initiative = readSaved(TrackerSchema, records.find((r) => r.key === INITIATIVE_KEY)?.state);
    host.setTurnOrder(initiative && publicView(initiative));
    let duel = readSaved(LiveDuelSchema, records.find((r) => r.key === DUEL_KEY)?.state);
    let duelCalls: readonly string[] = [];
    host.setDuel(duel);
    const stopDuel = host.onDuel((sheetId, action) => {
      if (action.kind === 'chamar') {
        if (duelCalls.includes(sheetId)) return;
        duelCalls = [...duelCalls, sheetId];
        publish();
        return;
      }
      const side = duel && sideOf(duel, sheetId);
      if (duel && side !== null) this.active?.setDuel?.(playDuel(duel, side, action));
    });
    let stageCalls: readonly StageCall[] = [];
    const stopStage = host.onStage((sheetId, action) => {
      const n = (stageCalls.at(-1)?.n ?? 0) + 1;
      stageCalls = [...stageCalls, { n, sheetId, action }].slice(-STAGE_CALLS_MAX);
      publish();
    });
    const stopActions = host.onAction((sheetId, action) => {
      if (!initiative) return;
      const next = this.playAction(initiative, sheetId, action);
      if (next !== initiative) this.active?.setInitiative?.(next);
    });
    // Dados lacrados: o modo, o pedido aberto e os lacres que continuam fechados.
    let seals = readGmSeals(records.find((r) => r.key === GM_SEALS_KEY)?.state);
    host.seedSeals(seals.open);
    host.setSealMode(seals.mode);
    if (seals.request) host.openRequest(seals.request.request);
    if (seals.revealing.length > 0) host.reveal(seals.revealing);
    const sealsNow = (): GmSeals => ({ ...seals, open: host.seals(), revealing: host.revealing() });
    const stopRolls = host.onRoll((entry) => {
      this.recordRolls(campaignId, [entry]);
      // Resposta ao pedido: entra no painel da rolagem pedida.
      if (entry.requestId !== undefined && entry.requestId === seals.request?.request.id) {
        seals = { ...seals, request: answered(seals.request, entry) };
        publish();
        this.scheduleSave();
      }
      // Iniciativa rolada pelo jogador na ficha: entra na ordem de turno (o Mestre corrige,
      // se quiser). Vale para quem já está no combate.
      if (entry.purpose !== 'iniciativa' || !initiative) return;
      const combatant = initiative.combatants.find(
        (c) => c.kind === 'jogador' && c.userId === entry.authorId,
      );
      if (!combatant) return;
      const value = Math.max(-INITIATIVE_RANGE, Math.min(INITIATIVE_RANGE, entry.result.total));
      this.active?.setInitiative?.(
        updateCombatant(initiative, combatant.id, { initiative: value }),
      );
    });

    const publish = () =>
      this.setSnapshot({
        kind: 'mestre',
        campaignId,
        players: host.players(),
        waiting: host.waiting(),
        connectionFailures: host.connectionFailures(),
        initiative,
        duel,
        duelCalls,
        stageCalls,
        connections,
        cutscene,
        music: music?.state ?? null,
        seals: sealsNow(),
      });
    let cutscene: Cutscene | null = null;
    let music: { state: MusicState; data: Uint8Array } | null = null;
    // Mede a conexão com cada jogador online (caminho e latência), para diagnóstico.
    let connections: Record<string, ConnectionInfo> = {};
    const measure = async () => {
      const next: Record<string, ConnectionInfo> = {};
      for (const player of host.players()) {
        if (!player.online) continue;
        const info = await host.connectionInfo(player.sheetId);
        if (info) next[player.sheetId] = info;
      }
      if (JSON.stringify(next) !== JSON.stringify(connections)) {
        connections = next;
        publish();
      }
    };
    const measuring = setInterval(() => void measure(), MEASURE_EVERY_MS);
    // Diário: cada mudança no banco (nova entrada, compartilhar, apagar) segue para a mesa.
    const journalWatch: Subscription = liveQuery(() => this.journal.list(campaignId)).subscribe({
      next: (entries) => host.setJournal(sharedEntries(entries)),
    });
    // Documentos: cada mudança no banco segue apenas para quem tem permissão de vê-los.
    const documentsWatch: Subscription = liveQuery(() => this.documents.list(campaignId)).subscribe(
      {
        next: (docs) => host.setDocuments(docs),
      },
    );
    // Capa: trocar ou remover na página da campanha segue para a mesa (o motor ignora a mesma).
    host.setCover(campaign.cover ?? null);
    const coverWatch: Subscription = liveQuery(() => this.campaigns.get(campaignId)).subscribe({
      next: (current) => host.setCover(current?.cover ?? null),
    });
    const unsubscribe = host.subscribe(() => {
      // Quem trocou de ficha segue no combate com a nova, assim que ela chega.
      const next =
        initiative &&
        followSheets(
          initiative,
          host
            .players()
            .flatMap(({ sheetId, userId, sheet }) =>
              sheet ? [{ id: sheetId, name: sheet.name, userId }] : [],
            ),
        );
      if (next !== initiative) {
        initiative = next;
        host.setTurnOrder(next && publicView(next));
      }
      publish();
      this.scheduleSave();
    });

    const save = () =>
      this.states.save([
        ...[...host.exportState()].map(([sheetId, entry]) => ({
          campaignId,
          key: `mestre:${sheetId}`,
          userId: entry.userId,
          displayName: entry.displayName,
          ...(entry.seated && { seated: true }),
          state: entry.state,
          updatedAt: this.clock.now(),
        })),
        {
          campaignId,
          key: INITIATIVE_KEY,
          state: new TextEncoder().encode(JSON.stringify(initiative)),
          updatedAt: this.clock.now(),
        },
        {
          campaignId,
          key: DUEL_KEY,
          state: new TextEncoder().encode(JSON.stringify(duel)),
          updatedAt: this.clock.now(),
        },
        {
          campaignId,
          key: GM_SEALS_KEY,
          state: writeGmSeals(sealsNow()),
          updatedAt: this.clock.now(),
        },
      ]);

    this.active = {
      save,
      stop: async () => {
        clearInterval(measuring);
        journalWatch.unsubscribe();
        documentsWatch.unsubscribe();
        coverWatch.unsubscribe();
        unwatchMural();
        stopMural();
        unwatchShip();
        stopShip();
        unwatchWorld();
        unwatchSchedule();
        stopReplies();
        unwatchOffers();
        stopTakes();
        stopRolls();
        stopChat();
        stopActions();
        stopDuel();
        stopStage();
        unsubscribe();
        await closeLobby?.();
        await host.stop();
      },
      setPlayerValues: (sheetId, values) => host.setValues(sheetId, values),
      setPlayerBonuses: (sheetId, bonuses) => host.setBonuses(sheetId, bonuses),
      removePlayer: async (userId) => {
        const sheets = host.removePlayer(userId);
        await this.states.delete(
          campaignId,
          sheets.map((sheetId) => `mestre:${sheetId}`),
        );
        return sheets.length > 0;
      },
      campaignId,
      author: { id: campaign.gmId, name: campaign.gmName },
      shareRoll: (entry) => host.roll(entry),
      shareChat: (message) => {
        host.chat(message);
        return true;
      },
      setInitiative: (tracker) => {
        initiative = tracker;
        host.setTurnOrder(tracker && publicView(tracker));
        publish();
        this.scheduleSave();
      },
      setDuel: (next) => {
        if (next === duel) return;
        duel = next;
        // Quem pediu e já está no duelo foi atendido.
        duelCalls = next ? duelCalls.filter((id) => sideOf(next, id) === null) : duelCalls;
        host.setDuel(next);
        publish();
        this.scheduleSave();
      },
      setStage: (stage, pictures) => host.setStage(stage, pictures),
      clearStageCalls: (until) => {
        const left = stageCalls.filter(({ n }) => n > until);
        if (left.length === stageCalls.length) return;
        stageCalls = left;
        publish();
      },
      setCutscene: (next) => {
        cutscene = next?.info ?? null;
        host.setCutscene(cutscene, next?.data);
        publish();
      },
      presentDocument: (doc, target) => {
        host.presentDocument(doc, target);
      },
      setMusic: (next) => {
        music = next;
        host.setMusic(next?.state ?? null, next?.data);
        publish();
      },
      // A rolagem do Mestre num pedido lacrado em que ele rola junto: fica guardada até revelar.
      holdRoll: (entry) => {
        const request = seals.request;
        if (!request?.gm || entry.requestId !== request.request.id) return null;
        if (!request.request.sealed) {
          // Pedido às claras: a rolagem do Mestre vai à mesa como sempre e entra no painel.
          seals = { ...seals, request: answered(request, entry) };
          publish();
          this.scheduleSave();
          return null;
        }
        const held: RollEntry = { ...entry, secret: false, sealed: 'lacrada' };
        seals = { ...seals, request: { ...request, gmEntry: held } };
        publish();
        this.scheduleSave();
        return held;
      },
      changeSeals: (change, reveal = []) => {
        const before = seals;
        seals = change(sealsNow());
        if (seals.mode !== before.mode) host.setSealMode(seals.mode);
        const previous = before.request?.request.id;
        if (previous !== undefined && previous !== seals.request?.request.id) {
          host.endRequest(previous);
        }
        if (seals.request && seals.request.request.id !== previous) {
          host.openRequest(seals.request.request);
        }
        // A rolagem do Mestre no pedido também se revela (vai à mesa, como as outras).
        const gmEntry = seals.request?.gmEntry;
        if (gmEntry && reveal.includes(gmEntry.id) && seals.request) {
          const shown: RollEntry = { ...gmEntry, sealed: 'revelada' };
          seals = {
            ...seals,
            request: { ...answered(seals.request, shown), gmEntry: undefined },
          };
          host.roll(shown);
          void this.rollLog.add(campaignId, [shown]);
          for (const listener of this.ownRollListeners) listener(shown);
        }
        const ids = reveal.filter((id) => id !== gmEntry?.id);
        if (ids.length > 0) host.reveal(ids);
        publish();
        this.scheduleSave();
      },
    };
    host.start();
    publish();
    return ok(undefined);
  }

  /** O jogador entra na sessão com a ficha vinculada à campanha. */
  async joinAsPlayer(campaignId: string): Promise<Result<void, Issue>> {
    return this.joinAsPlayerInternal(campaignId, 0);
  }

  /**
   * Fecha a sala atual (sem reutilizar a conexão parada na piscina) e entra de novo.
   * Útil quando a rede oscilou ou o celular voltou da suspensão.
   */
  async reconnect(): Promise<Result<void, Issue>> {
    const current = this.snapshot;
    if (current.kind === 'nenhuma') return ok(undefined);
    const campaign = await this.campaigns.get(current.campaignId);
    await this.stop();
    if (campaign) await this.rooms.drop({ roomId: campaign.id, secret: campaign.secret });
    return current.kind === 'mestre'
      ? this.startAsGameMaster(current.campaignId)
      : this.joinAsPlayerInternal(current.campaignId, 0);
  }

  private async joinAsPlayerInternal(
    campaignId: string,
    retryCount: number,
  ): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    const userId = await this.device.getDeviceId();
    const sheetId = linkedSheetId(campaign, userId);
    const sheet = sheetId ? await this.sheets.get(sheetId) : undefined;
    if (!sheetId || !sheet) {
      return failure('sem-ficha', 'Escolha ou crie sua ficha antes de entrar na sessão.');
    }
    await this.stop();

    const key = `jogador:${sheetId}`;
    const saved = (await this.states.list(campaignId)).find((r) => r.key === key);
    const member = campaign.members.find((m) => m.userId === userId);
    const compiled = await this.compiledFor(campaign);
    let gmChange: { fieldIds: string[]; count: number } | undefined;
    let duel: DuelView | null = null;
    let stage: Stage | null = null;
    let stagePictures: ReadonlyMap<string, string> = new Map();
    let initiative: PublicTracker | null = null;
    let searchingSince: number | null = this.clock.now();
    let connectedInMs: number | null = null;
    let connection: ConnectionInfo | null = null;
    let cutscene: { info: Cutscene; ready: boolean; since: number } | null = null;
    /** Guarda a imagem que o Mestre mostrou, para o jogador rever em Imagens. */
    const keepShown = (info: Cutscene, data: Uint8Array) =>
      this.images.save(campaignId, {
        meta: { ...info, id: info.hash, origin: 'recebida', createdAt: this.clock.now() },
        data,
      });
    let presentedDocument: { doc: SharedDocument; since: number } | null = null;
    type PlayerMusic = Extract<LiveSession, { kind: 'jogador' }>['music'];
    let music: PlayerMusic = null;
    let peers: { userId: string; displayName: string }[] = [];
    let offers: CharacterSheet[] = [];
    // Dados lacrados: as rolagens lacradas deste jogador (com o que abre cada lacre) ficam
    // guardadas, para revelar mesmo depois de fechar o app.
    const sealsKey = playerSealsKey(sheetId);
    let mine: StoredMine[] = readMine(
      (await this.states.list(campaignId)).find((r) => r.key === sealsKey)?.state,
    );
    let seals: PlayerSeals = { ...NO_PLAYER_SEALS, mine: mine.map((m) => m.entry) };
    const setMine = (next: StoredMine[]) => {
      mine = next;
      seals = { ...seals, mine: mine.map((m) => m.entry) };
      publish();
      this.scheduleSave();
    };

    // O Mestre alterou a ficha: grava na ficha local o que for válido para o sistema.
    const applyGmChanges = async (changes: RemoteChanges) => {
      const accepted = compiled ? acceptedChanges(compiled, changes) : {};
      const fieldIds = Object.keys(accepted);
      if (fieldIds.length === 0) return;
      await this.sheets.update(sheetId, { values: accepted, updatedAt: this.clock.now() });
      gmChange = { fieldIds, count: (gmChange?.count ?? 0) + 1 };
      publish();
    };

    const client = new SessionClient(
      this.transportFor(campaign),
      { id: campaign.id, gmId: campaign.gmId, ...(campaign.gmKey && { gmKey: campaign.gmKey }) },
      { userId, displayName: member?.displayName ?? 'Jogador' },
      withoutSecrets(sheet, compiled),
      saved?.state,
      {
        onRemoteChange: (changes) => {
          applyGmChanges(changes).catch((error: unknown) =>
            console.error('Falha ao gravar alteração do Mestre', error),
          );
        },
        // O Mestre mudou os bônus (ex.: uma maldição): grava os que valem para este sistema.
        onRemoteBonuses: (bonuses) => {
          const accepted = compiled ? acceptedBonuses(compiled, bonuses) : [];
          void this.sheets
            .update(sheetId, { bonuses: accepted, updatedAt: this.clock.now() })
            .then(() => {
              const fieldIds = accepted.flatMap((b) => b.targets.map((t) => t.fieldId));
              gmChange = { fieldIds, count: (gmChange?.count ?? 0) + 1 };
              publish();
            })
            .catch((error: unknown) => console.error('Falha ao gravar os bônus do Mestre', error));
        },
        onRolls: (entries) => {
          this.recordRolls(campaignId, entries);
          // Lacres que se abriram (os meus e os dos outros) saem da lista de lacres.
          const ids = new Set(entries.map((entry) => entry.id));
          if (mine.some((m) => ids.has(m.entry.id))) {
            setMine(mine.filter((m) => !ids.has(m.entry.id)));
          }
          if (seals.table.some((seal) => ids.has(seal.id))) {
            seals = { ...seals, table: seals.table.filter((seal) => !ids.has(seal.id)) };
            publish();
          }
        },
        onSealMode: (on) => {
          seals = { ...seals, mode: on };
          publish();
        },
        onRequest: (request) => {
          seals = { ...seals, request: { request, answered: false } };
          publish();
        },
        onRequestEnd: (id) => {
          if (seals.request?.request.id !== id) return;
          seals = { ...seals, request: null };
          publish();
        },
        onSeals: (list) => {
          const known = new Set(seals.table.map((seal) => seal.id));
          const fresh = list.filter((seal) => seal.authorId !== userId && !known.has(seal.id));
          if (fresh.length === 0) return;
          seals = { ...seals, table: [...seals.table, ...fresh] };
          publish();
        },
        // O Mestre revelou: manda o que abre os lacres pedidos (o Mestre confere e mostra).
        onRevealAsked: (ids) => {
          client.openSeals(mine.filter((m) => ids.includes(m.entry.id)).map((m) => m.opening));
        },
        onOffers: (sheets) => {
          offers = sheets;
          publish();
        },
        onChat: (messages) => this.recordChat(campaignId, messages),
        onWhisperPeers: (list) => {
          peers = list;
          publish();
        },
        // Capa da campanha: fica neste aparelho, para aparecer mesmo fora da sessão.
        onCover: (cover) => {
          this.saveCover(campaignId, cover).catch((error: unknown) =>
            console.error('Falha ao gravar a capa', error),
          );
        },
        // Diário compartilhado pelo Mestre: fica neste aparelho para ler fora da sessão.
        // Cutscene: a imagem já está aqui? Senão, pede ao Mestre (chega em `onImage`).
        onCutscene: (info) => {
          const since = this.clock.now();
          cutscene = info && { info, ready: false, since };
          publish();
          if (!info) return;
          void this.images.findByHash(campaignId, info.hash).then((stored) => {
            if (cutscene?.info.hash !== info.hash) return;
            if (stored && cutscene) {
              cutscene = { ...cutscene, ready: true };
              publish();
              // Já estava aqui, do mural ou com outro nome: em Imagens, fica como mostrada agora.
              const { origin, title, caption, group } = stored.meta;
              if (
                origin !== 'recebida' ||
                title !== info.title ||
                caption !== info.caption ||
                group !== info.group
              ) {
                keepShown(info, stored.data).catch((error: unknown) =>
                  console.error('Falha ao guardar a imagem', error),
                );
              }
            } else {
              client.requestImage(info.hash);
            }
          });
        },
        onImage: (hash, data) => {
          const info = cutscene?.info;
          if (!info || info.hash !== hash) return;
          keepShown(info, data)
            .then(() => {
              if (cutscene?.info.hash !== hash) return;
              cutscene = { ...cutscene, ready: true };
              publish();
            })
            .catch((error: unknown) => console.error('Falha ao guardar a imagem', error));
        },
        // Música: a trilha já está aqui? Senão, pede ao Mestre (chega em `onTrack`).
        onMusic: (state) => {
          if (!state) {
            music = null;
            publish();
            return;
          }
          const same = music?.state.track.hash === state.track.hash;
          music = {
            state,
            ready: same ? (music?.ready ?? false) : false,
            since: this.clock.now(),
          };
          publish();
          if (same) return;
          void Promise.all([
            this.tracks.findByHash(campaignId, state.track.hash),
            this.device.getSoundSettings(),
          ]).then(([stored, settings]) => {
            if (music?.state.track.hash !== state.track.hash) return;
            if (stored) {
              music = { ...music, ready: true };
            } else if (settings.downloadMusic === false) {
              // Este aparelho não baixa música (ex.: no 4G): mostra só o que toca.
              music = { ...music, skipped: true };
            } else {
              client.requestTrack(state.track.hash);
            }
            publish();
          });
        },
        onTrackProgress: (hash, received, total) => {
          if (music?.state.track.hash !== hash) return;
          music = { ...music, received, total };
          publish();
        },
        onTrack: (hash, data) => {
          const track = music?.state.track;
          if (!track || track.hash !== hash) return;
          const meta = {
            ...track,
            id: hash,
            origin: 'recebida' as const,
            createdAt: this.clock.now(),
          };
          this.tracks
            .save(campaignId, { meta, data })
            .then(async () => {
              if (music?.state.track.hash === hash) {
                music = { ...music, ready: true };
                publish();
              }
              // As trilhas recebidas não crescem sem fim: as mais antigas saem.
              await this.tracks.pruneReceived(RECEIVED_TRACKS_BYTES, [hash]);
            })
            .catch((error: unknown) => console.error('Falha ao guardar a trilha', error));
        },
        onJournalEntry: (entry) => {
          this.journal
            .save(campaignId, entry)
            .catch((error: unknown) => console.error('Falha ao gravar o diário', error));
        },
        onJournalKeep: (ids) => {
          this.journal
            .keepOnly(campaignId, ids)
            .catch((error: unknown) => console.error('Falha ao atualizar o diário', error));
        },
        onDocument: (doc, present) => {
          this.documents
            .save(campaignId, { ...doc, origin: 'recebido' })
            .catch((error: unknown) => console.error('Falha ao gravar o documento', error));
          if (present) {
            presentedDocument = { doc, since: this.clock.now() };
            publish();
          }
        },
        onDocumentKeep: (ids) => {
          // O Mestre retirou o que estava aberto na tela.
          if (presentedDocument && !ids.includes(presentedDocument.doc.id)) {
            presentedDocument = null;
            publish();
          }
          this.documents
            .keepOnly(campaignId, ids)
            .catch((error: unknown) => console.error('Falha ao atualizar os documentos', error));
        },
        onMural: (changes) => this.receiveMural(campaignId, changes),
        onShip: (changes) => this.receiveShip(campaignId, changes),
        onDates: (dates) =>
          this.changeSchedule(campaignId, (current) => receiveDates(current, dates)),
        onWorld: (calendar) =>
          this.worlds
            .change(campaignId, () => calendar ?? undefined)
            .catch((error: unknown) => console.error('Falha ao guardar o calendário', error)),
        muralStore: this.muralImages(campaignId),
        onTurnOrder: (tracker) => {
          initiative = tracker;
          publish();
        },
        onDuel: (next) => {
          duel = next;
          publish();
        },
        onStage: (next) => {
          stage = next;
          publish();
        },
        onStagePicture: ({ id, src }) => {
          const next = new Map(stagePictures);
          if (src === null) next.delete(id);
          else if (next.size < STAGE_PICTURES_MAX || next.has(id)) next.set(id, src);
          stagePictures = next;
          publish();
        },
        // Campanha da v0.1: a primeira chave provada pelo Mestre passa a ser a da campanha.
        onGmKeyLearned: (gmKey) => {
          this.pinGmKey(campaignId, gmKey).catch((error: unknown) =>
            console.error('Falha ao gravar a chave do Mestre', error),
          );
        },
      },
    );

    const publish = () =>
      this.setSnapshot({
        kind: 'jogador',
        campaignId,
        sheetId,
        userId,
        status: client.status(),
        connectionFailures: client.connectionFailures(),
        gmIdentity: client.identity(),
        initiative,
        duel,
        stage,
        stagePictures,
        peers,
        impersonations: client.impersonations(),
        searchingSince,
        connectedInMs,
        connection,
        cutscene,
        presentedDocument,
        muralLive: client.muralIsLive(),
        music,
        offers,
        ...(gmChange && { gmChange }),
        seals,
      });
    // Tempo até conectar (e reconectar), para o jogador ver o progresso e relatar demoras.
    const RETRY_DELAYS_MS = [18_000, 28_000, 45_000] as const;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const roomKey = { roomId: campaign.id, secret: campaign.secret };

    const triggerFreshReconnect = (nextAttempt: number) => {
      if (stopped || client.status().state !== 'procurando-mestre') return;
      void (async () => {
        if (stopped || client.status().state !== 'procurando-mestre') return;
        await this.stop();
        await this.rooms.drop(roomKey);
        await this.joinAsPlayerInternal(campaignId, nextAttempt);
      })();
    };

    const scheduleRetry = () => {
      clearTimeout(retryTimer);
      const delay = RETRY_DELAYS_MS[Math.min(retryCount, RETRY_DELAYS_MS.length - 1)] ?? 45_000;
      retryTimer = setTimeout(() => triggerFreshReconnect(retryCount + 1), delay);
    };

    const onNetworkWake = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (client.status().state === 'procurando-mestre') {
        triggerFreshReconnect(0);
      }
    };
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      window.addEventListener('online', onNetworkWake);
      document.addEventListener('visibilitychange', onNetworkWake);
    }

    const unsubscribe = client.subscribe(() => {
      const connected = client.status().state === 'conectado';
      if (connected && searchingSince !== null) {
        clearTimeout(retryTimer);
        connectedInMs = this.clock.now() - searchingSince;
        searchingSince = null;
        // Lacres que não chegaram ao Mestre (rolados sem conexão) seguem agora.
        for (const m of mine) client.seal(m.seal);
      } else if (!connected && searchingSince === null) {
        searchingSince = this.clock.now();
        connection = null;
        // Sem o Mestre, a imagem que ele mostrava fecha e a música para; o modo e o pedido
        // voltam com ele (e os lacres da mesa, de novo).
        // O documento fica: quem está lendo já o tem.
        cutscene = null;
        music = null;
        seals = { ...NO_PLAYER_SEALS, mine: seals.mine };
        if (client.status().state === 'procurando-mestre') scheduleRetry();
      }
      publish();
    });
    scheduleRetry();
    const measuring = setInterval(() => {
      void client.connectionInfo().then((info) => {
        if (JSON.stringify(info) === JSON.stringify(connection)) return;
        connection = info;
        publish();
      });
    }, MEASURE_EVERY_MS);

    // Cada alteração na ficha local (feita em qualquer tela) segue para o Mestre.
    const watch: Subscription = liveQuery(() => this.sheets.get(sheetId)).subscribe({
      next: (current) => {
        if (!current) return;
        client.update(withoutSecrets(current, compiled));
        this.scheduleSave();
      },
    });

    client.setMural(await this.murals.get(campaignId));
    const unwatchMural = this.watch(
      () => this.murals.get(campaignId),
      (mural) => client.setMural(mural),
    );
    client.setShip(await this.ships.get(campaignId));
    const unwatchShip = this.watch(
      () => this.ships.get(campaignId),
      (ship) => client.setShip(ship),
    );
    client.setReplies((await this.schedules.get(campaignId))?.replies ?? []);
    const unwatchSchedule = this.watch(
      () => this.schedules.get(campaignId),
      (current) => current && client.setReplies(current.replies),
    );

    const save = () =>
      this.states.save([
        { campaignId, key, state: client.exportState(), updatedAt: this.clock.now() },
        { campaignId, key: sealsKey, state: writeMine(mine), updatedAt: this.clock.now() },
      ]);

    // Trocou de ficha na campanha com a sessão aberta: volta à mesa com a nova. Sem isso, o
    // Mestre continuaria vendo a anterior, parada.
    const unwatchLink = this.watch(
      async () => {
        const current = await this.campaigns.get(campaignId);
        return current && linkedSheetId(current, userId);
      },
      (linked) => {
        if (linked === sheetId || this.active?.save !== save) return;
        this.joinAsPlayerInternal(campaignId, 0).catch((error: unknown) =>
          console.error('Falha ao entrar com a ficha nova', error),
        );
      },
    );

    this.active = {
      playDuel: (action) => client.duel(action),
      playStage: (action) => client.playStage(action),
      act: (action) => {
        if (action.kind === 'gasto' && initiative) {
          initiative = {
            ...initiative,
            combatants: initiative.combatants.map((one) =>
              one.id === sheetId ? { ...one, turn: action.turn } : one,
            ),
          };
          publish();
        }
        client.act(action);
      },
      save,
      stop: async () => {
        stopped = true;
        clearTimeout(retryTimer);
        if (typeof window !== 'undefined' && typeof document !== 'undefined') {
          window.removeEventListener('online', onNetworkWake);
          document.removeEventListener('visibilitychange', onNetworkWake);
        }
        const wasConnected = client.status().state === 'conectado';
        clearInterval(measuring);
        watch.unsubscribe();
        unwatchLink();
        unwatchMural();
        unwatchShip();
        unwatchSchedule();
        unsubscribe();
        await client.stop();
        // Se saiu sem conseguir conectar, descarta a sala parada para a próxima entrada ser limpa.
        if (!wasConnected) await this.rooms.drop(roomKey);
      },
      campaignId,
      author: { id: userId, name: member?.displayName ?? 'Jogador' },
      shareRoll: (entry) => {
        client.roll(entry);
      },
      takeOffer: (offered, copyId) => client.takeOffer(offered, copyId),
      // Sussurro a outro jogador vai cifrado; o resto, como sempre, pelo Mestre.
      shareChat: (message) =>
        message.to !== undefined && message.toName !== undefined && message.to !== campaign.gmId
          ? client.whisper({ ...message, to: message.to, toName: message.toName })
          : client.chat(message),
      // Lacrada (o modo da mesa, ou o pedido lacrado): só o lacre vai ao Mestre.
      holdRoll: (entry) => {
        const request = seals.request?.request;
        const answering = request !== undefined && entry.requestId === request.id;
        if (!seals.mode && !(answering && request.sealed)) {
          if (answering) {
            seals = { ...seals, request: { request, answered: true } };
            publish();
          }
          return null;
        }
        const { seal, opening } = sealRoll(entry, entry.requestId);
        const held: RollEntry = { ...entry, sealed: 'lacrada' };
        if (answering) seals = { ...seals, request: { request, answered: true } };
        client.seal(seal);
        setMine([...mine, { entry: held, seal, opening }]);
        return held;
      },
      fetchMusic: () => {
        if (!music || music.ready) return;
        music = { ...music, skipped: false };
        publish();
        client.requestTrack(music.state.track.hash);
      },
    };
    client.start();
    publish();
    return ok(undefined);
  }

  /**
   * O Mestre altera um campo da ficha de um jogador. Campos secretos ficam só neste
   * aparelho; os demais seguem para o jogador (na hora, ou quando ele reconectar).
   */
  async setPlayerValue(
    campaignId: string,
    sheetId: string,
    fieldId: string,
    value: FieldValue,
  ): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    const compiled = campaign ? await this.compiledFor(campaign) : undefined;
    const field = compiled?.fieldsById.get(fieldId);
    if (!campaign || !compiled || !field) return failure('campo-ausente', 'Campo inexistente.');
    const problem = valueProblem(field, value);
    if (problem) return failure('valor-invalido', problem);

    if (field.visibility === 'gm') {
      await this.secrets.update(campaignId, sheetId, { [fieldId]: value }, this.clock.now());
      return ok(undefined);
    }
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para alterar as fichas dos jogadores.');
    }
    if (!this.active?.setPlayerValues?.(sheetId, { [fieldId]: value })) {
      return failure('ficha-ausente', 'Esta ficha não faz parte da sessão.');
    }
    return ok(undefined);
  }

  /** O Mestre troca os bônus da ficha de um jogador (ex.: aplica uma maldição ou bênção). */
  async setPlayerBonuses(
    campaignId: string,
    sheetId: string,
    bonuses: Bonus[],
  ): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    const compiled = campaign ? await this.compiledFor(campaign) : undefined;
    if (!compiled) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (bonuses.some((bonus) => !BonusSchema.safeParse(bonus).success)) {
      return failure('bonus-invalido', 'Bônus inválido: confira o nome e os valores.');
    }
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para alterar as fichas dos jogadores.');
    }
    if (!this.active?.setPlayerBonuses?.(sheetId, acceptedBonuses(compiled, bonuses))) {
      return failure('ficha-ausente', 'Esta ficha não faz parte da sessão.');
    }
    return ok(undefined);
  }

  /** O Mestre tira da mesa um jogador offline. Se ele voltar, entra de novo com a ficha dele. */
  async removePlayer(campaignId: string, userId: string): Promise<Result<void, Issue>> {
    if (this.snapshot.kind !== 'mestre' || this.snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para tirar alguém da mesa.');
    }
    if (!(await this.active?.removePlayer?.(userId))) {
      return failure('jogador-conectado', 'Este jogador está conectado à sessão.');
    }
    return ok(undefined);
  }

  /**
   * Rola dados. Numa sessão, a rolagem entra no registro da campanha e vai para a mesa
   * (a não ser que seja uma rolagem secreta do Mestre); fora dela, só mostra o resultado.
   */
  async roll(input: {
    label: string;
    expression: string;
    secret?: boolean;
    /** `iniciativa`: o Mestre usa o total na ordem de turno (ver `RollEntry.purpose`). */
    purpose?: 'iniciativa';
    /** Dados do sistema (`4dF`). Na sessão, valem os do sistema da campanha. */
    dice?: readonly CustomDie[] | undefined;
    /** Fora da sessão, a campanha de onde se rola: valem os dados do sistema dela. */
    campaignId?: string | undefined;
    /** A rolagem responde ao pedido do Mestre (ver `RollEntry.requestId`). */
    requestId?: string | undefined;
    /** O que já caiu em cada dado, quando a própria ficha rolou e mostrou o resultado. */
    rolled?: readonly number[] | undefined;
  }): Promise<Result<RollEntry, Issue>> {
    const active = this.active;
    const campaignId = active?.campaignId ?? input.campaignId;
    const dice = campaignId ? await this.campaignDice(campaignId) : (input.dice ?? []);
    const parsed = parseDice(input.expression, dice);
    if (!parsed.ok) return failure(parsed.error.code, parsed.error.message);
    const rolled = input.rolled && [...input.rolled];
    const author = active?.author ?? {
      id: await this.device.getDeviceId(),
      name: (await this.device.getDisplayName()) ?? 'Você',
    };
    // A cor e o acabamento dos dados são enfeite: sem acesso às preferências, a rolagem sai sem eles.
    const looks = await this.device.getSoundSettings().then(
      (settings) => settings,
      () => undefined,
    );
    const diceColor = looks?.diceColor;
    const diceFinish = looks?.diceFinish !== 'liso' ? looks?.diceFinish : undefined;
    const entry: RollEntry = {
      id: this.newId(),
      at: this.clock.now(),
      authorId: author.id,
      authorName: author.name,
      label: input.label.slice(0, 120),
      result: rollDice(parsed.value, (sides) => {
        const face = rolled?.shift();
        return face !== undefined && face >= 1 && face <= sides ? face : this.dieRoller(sides);
      }),
      // Só o Mestre rola em segredo.
      secret: input.secret === true && this.snapshot.kind === 'mestre',
      ...(input.purpose && { purpose: input.purpose }),
      ...(diceColor && { diceColor }),
      ...(diceFinish && { diceFinish }),
      ...(input.requestId !== undefined && active && { requestId: input.requestId }),
    };
    const held = entry.secret ? null : (active?.holdRoll?.(entry) ?? null);
    if (held) {
      for (const listener of this.ownRollListeners) listener(held);
      return ok(held);
    }
    if (active) {
      active.shareRoll(entry);
      await this.rollLog.add(active.campaignId, [entry]);
    }
    for (const listener of this.ownRollListeners) listener(entry);
    return ok(entry);
  }

  /** O Mestre liga ou desliga os dados lacrados: as rolagens dos jogadores viram lacres. */
  setSealMode(campaignId: string, on: boolean): Result<void, Issue> {
    return this.changeSeals(campaignId, (seals) => ({ ...seals, mode: on }));
  }

  /**
   * O Mestre pede uma rolagem (um teste da ficha) a alguns jogadores. Lacrada: cada um vê só o
   * próprio resultado até o Mestre revelar. Substitui o pedido anterior, se houver.
   */
  requestRoll(
    campaignId: string,
    input: {
      label: string;
      fieldId?: string | undefined;
      to: string[];
      sealed: boolean;
      dc?: number | undefined;
      gm: boolean;
      lowerIsBetter?: boolean | undefined;
    },
  ): Result<void, Issue> {
    const label = input.label.trim().slice(0, 120);
    if (!label) return failure('pedido-sem-teste', 'Escolha o teste que a mesa vai rolar.');
    if (input.to.length === 0 && !input.gm) {
      return failure('pedido-sem-ninguem', 'Escolha quem rola.');
    }
    const request: RollRequest = {
      id: this.newId(),
      at: this.clock.now(),
      label,
      ...(input.fieldId !== undefined && { fieldId: input.fieldId }),
      sealed: input.sealed,
      // Só o Mestre no pedido: o pedido não vai a ninguém, mas precisa de um destino.
      to: input.to.length > 0 ? input.to : [this.active?.author.id ?? 'mestre'],
    };
    const next: GmRequest = {
      request,
      dc: input.dc,
      gm: input.gm,
      lowerIsBetter: input.lowerIsBetter,
      answers: [],
    };
    return this.changeSeals(campaignId, (seals) => ({ ...seals, request: next }));
  }

  /** O Mestre encerra a rolagem pedida (os lacres dela continuam, para revelar depois). */
  endRequest(campaignId: string): Result<void, Issue> {
    return this.changeSeals(campaignId, (seals) => ({ ...seals, request: null }));
  }

  /** O Mestre revela lacres: cada um aparece para a mesa quando quem rolou o abre. */
  revealSeals(campaignId: string, ids: readonly string[]): Result<void, Issue> {
    if (ids.length === 0) return ok(undefined);
    return this.changeSeals(campaignId, (seals) => seals, ids);
  }

  private changeSeals(
    campaignId: string,
    change: (seals: GmSeals) => GmSeals,
    reveal?: readonly string[],
  ): Result<void, Issue> {
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para usar os dados lacrados.');
    }
    this.active?.changeSeals?.(change, reveal);
    return ok(undefined);
  }

  /** Registro de rolagens de uma campanha, da mais antiga para a mais recente. */
  rolls(campaignId: string): Promise<RollEntry[]> {
    return this.rollLog.list(campaignId);
  }

  /** Avisa quando este aparelho rola (pela ficha, pelo painel ou pelo chat; com ou sem sessão). */
  onOwnRoll(listener: (entry: RollEntry) => void): () => void {
    this.ownRollListeners.add(listener);
    return () => this.ownRollListeners.delete(listener);
  }

  /** Avisa quando chega uma rolagem de outra pessoa da mesa. */
  onRoll(listener: (entry: RollEntry) => void): () => void {
    this.rollListeners.add(listener);
    return () => this.rollListeners.delete(listener);
  }

  /** Rolagens de outros participantes: entram no registro e avisam a interface. */
  private recordRolls(campaignId: string, entries: readonly RollEntry[]): void {
    void this.rollLog.add(campaignId, entries).then(
      () => {
        for (const entry of entries) for (const listener of this.rollListeners) listener(entry);
      },
      (error: unknown) => console.error('Falha ao registrar rolagem', error),
    );
  }

  /**
   * Manda uma mensagem no chat da sessão. Aceita os comandos do chat (`parseChatInput`):
   * `/r 1d20+3` rola dados (a rolagem entra no registro, como as outras) e `/me` descreve uma
   * ação. `character` fala como o personagem (ou um NPC); `to` sussurra a uma pessoa.
   */
  async say(input: {
    text: string;
    character?: string;
    to?: { id: string; name: string };
  }): Promise<Result<ChatMessage | RollEntry, Issue>> {
    const parsed = parseChatInput(input.text);
    if (!parsed) return failure('mensagem-vazia', 'Escreva a mensagem (ou /r 1d20 para rolar).');
    const active = this.active;
    if (!active) return failure('sem-sessao', 'O chat funciona com a sessão aberta.');
    if (parsed.kind === 'rolagem') {
      return this.roll({ label: parsed.label, expression: parsed.expression });
    }
    const character = input.character?.trim().slice(0, 100);
    const kind = parsed.kind === 'acao' ? 'acao' : character ? 'personagem' : 'fala';
    const message: ChatMessage = {
      id: this.newId(),
      at: this.clock.now(),
      authorId: active.author.id,
      authorName: active.author.name,
      kind,
      text: parsed.text.slice(0, CHAT_TEXT_LIMIT),
      ...(character && { character }),
      ...(input.to && { to: input.to.id, toName: input.to.name }),
    };
    if (!ChatMessageSchema.safeParse(message).success) {
      return failure('mensagem-invalida', 'Não foi possível enviar esta mensagem.');
    }
    if (!(await active.shareChat(message))) {
      return failure(
        'sem-conexao',
        input.to
          ? 'A mensagem não foi enviada: sem conexão, ou a pessoa saiu da sessão.'
          : 'Sem conexão com o Mestre: a mensagem não foi enviada.',
      );
    }
    await this.chatLog.add(active.campaignId, [message]);
    return ok(message);
  }

  /** Chat de uma campanha (o que este aparelho viu), da mais antiga para a mais recente. */
  chat(campaignId: string): Promise<ChatMessage[]> {
    return this.chatLog.list(campaignId);
  }

  /** Avisa quando chega uma mensagem de outra pessoa da mesa. */
  onChat(listener: (message: ChatMessage) => void): () => void {
    this.chatListeners.add(listener);
    return () => this.chatListeners.delete(listener);
  }

  /** Mensagens de outros participantes: ficam no chat da campanha e avisam a interface. */
  private recordChat(campaignId: string, messages: readonly ChatMessage[]): void {
    void this.chatLog.add(campaignId, messages).then(
      () => {
        for (const message of messages)
          for (const listener of this.chatListeners) listener(message);
      },
      (error: unknown) => console.error('Falha ao registrar mensagem', error),
    );
  }

  /** Valores secretos de uma ficha de jogador (só no aparelho do Mestre). */
  async secretValues(campaignId: string, sheetId: string): Promise<Record<string, FieldValue>> {
    return (await this.secrets.get(campaignId, sheetId))?.values ?? {};
  }

  /** Dados do sistema da campanha (`4dF`), para as rolagens da sessão. */
  private async campaignDice(campaignId: string): Promise<readonly CustomDie[]> {
    const campaign = await this.campaigns.get(campaignId);
    return (campaign && (await this.catalog.get(campaign.templateRef.id))?.dice) ?? [];
  }

  private async compiledFor(campaign: Campaign): Promise<CompiledTemplate | undefined> {
    const template = await this.catalog.get(campaign.templateRef.id);
    return template ? this.catalog.compile(template) : undefined;
  }

  /**
   * Busca o convite completo pelo código curto. Funciona com a sessão do Mestre aberta;
   * o convite chega conferido (ver `fetchInviteByCode`).
   */
  fetchInvite(code: string, signal?: AbortSignal): Promise<InviteLobbyResult> {
    return fetchInviteByCode(this.rooms.lease(inviteLobbyRoom(code)), code, {
      ...(signal ? { signal } : {}),
    });
  }

  /** Pelo id, a campanha guardada; no convite, a que ainda não está neste aparelho. */
  private async campaignOf(target: string | Campaign): Promise<Campaign | undefined> {
    return typeof target === 'string' ? this.campaigns.get(target) : target;
  }

  /**
   * Pede ao Mestre o sistema da campanha e o instala. Funciona quando o Mestre está com a
   * sessão aberta; espera por ele até o tempo limite.
   */
  async receiveTemplate(target: string | Campaign, signal?: AbortSignal): Promise<TemplateReceipt> {
    const campaign = await this.campaignOf(target);
    if (!campaign) return { ok: false, reason: 'campanha-ausente' };
    const result = await fetchTemplate(this.transportFor(campaign), {
      campaign: { id: campaign.id, gmId: campaign.gmId },
      templateId: campaign.templateRef.id,
      ...(signal ? { signal } : {}),
    });
    if (!result.ok) return result;
    return this.files.installTemplate(result.template);
  }

  /** O jogador pega, sem sair da sessão, uma ficha que o Mestre separou para ele. */
  async takeOffer(sheetId: string, copyId: string): Promise<CharacterSheet | null> {
    return (await this.active?.takeOffer?.(sheetId, copyId)) ?? null;
  }

  /** As fichas que o Mestre colocou na mesa, para quem ainda não tem personagem. */
  async watchOffers(
    target: string | Campaign,
    onChange: (state: OffersState) => void,
  ): Promise<OfferWatch | null> {
    const campaign = await this.campaignOf(target);
    if (!campaign) return null;
    const userId = await this.device.getDeviceId();
    const member = campaign.members.find((m) => m.userId === userId);
    return watchOffers(
      this.transportFor(campaign),
      { id: campaign.id, gmId: campaign.gmId, ...(campaign.gmKey && { gmKey: campaign.gmKey }) },
      { userId, displayName: member?.displayName ?? 'Jogador' },
      onChange,
    );
  }

  /**
   * O Mestre altera a ordem de turno (iniciar, definir iniciativas, passar a vez,
   * encerrar com `null`). Os jogadores recebem a versão sem os ocultos.
   */
  updateInitiative(
    campaignId: string,
    change: (current: Tracker | null) => Tracker | null,
  ): Result<void, Issue> {
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para conduzir o combate.');
    }
    const next = change(snapshot.initiative);
    if (next !== null && !TrackerSchema.safeParse(next).success) {
      return failure('ordem-invalida', 'Ordem de turno inválida.');
    }
    this.active?.setInitiative?.(next);
    return ok(undefined);
  }

  /**
   * Muda o que alguém gastou no turno: o Mestre, de qualquer um; o jogador, só o dele. O
   * jogador vê na hora, e a ordem de turno que volta do Mestre confirma.
   */
  changeTurn(combatantId: string, change: (turn: TurnSpent) => TurnSpent): void {
    const live = this.snapshot;
    if (live.kind === 'mestre') {
      this.updateInitiative(live.campaignId, (now) => now && changeTurn(now, combatantId, change));
    } else if (live.kind === 'jogador' && live.sheetId === combatantId) {
      const mine = live.initiative?.combatants.find(({ id }) => id === combatantId);
      if (mine) this.active?.act?.({ kind: 'gasto', turn: change(mine.turn ?? FRESH_TURN) });
    }
  }
  /** O que um jogador mandou, aplicado na ordem do Mestre. */
  private playAction(tracker: Tracker, sheetId: string, action: TurnAction): Tracker {
    if (action.kind === 'passar') return passTurn(tracker, sheetId, action.round);
    if (action.kind === 'gasto') return changeTurn(tracker, sheetId, () => action.turn);
    return canPlayCard(tracker, sheetId, action.spent)
      ? dealCard(tracker, sheetId, action.card, action.spent)
      : tracker;
  }
  /** Leva à mesa a carta da iniciativa: o Mestre, a de qualquer um; o jogador, a dele. */
  playCard(combatantId: string, card: string, spent = false): void {
    const live = this.snapshot;
    if (live.kind === 'mestre') {
      this.updateInitiative(
        live.campaignId,
        (now) => now && dealCard(now, combatantId, card, spent),
      );
    } else if (live.kind === 'jogador' && live.sheetId === combatantId) {
      this.active?.act?.({ kind: 'carta', card, spent });
    }
  }
  /** Termina a vez de quem está agindo: o Mestre, a de qualquer um; o jogador, a dele. */
  passTurn(combatantId: string): void {
    const live = this.snapshot;
    if (live.kind === 'nenhuma' || !live.initiative) return;
    const { round } = live.initiative;
    if (live.kind === 'mestre') {
      this.updateInitiative(live.campaignId, (now) => now && passTurn(now, combatantId, round));
    } else if (live.sheetId === combatantId) this.active?.act?.({ kind: 'passar', round });
  }

  /** O Mestre mostra o palco do combate, ou o fecha com `null`. */
  setStage(stage: Stage | null, pictures: ReadonlyMap<string, string> = new Map()): void {
    this.active?.setStage?.(stage, pictures);
  }
  /** O jogador mexe no personagem dele, no palco. */
  playStage(action: StageAction): void {
    this.active?.playStage?.(action);
  }
  /** A mesa do Mestre já aplicou o que os jogadores fizeram no palco, até este número. */
  clearStageCalls(until: number): void {
    this.active?.clearStageCalls?.(until);
  }

  /** O Mestre começa um duelo, ou o encerra com `null`. */
  setDuel(duel: LiveDuel | null): void {
    this.active?.setDuel?.(duel);
  }
  /** Joga no duelo: o jogador, pela ficha dele; o Mestre, pelo lado que disser. */
  playDuel(action: DuelAction, side?: DuelSide): void {
    const live = this.snapshot;
    if (live.kind === 'jogador') this.active?.playDuel?.(action);
    else if (live.kind === 'mestre' && live.duel && side !== undefined) {
      this.setDuel(playDuel(live.duel, side, action));
    }
  }

  /** O Mestre toca uma trilha da biblioteca para a mesa (do começo). */
  async playTrack(
    campaignId: string,
    trackId: string,
    options: { loop?: boolean } = {},
  ): Promise<Result<void, Issue>> {
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para tocar música para a mesa.');
    }
    const track = await this.tracks.get(campaignId, trackId);
    if (!track) return failure('trilha-ausente', 'Esta trilha não existe mais.');
    const { id: _id, origin: _origin, createdAt: _createdAt, ...info } = track.meta;
    const loop = options.loop ?? snapshot.music?.loop ?? true;
    this.active?.setMusic?.({
      state: { track: info, playing: true, loop, position: 0 },
      data: track.data,
    });
    return ok(undefined);
  }

  /**
   * O Mestre pausa, retoma ou liga/desliga o repetir da música atual. `position`: o ponto da
   * trilha agora (em segundos), para a mesa pausar ou continuar dali.
   */
  async updateMusic(
    campaignId: string,
    change: { playing?: boolean; loop?: boolean; position?: number },
  ): Promise<void> {
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId || !snapshot.music) {
      return;
    }
    const current = snapshot.music;
    const stored = await this.tracks.findByHash(campaignId, current.track.hash);
    if (!stored) return;
    this.active?.setMusic?.({
      state: {
        ...current,
        ...(change.playing !== undefined && { playing: change.playing }),
        ...(change.loop !== undefined && { loop: change.loop }),
        position: Math.max(0, change.position ?? current.position),
      },
      data: stored.data,
    });
  }

  /** O jogador baixa já a trilha que toca (depois de ligar "Baixar músicas"). */
  fetchMusic(): void {
    this.active?.fetchMusic?.();
  }

  /** O Mestre para a música da mesa. */
  stopMusic(campaignId: string): void {
    const snapshot = this.snapshot;
    if (snapshot.kind === 'mestre' && snapshot.campaignId === campaignId) {
      this.active?.setMusic?.(null);
    }
  }

  /**
   * O Mestre mostra uma imagem da campanha à mesa, em tela cheia. `title` troca o nome que a
   * mesa lê (o retrato de uma criatura leva o nome atual dela).
   */
  async showCutscene(
    campaignId: string,
    imageId: string,
    title?: string,
  ): Promise<Result<void, Issue>> {
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para mostrar imagens à mesa.');
    }
    const image = await this.images.get(campaignId, imageId);
    if (!image) return failure('imagem-ausente', 'Esta imagem não existe mais.');
    const { id: _id, origin: _origin, createdAt: _createdAt, ...info } = image.meta;
    this.active?.setCutscene?.({
      info: title === undefined ? info : { ...info, title },
      data: image.data,
    });
    return ok(undefined);
  }

  /** O Mestre fecha a imagem para toda a mesa. */
  hideCutscene(campaignId: string): void {
    const snapshot = this.snapshot;
    if (snapshot.kind === 'mestre' && snapshot.campaignId === campaignId) {
      this.active?.setCutscene?.(null);
    }
  }

  /** O Mestre manda um documento para todos ou um jogador, abrindo-o em tela cheia na sessão. */
  presentDocument(
    campaignId: string,
    doc: StoredDocument,
    target: 'todos' | string,
  ): Result<void, Issue> {
    const snapshot = this.snapshot;
    if (snapshot.kind !== 'mestre' || snapshot.campaignId !== campaignId) {
      return failure('sem-sessao', 'Abra a sessão para mandar documentos à mesa.');
    }
    this.active?.presentDocument?.(doc, target);
    return ok(undefined);
  }

  private muralImages(campaignId: string): MuralImageStore {
    return {
      read: async (hash) => (await this.images.findByHash(campaignId, hash))?.data,
      save: (image, data) =>
        storeMuralImage(this.images, campaignId, image, data, this.clock.now()),
    };
  }

  /** O que chegou da mesa entra na cópia do mural deste aparelho. */
  private receiveMural(campaignId: string, changes: Mural, separate = false): void {
    changeMural(this.murals, this.images, campaignId, (mural) =>
      mergeMural(mural, separate ? separateNewCards(mural, changes, this.clock.now()) : changes),
    ).catch((error: unknown) => console.error('Falha ao gravar o mural', error));
  }

  private receiveShip(campaignId: string, changes: Ship): void {
    this.ships
      .change(campaignId, (ship) => mergeShip(ship, changes))
      .catch((error: unknown) => console.error('Falha ao gravar o navio', error));
  }

  /** Cada mudança no mural ou no navio deste aparelho segue para a mesa, sem um envio por tecla. */
  private watch<T>(read: () => Promise<T>, send: (value: T) => void): () => void {
    let latest: T | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = liveQuery(read).subscribe({
      next: (value) => {
        latest = value;
        timer ??= setTimeout(() => {
          timer = undefined;
          if (latest) send(latest);
        }, MURAL_SEND_DELAY);
      },
    });
    return () => {
      clearTimeout(timer);
      watch.unsubscribe();
    };
  }

  private changeSchedule(campaignId: string, change: (schedule: Schedule) => Schedule): void {
    this.schedules
      .change(campaignId, change)
      .catch((error: unknown) => console.error('Falha ao guardar a agenda', error));
  }

  /** Encerra a sessão atual, salvando o estado para continuar depois. */
  async stop(): Promise<void> {
    const active = this.active;
    if (!active) return;
    this.active = null;
    clearTimeout(this.saveTimer);
    await active.save();
    await active.stop();
    this.setSnapshot(IDLE);
  }

  /** Salva já o estado pendente (ex.: a aba vai ser fechada). */
  async flush(): Promise<void> {
    clearTimeout(this.saveTimer);
    await this.active?.save();
  }

  /** Grava a capa recebida do Mestre (ou a remove). */
  private async saveCover(campaignId: string, cover: Cover | null): Promise<void> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return;
    const next = withCover(campaign, cover, this.clock.now());
    if (next !== campaign) await this.campaigns.save(next);
  }

  /** Grava na campanha a chave do Mestre provada na primeira conexão (a primeira prevalece). */
  private async pinGmKey(campaignId: string, gmKey: string): Promise<void> {
    const campaign = await this.campaigns.get(campaignId);
    if (campaign) await this.campaigns.save(withGmKey(campaign, gmKey, this.clock.now()));
  }

  private transportFor(campaign: Campaign): SyncTransport {
    return this.rooms.lease({ roomId: campaign.id, secret: campaign.secret });
  }

  private scheduleSave(): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.active
        ?.save()
        .catch((error: unknown) => console.error('Falha ao salvar a sessão', error));
    }, SAVE_DELAY);
  }

  private setSnapshot(next: LiveSession): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

const failure = (code: string, message: string): { ok: false; error: Issue } =>
  err({ code, path: [], message });

const isSecret = (compiled: CompiledTemplate | undefined, fieldId: string) =>
  compiled?.fieldsById.get(fieldId)?.visibility === 'gm';

/** A ficha como o Mestre deve recebê-la: sem os campos secretos (que só ele preenche). */
export function withoutSecrets(sheet: CharacterSheet, compiled: CompiledTemplate | undefined) {
  if (!compiled?.template.fields.some((f) => f.visibility === 'gm')) return sheet;
  const values = Object.fromEntries(
    Object.entries(sheet.values).filter(([fieldId]) => !isSecret(compiled, fieldId)),
  );
  return { ...sheet, values };
}

/**
 * Alterações do Mestre aceitas na ficha local: campos do sistema, não secretos, com valor
 * válido para o tipo do campo. O resto é ignorado (o conteúdo veio da rede).
 */
function acceptedChanges(
  compiled: CompiledTemplate,
  changes: RemoteChanges,
): Record<string, FieldValue> {
  const accepted: Record<string, FieldValue> = {};
  for (const [fieldId, value] of Object.entries(changes)) {
    const field = compiled.fieldsById.get(fieldId);
    if (!field || field.type === 'computed' || field.visibility === 'gm') continue;
    if (valueProblem(field, value) === undefined) accepted[fieldId] = value;
  }
  return accepted;
}

/**
 * Bônus aceitos numa ficha: só os alvos que são campos de número ou calculados do sistema, e
 * não secretos. Um bônus sem nenhum alvo válido sai (o conteúdo pode ter vindo da rede).
 */
export function acceptedBonuses(compiled: CompiledTemplate, bonuses: readonly Bonus[]): Bonus[] {
  const accepted: Bonus[] = [];
  for (const bonus of bonuses) {
    const targets = bonus.targets.filter(({ fieldId }) => {
      const field = compiled.fieldsById.get(fieldId);
      return (
        field !== undefined &&
        (field.type === 'number' || field.type === 'computed') &&
        field.visibility !== 'gm'
      );
    });
    if (targets.length > 0) accepted.push({ ...bonus, targets });
  }
  return accepted;
}

/** A resposta ao pedido entra (ou substitui a anterior de quem rolou). */
function answered(request: GmRequest, entry: RollEntry): GmRequest {
  return {
    ...request,
    answers: [...request.answers.filter((a) => a.authorId !== entry.authorId), entry],
  };
}
