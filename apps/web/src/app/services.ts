import {
  DexieCampaignRepository,
  DexieDeviceRepository,
  DexieDiscordRepository,
  DexieDocumentRepository,
  DexieDraftRepository,
  DexieRollLogRepository,
  DexieChatRepository,
  DexieFriendRepository,
  DexieGmKeyRepository,
  DexieImageRepository,
  DexieTrackRepository,
  DexieJournalRepository,
  DexieMuralRepository,
  DexieShipRepository,
  DexieScheduleRepository,
  DexieWorldCalendarRepository,
  DexieSecretValuesRepository,
  DexieSessionStateRepository,
  DexieSheetRepository,
  DexieStoryRepository,
  DexieTemplateRepository,
  TabulaDatabase,
} from '@tabula/storage';
import type { DieRoller } from '@tabula/domain';
import { generateGmKeyPair, SilentPostOffice, type GmKeyPair, type PostOffice } from '@tabula/sync';
import { BUILTIN_TEMPLATES, RETIRED_TEMPLATES } from '@tabula/templates';
import { ONE_SHOT_PACKS, type OneShotPack } from '@/oneshot/pacote';
import { CampaignService } from './campaigns';
import { DiceTable } from './dice-table';
import { DocumentService } from './documents';
import { TemplateEditorService } from './editor';
import { TemplateCatalog } from './catalog';
import { FileService } from './files';
import { FriendsService } from './friends';
import { JournalService } from './journal';
import { MuralService } from './mural';
import { ShipService } from './ship';
import { WorldCalendarService } from './world';
import { ScheduleService } from './schedule';
import { MusicService } from './music';
import { SoundService } from './sounds';
import { createWebAudioPlayer, type SoundPlayer } from '@/lib/sounds';
import { createBrowserAttention, type Attention } from '@/lib/attention';
import { sendToDiscord, type WebhookSender } from '@/lib/discord-http';
import { DiscordService } from './discord';
import { GalleryService } from './gallery';
import { processImage as browserProcessImage, type ImageProcessor } from '@/lib/image-processing';
import { randomSecret } from './invite-link';
import { LiveSessionManager, type TransportFactory } from './live-session';
import { RegistryService, type RegistrySource, type Sha256 } from './registry';
import { BackupService } from './backup';
import { HttpRegistrySource, webSha256 } from './registry-http';
import { StoryService } from './story';
import { SheetNoteService } from './sheet-notes';
import { SheetService, type Clock, type IdGenerator } from './sheets';

/**
 * Dado justo com o gerador criptográfico do navegador. Descarta os valores que tornariam a
 * divisão desigual (amostragem por rejeição), para todas as faces terem a mesma chance.
 */
export const cryptoDie: DieRoller = (sides) => {
  const limit = Math.floor(0x1_0000_0000 / sides) * sides;
  const buffer = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buffer);
    const value = buffer[0] as number;
    if (value < limit) return (value % sides) + 1;
  }
};

/** Raiz de composição: liga as portas do domínio às implementações concretas. */
export interface Services {
  catalog: TemplateCatalog;
  /** One-shots com personagens prontos deste build (pasta `oneshot/pacotes`, fora do Git). */
  oneShots: readonly OneShotPack[];
  sheets: SheetService;
  sheetNotes: SheetNoteService;
  files: FileService;
  campaigns: CampaignService;
  session: LiveSessionManager;
  registry: RegistryService;
  editor: TemplateEditorService;
  /** Diário da campanha (notas do Mestre e entradas compartilhadas). */
  journal: JournalService;
  /** Documentos da campanha (Acervo do Mestre e recebidos pelos jogadores). */
  documents: DocumentService;
  /** História do Mestre: notas ligadas e o quadro. */
  story: StoryService;
  mural: MuralService;
  /** Navio do bando (One Piece), um por campanha. */
  ship: ShipService;
  /** Sessões marcadas em cada campanha e quem vai. */
  schedule: ScheduleService;
  /** O calendário do mundo de cada campanha: a data da história e o que acontece nela. */
  world: WorldCalendarService;
  /** Avisos das sessões num canal do Discord (só do Mestre). */
  discord: DiscordService;
  music: MusicService;
  /** Cópia de segurança do aparelho (fazer, conferir e restaurar). */
  backup: BackupService;
  sounds: SoundService;
  /** A mesa de dados 3D (a janela dos dados). */
  diceTable: DiceTable;
  /** Avisa fora do app (título piscando, barra de tarefas, notificação do sistema). */
  attention: Attention;
  /** Galeria de imagens da campanha (cutscene). */
  gallery: GalleryService;
  /** Amigos: pedidos, convites para a mesa e quem está no app. */
  friends: FriendsService;
  device: DexieDeviceRepository;
  /** Repositórios para consultas reativas (listas). */
  sheetRepository: DexieSheetRepository;
  campaignRepository: DexieCampaignRepository;
  friendRepository: DexieFriendRepository;
}

export interface ServiceOptions {
  clock?: Clock;
  ids?: IdGenerator;
  newSecret?: () => string;
  /** Gera o par de chaves do Mestre de uma campanha. */
  newGmKey?: () => GmKeyPair;
  /** Reduz as imagens da galeria (no navegador, com canvas; nos testes, uma falsa). */
  processImage?: ImageProcessor;
  /** Toca os avisos sonoros (nos testes, um que só anota). */
  soundPlayer?: SoundPlayer;
  attention?: Attention;
  /** Manda os avisos ao Discord (nos testes, um que só anota). */
  sendWebhook?: WebhookSender;
  /** Transporte da sessão ao vivo: WebRTC no app; rede em memória nos testes. */
  createTransport?: TransportFactory;
  /** Correio dos amigos: relays públicos no app; em memória nos testes. Sem ele, não há rede. */
  createPostOffice?: () => PostOffice;
  /** Repositório de sistemas da comunidade: CDN no app; memória nos testes. */
  registrySource?: RegistrySource;
  sha256?: Sha256;
  appVersion?: string;
  /** Dados: criptográficos no app; previsíveis nos testes. */
  dieRoller?: DieRoller;
  oneShots?: readonly OneShotPack[];
}

export function createServices(
  db: TabulaDatabase = new TabulaDatabase(),
  {
    clock = { now: () => Date.now() },
    ids = { newId: () => crypto.randomUUID() },
    newSecret = randomSecret,
    newGmKey = generateGmKeyPair,
    processImage = browserProcessImage,
    soundPlayer,
    attention,
    sendWebhook = sendToDiscord,
    createTransport = () => {
      throw new Error('Transporte da sessão não configurado');
    },
    createPostOffice = () => new SilentPostOffice(),
    registrySource = new HttpRegistrySource(),
    sha256 = webSha256,
    appVersion = __APP_VERSION__,
    dieRoller = cryptoDie,
    // Nos testes, só os pacotes que o teste passar: o resultado não depende da pasta local.
    oneShots = import.meta.env.MODE === 'test' ? [] : ONE_SHOT_PACKS,
  }: ServiceOptions = {},
): Services {
  const sheetRepository = new DexieSheetRepository(db);
  const templateRepository = new DexieTemplateRepository(db);
  const device = new DexieDeviceRepository(db, ids.newId);
  const campaignRepository = new DexieCampaignRepository(db);
  const catalog = new TemplateCatalog(
    templateRepository,
    [...BUILTIN_TEMPLATES, ...oneShots.map((pack) => pack.template)],
    RETIRED_TEMPLATES,
  );
  const sheets = new SheetService(
    sheetRepository,
    catalog,
    device,
    clock,
    ids,
    processImage,
    campaignRepository,
  );
  const sessionStates = new DexieSessionStateRepository(db);
  const secrets = new DexieSecretValuesRepository(db);
  const rollLog = new DexieRollLogRepository(db);
  const gmKeys = new DexieGmKeyRepository(db);
  const journal = new DexieJournalRepository(db);
  const documents = new DexieDocumentRepository(db);
  const story = new DexieStoryRepository(db);
  const images = new DexieImageRepository(db);
  const murals = new DexieMuralRepository(db);
  const ships = new DexieShipRepository(db);
  const schedules = new DexieScheduleRepository(db);
  const worlds = new DexieWorldCalendarRepository(db);
  const discordNotices = new DexieDiscordRepository(db);
  const discord = new DiscordService(discordNotices, campaignRepository, sendWebhook, clock);
  const chat = new DexieChatRepository(db);
  const tracks = new DexieTrackRepository(db);
  const files = new FileService(
    sheetRepository,
    templateRepository,
    catalog,
    clock,
    ids,
    device,
    processImage,
  );
  const session = new LiveSessionManager(
    campaignRepository,
    sheetRepository,
    sessionStates,
    device,
    createTransport,
    clock,
    catalog,
    files,
    secrets,
    rollLog,
    dieRoller,
    ids.newId,
    gmKeys,
    newGmKey,
    journal,
    images,
    chat,
    tracks,
    documents,
    murals,
    ships,
    schedules,
    worlds,
  );
  const friendRepository = new DexieFriendRepository(db);
  const friends = new FriendsService(
    friendRepository,
    device,
    campaignRepository,
    session,
    clock,
    ids,
    createPostOffice,
    sheetRepository,
    catalog,
    createTransport,
    schedules,
    gmKeys,
  );
  return {
    catalog,
    oneShots,
    device,
    sheetRepository,
    campaignRepository,
    friendRepository,
    friends,
    sheets,
    sheetNotes: new SheetNoteService(sheetRepository, clock, ids),
    files,
    editor: new TemplateEditorService(
      new DexieDraftRepository(db),
      templateRepository,
      catalog,
      clock,
      ids,
      processImage,
    ),
    registry: new RegistryService(registrySource, catalog, files, sha256, appVersion),
    session,
    backup: new BackupService(db, session, clock),
    journal: new JournalService(journal, clock, ids),
    documents: new DocumentService(documents, clock, ids),
    story: new StoryService(story, clock, ids),
    mural: new MuralService(murals, images, campaignRepository, device, processImage, clock, ids),
    ship: new ShipService(ships, campaignRepository, device, clock, ids),
    schedule: new ScheduleService(
      schedules,
      campaignRepository,
      device,
      clock,
      ids,
      (campaignId) => friends.shareSchedule(campaignId),
      discord,
    ),
    discord,
    world: new WorldCalendarService(worlds, campaignRepository, device, ids),
    diceTable: new DiceTable(session),
    sounds: new SoundService(device, soundPlayer ?? createWebAudioPlayer()),
    attention: attention ?? createBrowserAttention(),
    gallery: new GalleryService(images, processImage, clock, ids),
    music: new MusicService(tracks, clock, ids),
    campaigns: new CampaignService(
      campaignRepository,
      sessionStates,
      secrets,
      rollLog,
      sheetRepository,
      sheets,
      catalog,
      device,
      clock,
      ids,
      newSecret,
      gmKeys,
      newGmKey,
      journal,
      images,
      chat,
      processImage,
      tracks,
      story,
      documents,
      murals,
      ships,
      schedules,
      discordNotices,
      worlds,
    ),
  };
}
