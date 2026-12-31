import type { DiscordNotices } from './discord/notices';
import type { Campaign } from './campaign/schema';
import type { RollEntry } from './dice/log';
import type { ChatMessage } from './chat/schema';
import type { Friend, FriendSelf } from './friends/schema';
import type { StoredDocument } from './document/schema';
import type { JournalEntry } from './journal/schema';
import type { StoredImage } from './cutscene/schema';
import type { Mural } from './mural/schema';
import type { Schedule } from './schedule/schema';
import type { Ship } from './ship/schema';
import type { StoredTrack } from './music/schema';
import type { StoryNote, StoryOutline } from './story/schema';
import type { CharacterSheet, FieldValue } from './sheet/schema';
import type { Portrait } from './sheet/portrait';
import type { SoundSettings } from './preferences/sounds';
import type { SystemTemplate } from './template/schema';
import type { WorldCalendar } from './world/schema';

/**
 * Portas de persistência. O domínio e a aplicação dependem destas interfaces; a
 * implementação (IndexedDB, memória em testes…) fica em `@tabula/storage`.
 */

/** Templates instalados pelo usuário (comunidade ou criados localmente). Um por `id`. */
export interface TemplateRepository {
  /** Salva ou substitui o template com o mesmo `id`. */
  save(template: SystemTemplate): Promise<void>;
  get(id: string): Promise<SystemTemplate | undefined>;
  /** Ordenados por nome. */
  list(): Promise<SystemTemplate[]>;
  delete(id: string): Promise<void>;
}

/**
 * Rascunho do criador de sistemas. Pode estar inválido enquanto é editado: só vira um
 * template instalado (validado) ao salvar.
 */
export interface TemplateDraft {
  id: string;
  template: SystemTemplate;
  /** ID do sistema instalado que este rascunho altera; ausente se nunca foi salvo. */
  editing?: string;
  updatedAt: number;
}

export interface DraftRepository {
  /** Salva ou substitui o rascunho com o mesmo `id`. */
  save(draft: TemplateDraft): Promise<void>;
  get(id: string): Promise<TemplateDraft | undefined>;
  /** Ordenados da alteração mais recente para a mais antiga. */
  list(): Promise<TemplateDraft[]>;
  delete(id: string): Promise<void>;
}

export interface SheetRepository {
  /** Salva ou substitui a ficha com o mesmo `id`. */
  save(sheet: CharacterSheet): Promise<void>;
  get(id: string): Promise<CharacterSheet | undefined>;
  /** Ordenadas da alteração mais recente para a mais antiga. */
  list(): Promise<CharacterSheet[]>;
  /** Fichas baseadas em um template, para atualizar todas quando ele mudar. */
  listByTemplate(templateId: string): Promise<CharacterSheet[]>;
  /**
   * Altera apenas os campos informados, de forma atômica. Usado na edição campo a campo,
   * para não regravar a ficha inteira (e não sobrescrever outra edição concorrente).
   * @returns `false` se a ficha não existe.
   */
  update(id: string, changes: SheetChanges): Promise<boolean>;
  /**
   * Como `update`, com o que mudar decidido a partir da ficha de agora, sem que outra gravação
   * entre no meio. `null` não muda nada.
   */
  change(id: string, change: (sheet: CharacterSheet) => SheetChanges | null): Promise<boolean>;
  delete(id: string): Promise<void>;
}

export interface SheetChanges {
  name?: string;
  /** Bônus de itens, maldições e bênçãos (a lista inteira). */
  bonuses?: CharacterSheet['bonuses'];
  /** Anotações (a lista inteira). */
  notes?: CharacterSheet['notes'];
  /** Novo retrato; `null` remove. */
  portrait?: Portrait | null;
  /** Valores a substituir, por ID de campo. Os demais campos ficam intactos. */
  values?: CharacterSheet['values'];
  updatedAt: number;
}

/** Campanhas deste dispositivo (como Mestre ou como jogador). */
export interface CampaignRepository {
  /** Salva ou substitui a campanha com o mesmo `id`. */
  save(campaign: Campaign): Promise<void>;
  get(id: string): Promise<Campaign | undefined>;
  /** Ordenadas da alteração mais recente para a mais antiga. */
  list(): Promise<Campaign[]>;
  delete(id: string): Promise<void>;
}

/** Configurações e dados do dispositivo local. */
export interface DeviceRepository {
  /** ID estável deste dispositivo/usuário local, criado na primeira chamada. */
  getDeviceId(): Promise<string>;
  /** Nome de exibição usado na última vez (para preencher formulários). */
  getDisplayName(): Promise<string | undefined>;
  setDisplayName(name: string): Promise<void>;
  /** Preferências de som (as padrão, se nunca foram salvas ou estão inválidas). */
  getSoundSettings(): Promise<SoundSettings>;
  setSoundSettings(settings: SoundSettings): Promise<void>;
  /** O que uma ficha própria guarda neste aparelho (criações, mesa do Mestre), por prefixo da chave. */
  listKept(prefix: string): Promise<[key: string, value: string][]>;
  /** Guarda um texto da ficha própria; `null` apaga. */
  setKept(key: string, value: string | null): Promise<void>;
}

/**
 * Estado da sessão ao vivo guardado entre sessões (bytes opacos do motor de sincronização),
 * para continuar de onde parou. Um registro por ficha, do lado do Mestre e do jogador.
 */
export interface SessionStateRecord {
  campaignId: string;
  /** `mestre:<sheetId>` ou `jogador:<sheetId>`. */
  key: string;
  userId?: string;
  displayName?: string;
  /** Do lado do Mestre: é a ficha com que o jogador está na mesa agora. */
  seated?: boolean;
  state: Uint8Array;
  updatedAt: number;
}

export interface SessionStateRepository {
  list(campaignId: string): Promise<SessionStateRecord[]>;
  save(records: SessionStateRecord[]): Promise<void>;
  delete(campaignId: string, keys: readonly string[]): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/**
 * Valores dos campos secretos (visíveis só para o Mestre) das fichas dos jogadores. Ficam
 * apenas no aparelho do Mestre: nunca entram no documento sincronizado com o jogador.
 */
export interface SecretValuesRecord {
  campaignId: string;
  sheetId: string;
  values: Record<string, FieldValue>;
  updatedAt: number;
}

export interface SecretValuesRepository {
  get(campaignId: string, sheetId: string): Promise<SecretValuesRecord | undefined>;
  /** Altera só os campos informados, de forma atômica. */
  update(
    campaignId: string,
    sheetId: string,
    values: Record<string, FieldValue>,
    updatedAt: number,
  ): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/**
 * Chave privada do Mestre de uma campanha (assina a prova de identidade). Fica só no
 * aparelho do Mestre: nunca vai ao convite, ao documento sincronizado nem a exportações.
 */
export interface GmKeyRecord {
  campaignId: string;
  secretKey: string;
}

export interface GmKeyRepository {
  get(campaignId: string): Promise<GmKeyRecord | undefined>;
  save(record: GmKeyRecord): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Avisos no Discord, por campanha. Só no aparelho do Mestre: a cópia de segurança não os leva. */
export interface DiscordRepository {
  get(campaignId: string): Promise<DiscordNotices | undefined>;
  save(notices: DiscordNotices): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Amigos, pedidos de amizade e pessoas bloqueadas deste aparelho. Um registro por código. */
export interface FriendRepository {
  get(code: string): Promise<Friend | undefined>;
  list(): Promise<Friend[]>;
  save(friend: Friend): Promise<void>;
  /** Altera alguns campos de quem está na lista. @returns o registro novo, se existe. */
  update(code: string, changes: Partial<Friend>): Promise<Friend | undefined>;
  delete(code: string): Promise<void>;
  /** As chaves deste aparelho. `undefined` para quem nunca usou os amigos. */
  getSelf(): Promise<FriendSelf | undefined>;
  saveSelf(self: FriendSelf): Promise<void>;
  updateSelf(change: (self: FriendSelf) => FriendSelf): Promise<void>;
}

/**
 * Diário da campanha. No aparelho do Mestre: todas as entradas (notas e compartilhadas). No
 * aparelho do jogador: só as que o Mestre compartilhou.
 */
export interface JournalRepository {
  list(campaignId: string): Promise<JournalEntry[]>;
  save(campaignId: string, entry: JournalEntry): Promise<void>;
  delete(campaignId: string, entryId: string): Promise<void>;
  /** Apaga as entradas que não estão em `keep` (o Mestre deixou de compartilhar). */
  keepOnly(campaignId: string, keep: readonly string[]): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/**
 * Documentos da campanha. No aparelho do Mestre: todos os documentos criados no Acervo.
 * No aparelho do jogador: apenas os recebidos do Mestre (para reler mesmo fora da sessão).
 */
export interface DocumentRepository {
  list(campaignId: string): Promise<StoredDocument[]>;
  save(campaignId: string, document: StoredDocument): Promise<void>;
  /**
   * Lê o documento, grava o que `change` devolver (`null` não muda nada) e o devolve, tudo numa
   * transação: o texto salva sozinho enquanto o Mestre manda o documento.
   */
  change(
    campaignId: string,
    documentId: string,
    change: (document: StoredDocument) => StoredDocument | null,
  ): Promise<StoredDocument | undefined>;
  delete(campaignId: string, documentId: string): Promise<void>;
  /** Apaga os documentos recebidos que não estão em `keep` (o Mestre retirou ou apagou). */
  keepOnly(campaignId: string, keep: readonly string[]): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Mural de investigação: a cópia deste aparelho, por campanha. */
export interface MuralRepository {
  get(campaignId: string): Promise<Mural>;
  /**
   * Lê o mural, grava o que `change` devolver (o mesmo objeto não grava nada) e o devolve, tudo
   * numa transação: o que chega da mesa e o que se faz aqui não se atropelam.
   */
  change(campaignId: string, change: (mural: Mural) => Mural): Promise<Mural>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Navio do bando: a cópia deste aparelho, por campanha. Funciona como o mural. */
export interface ShipRepository {
  get(campaignId: string): Promise<Ship>;
  /** Como em `MuralRepository.change`: lê e grava numa transação. */
  change(campaignId: string, change: (ship: Ship) => Ship): Promise<Ship>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** As sessões marcadas e quem vai: a cópia deste aparelho, por campanha. */
export interface ScheduleRepository {
  get(campaignId: string): Promise<Schedule | undefined>;
  list(): Promise<Schedule[]>;
  /** Lê e grava numa transação. Sem agenda ainda, `change` recebe uma vazia. */
  change(campaignId: string, change: (schedule: Schedule) => Schedule): Promise<Schedule>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** O calendário do mundo, por campanha. O do jogador só tem o que a mesa vê. */
export interface WorldCalendarRepository {
  get(campaignId: string): Promise<WorldCalendar | undefined>;
  /** Lê e grava numa transação. `change` devolve o mesmo objeto para não gravar nada. */
  change(
    campaignId: string,
    change: (calendar: WorldCalendar | undefined) => WorldCalendar | undefined,
  ): Promise<WorldCalendar | undefined>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** História do Mestre (notas e colunas do quadro), guardada por campanha. */
export interface StoryRepository {
  list(campaignId: string): Promise<StoryNote[]>;
  /**
   * Lê as notas, grava as que `change` devolver e devolve o que gravou, tudo numa transação:
   * escrever o texto e arrastar o cartão ao mesmo tempo não desfaz nenhum dos dois.
   */
  change(
    campaignId: string,
    change: (notes: readonly StoryNote[]) => readonly StoryNote[],
  ): Promise<readonly StoryNote[]>;
  delete(campaignId: string, noteId: string): Promise<void>;
  /** Colunas e capítulos; `undefined` enquanto o Mestre não mexeu neles. */
  getOutline(campaignId: string): Promise<StoryOutline | undefined>;
  saveOutline(campaignId: string, outline: StoryOutline): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Uma imagem com o conteúdo. */
export interface ImageWithData {
  meta: StoredImage;
  data: Uint8Array;
}

/**
 * Imagens da campanha: a galeria do Mestre (`galeria`) e, no jogador, as recebidas ao ver
 * uma cutscene (`recebida`, guardadas para não baixar de novo).
 */
export interface ImageRepository {
  /** Só os dados (sem o conteúdo), das mais recentes para as mais antigas. */
  list(campaignId: string, origin: StoredImage['origin']): Promise<StoredImage[]>;
  get(campaignId: string, imageId: string): Promise<ImageWithData | undefined>;
  findByHash(campaignId: string, hash: string): Promise<ImageWithData | undefined>;
  save(campaignId: string, image: ImageWithData): Promise<void>;
  delete(campaignId: string, imageId: string): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Registro de rolagens da sessão, por campanha (as mais antigas saem após `LOG_LIMIT`). */
export interface RollLogRepository {
  /** Da mais antiga para a mais recente. */
  list(campaignId: string): Promise<RollEntry[]>;
  /** Acrescenta as rolagens novas (as já registradas, pelo `id`, são ignoradas). */
  add(campaignId: string, entries: readonly RollEntry[]): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/**
 * Chat da sessão, por campanha (as mais antigas saem após `CHAT_LIMIT`). Cada aparelho guarda
 * só o que viu: os sussurros de outras pessoas nunca chegam a ele.
 */
export interface ChatRepository {
  /** Da mais antiga para a mais recente. */
  list(campaignId: string): Promise<ChatMessage[]>;
  /** Acrescenta as mensagens novas (as já guardadas, pelo `id`, são ignoradas). */
  add(campaignId: string, messages: readonly ChatMessage[]): Promise<void>;
  deleteCampaign(campaignId: string): Promise<void>;
}

/** Uma trilha com o conteúdo. */
export interface TrackWithData {
  meta: StoredTrack;
  data: Uint8Array;
}

/**
 * Trilhas da campanha: a biblioteca do Mestre (`biblioteca`) e, no jogador, as recebidas ao
 * ouvir a música da mesa (`recebida`, guardadas para não baixar de novo).
 */
export interface TrackRepository {
  /** Só os dados (sem o conteúdo), das mais recentes para as mais antigas. */
  list(campaignId: string, origin: StoredTrack['origin']): Promise<StoredTrack[]>;
  get(campaignId: string, trackId: string): Promise<TrackWithData | undefined>;
  findByHash(campaignId: string, hash: string): Promise<TrackWithData | undefined>;
  save(campaignId: string, track: TrackWithData): Promise<void>;
  delete(campaignId: string, trackId: string): Promise<void>;
  /**
   * Apaga as trilhas recebidas mais antigas (de todas as campanhas) até o total caber em
   * `maxBytes`. A biblioteca do Mestre e as trilhas em `keep` (hash) nunca saem.
   */
  pruneReceived(maxBytes: number, keep: readonly string[]): Promise<void>;
  /** Quanto ocupam as trilhas recebidas, de todas as campanhas (bytes). */
  receivedBytes(): Promise<number>;
  deleteCampaign(campaignId: string): Promise<void>;
}
