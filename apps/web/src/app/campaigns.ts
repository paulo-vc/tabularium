import {
  BESTIARY_LIMIT,
  createCampaign,
  CreatureSchema,
  creatureProblems,
  type Creature,
  err,
  inviteFor,
  joinCampaign,
  linkedSheetId,
  linkSheet,
  offerSheet,
  withdrawOffer,
  LIMITS,
  NPC_LIMIT,
  ok,
  roleOf,
  COVER_MAX_CHARS,
  COVER_MAX_SIDE,
  CoverSchema,
  withCover,
  type Campaign,
  type CampaignInvite,
  type CampaignRepository,
  type CharacterSheet,
  type DeviceRepository,
  type DiscordRepository,
  type DocumentRepository,
  type GmKeyRepository,
  type JournalRepository,
  type MuralRepository,
  type ShipRepository,
  type ScheduleRepository,
  type WorldCalendarRepository,
  type ChatRepository,
  type ImageRepository,
  type TrackRepository,
  type Issue,
  type Result,
  type RollLogRepository,
  type SecretValuesRepository,
  type SessionStateRepository,
  type SheetRepository,
  type StoryRepository,
} from '@tabula/domain';
import { hashImage, sheetFitsOffer, type GmKeyPair } from '@tabula/sync';
import { embedImage, type ImageProcessor } from '@/lib/image-processing';
import type { TemplateCatalog } from './catalog';
import { inviteUrl } from './invite-link';
import type { Clock, IdGenerator, SheetService } from './sheets';
import { ensureGmIdentity } from './gm-identity';

const failure = (code: string, message: string): { ok: false; error: Issue } =>
  err({ code, path: [], message });

/** Retratos do bestiário: na tela, até 10rem; abertos ou mostrados à mesa, em tela cheia. */
const PORTRAIT_LIMITS = { maxSide: 1200, maxBytes: 600 * 1024 };

/** Um retrato por conteúdo, à parte da galeria: duas criaturas podem usar o mesmo. */
export const portraitId = (hash: string) => `criatura-${hash.slice(0, 55)}`;

/** Casos de uso das campanhas (mesas), do lado do Mestre e do jogador. */
export class CampaignService {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly sessionStates: SessionStateRepository,
    private readonly secrets: SecretValuesRepository,
    private readonly rollLog: RollLogRepository,
    private readonly sheetRepository: SheetRepository,
    private readonly sheets: SheetService,
    private readonly catalog: TemplateCatalog,
    private readonly device: DeviceRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly newSecret: () => string,
    private readonly gmKeys: GmKeyRepository,
    private readonly newGmKey: () => GmKeyPair,
    private readonly journal: JournalRepository,
    private readonly images: ImageRepository,
    private readonly chat: ChatRepository,
    private readonly processImage: ImageProcessor,
    private readonly tracks: TrackRepository,
    private readonly story: StoryRepository,
    private readonly documents: DocumentRepository,
    private readonly murals: MuralRepository,
    private readonly ships: ShipRepository,
    private readonly schedules: ScheduleRepository,
    private readonly discord: DiscordRepository,
    private readonly worlds: WorldCalendarRepository,
  ) {}

  /** O Mestre cria a campanha e define o sistema oficial dela. */
  async create(input: { name: string; templateId: string; gmName: string }): Promise<Campaign> {
    const template = await this.catalog.get(input.templateId);
    if (!template) throw new Error(`Sistema não encontrado: ${input.templateId}`);
    await this.device.setDisplayName(input.gmName);
    const identity = this.newGmKey();
    const campaign = createCampaign({
      id: this.ids.newId(),
      name: input.name,
      template,
      gm: { userId: await this.device.getDeviceId(), displayName: input.gmName },
      secret: this.newSecret(),
      gmKey: identity.publicKey,
      now: this.clock.now(),
    });
    await this.gmKeys.save({ campaignId: campaign.id, secretKey: identity.secretKey });
    await this.campaigns.save(campaign);
    return campaign;
  }

  /**
   * Campanhas do Mestre criadas antes de a chave nascer com a campanha ganham a chave agora:
   * todo convite leva a chave, e o jogador só aceita o Mestre que prova quem é.
   */
  async ensureGmKeys(): Promise<void> {
    const deviceId = await this.device.getDeviceId();
    for (const campaign of await this.campaigns.list()) {
      if (campaign.gmKey !== undefined || campaign.gmId !== deviceId) continue;
      await ensureGmIdentity(
        this.campaigns,
        this.gmKeys,
        this.newGmKey,
        campaign,
        this.clock.now(),
      );
    }
  }

  inviteLink(campaign: Campaign, baseUrl: string): string {
    return inviteUrl(inviteFor(campaign), baseUrl);
  }

  /**
   * O jogador entra pelo convite. Entrar de novo na mesma campanha não duplica nada:
   * devolve a campanha que já está no dispositivo.
   */
  async join(invite: CampaignInvite, displayName: string): Promise<Result<Campaign, Issue>> {
    const existing = await this.campaigns.get(invite.campaignId);
    if (existing) return ok(existing);
    const userId = await this.device.getDeviceId();
    const joined = joinCampaign(invite, { userId, displayName }, this.clock.now());
    if (!joined.ok) return joined;
    await this.device.setDisplayName(displayName);
    await this.campaigns.save(joined.value);
    return joined;
  }

  /** Vincula uma ficha existente do jogador (do sistema da campanha). */
  async linkSheet(campaignId: string, sheetId: string): Promise<Result<Campaign, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    const sheet = await this.sheetRepository.get(sheetId);
    if (!sheet) return failure('ficha-ausente', 'Ficha não encontrada.');
    const me = await this.me(campaign);
    const linked = linkSheet(campaign, me, sheet, this.clock.now());
    if (!linked.ok) return linked;
    // O que se mostrou a um Mestre (ou veio numa ficha copiada) não é para este.
    if (linkedSheetId(campaign, me.userId) !== sheetId) {
      await this.sheetRepository.change(sheetId, ({ notes }) =>
        notes?.some((note) => note.shared)
          ? {
              notes: notes.map((note) => ({ ...note, shared: false })),
              updatedAt: this.clock.now(),
            }
          : null,
      );
    }
    await this.campaigns.save(linked.value);
    return linked;
  }

  /** Cria uma ficha nova no sistema da campanha e já a vincula. */
  async createLinkedSheet(
    campaignId: string,
    name: string,
  ): Promise<Result<CharacterSheet, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (!(await this.catalog.get(campaign.templateRef.id))) {
      return failure(
        'sistema-ausente',
        `O sistema "${campaign.templateName}" não está instalado. Importe-o ou peça o arquivo ao Mestre.`,
      );
    }
    const sheet = await this.sheets.create({ name, templateId: campaign.templateRef.id });
    const linked = await this.linkSheet(campaignId, sheet.id);
    return linked.ok ? ok(sheet) : linked;
  }

  /**
   * O Mestre coloca uma ficha dele na mesa, para alguém ou para quem quiser (ou troca para quem
   * ela vai). Quem a pegar leva uma cópia.
   */
  async offerSheet(
    campaignId: string,
    sheetId: string,
    to?: { userId: string; displayName: string },
  ): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    const sheet = await this.sheetRepository.get(sheetId);
    if (!campaign || !sheet) return failure('ficha-ausente', 'Ficha não encontrada.');
    if (roleOf(campaign, await this.device.getDeviceId()) !== 'mestre') {
      return failure('nao-e-mestre', 'Só o Mestre coloca fichas na mesa.');
    }
    if (sheet.templateRef.id !== campaign.templateRef.id) {
      return failure('sistema-diferente', `Esta campanha usa "${campaign.templateName}".`);
    }
    if (!sheetFitsOffer(sheet)) {
      return failure('ficha-grande', 'As imagens desta ficha são grandes demais para enviar.');
    }
    const next = offerSheet(campaign, sheetId, to, this.clock.now());
    if ((next.offers?.length ?? 0) > LIMITS.members) {
      return failure('mesa-cheia', `A mesa tem o limite de ${LIMITS.members} fichas.`);
    }
    await this.campaigns.save(next);
    return ok(undefined);
  }

  /** Tira a ficha da mesa. Quem já a pegou continua com a cópia. */
  async withdrawOffer(campaignId: string, sheetId: string): Promise<void> {
    const campaign = await this.campaigns.get(campaignId);
    if (campaign) {
      await this.campaigns.save(withdrawOffer(campaign, sheetId, this.clock.now()));
    }
  }

  /** O Mestre põe uma ficha dele entre os NPCs da campanha. */
  async addNpc(campaignId: string, sheetId: string): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    const sheet = await this.sheetRepository.get(sheetId);
    if (!campaign || !sheet) return failure('ficha-ausente', 'Ficha não encontrada.');
    if (roleOf(campaign, await this.device.getDeviceId()) !== 'mestre') {
      return failure('nao-e-mestre', 'Só o Mestre guarda NPCs na campanha.');
    }
    if (sheet.templateRef.id !== campaign.templateRef.id) {
      return failure('sistema-diferente', `Esta campanha usa "${campaign.templateName}".`);
    }
    // Fichas apagadas deixam de contar.
    const known = await Promise.all(
      (campaign.npcs ?? []).map(async (id) => ((await this.sheetRepository.get(id)) ? [id] : [])),
    );
    const npcs = known.flat().filter((id) => id !== sheetId);
    if (npcs.length >= NPC_LIMIT) {
      return failure('npcs-demais', `A campanha tem o limite de ${NPC_LIMIT} NPCs.`);
    }
    await this.campaigns.save({
      ...campaign,
      npcs: [...npcs, sheetId],
      updatedAt: this.clock.now(),
    });
    return ok(undefined);
  }

  /** Cria a ficha de um NPC no sistema da campanha. */
  async createNpc(campaignId: string, name: string): Promise<Result<CharacterSheet, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (!(await this.catalog.get(campaign.templateRef.id))) {
      return failure('sistema-ausente', `O sistema "${campaign.templateName}" não está instalado.`);
    }
    if ((campaign.npcs?.length ?? 0) >= NPC_LIMIT) {
      return failure('npcs-demais', `A campanha tem o limite de ${NPC_LIMIT} NPCs.`);
    }
    const sheet = await this.sheets.create({ name, templateId: campaign.templateRef.id });
    const added = await this.addNpc(campaignId, sheet.id);
    return added.ok ? ok(sheet) : added;
  }

  /** Tira o NPC da campanha. A ficha continua em Fichas. */
  async removeNpc(campaignId: string, sheetId: string): Promise<void> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign?.npcs) return;
    await this.campaigns.save({
      ...campaign,
      npcs: campaign.npcs.filter((id) => id !== sheetId),
      updatedAt: this.clock.now(),
    });
  }

  /** Onde o Mestre guarda esta ficha: entre os NPCs ou os personagens de uma campanha dele. */
  async gmPlaceOf(
    sheetId: string,
    userId: string,
  ): Promise<{ campaignId: string; npc: boolean } | undefined> {
    for (const campaign of await this.campaigns.list()) {
      if (roleOf(campaign, userId) !== 'mestre') continue;
      const npc = campaign.npcs?.includes(sheetId) ?? false;
      if (npc || campaign.offers?.some((offer) => offer.sheetId === sheetId)) {
        return { campaignId: campaign.id, npc };
      }
    }
    return undefined;
  }

  /** O jogador guarda a ficha que pegou do Mestre, como dele, e já a vincula à campanha. */
  async adoptSheet(
    campaignId: string,
    offered: CharacterSheet,
    copyId: string = this.ids.newId(),
  ): Promise<Result<Campaign, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (offered.templateRef.id !== campaign.templateRef.id) {
      return failure('sistema-diferente', `Esta campanha usa "${campaign.templateName}".`);
    }
    const now = this.clock.now();
    const { notes: _notes, ...sheet } = offered;
    const mine: CharacterSheet = {
      ...sheet,
      id: copyId,
      ownerId: await this.device.getDeviceId(),
      createdAt: now,
      updatedAt: now,
    };
    await this.sheetRepository.save(mine);
    return this.linkSheet(campaignId, mine.id);
  }

  /** Fichas deste dispositivo que podem ser vinculadas (mesmo sistema da campanha). */
  async compatibleSheets(campaign: Campaign): Promise<CharacterSheet[]> {
    return this.sheetRepository.listByTemplate(campaign.templateRef.id);
  }

  /**
   * A ficha é a de um jogador numa campanha deste dispositivo. Nesse caso os campos
   * secretos (do Mestre) não aparecem para ele.
   */
  async isPlayerSheet(sheetId: string, userId: string): Promise<boolean> {
    return (await this.playerCampaignOf(sheetId, userId)) !== undefined;
  }

  /** A campanha em que esta ficha é a do jogador (se houver). */
  async playerCampaignOf(sheetId: string, userId: string): Promise<Campaign | undefined> {
    const campaigns = await this.campaigns.list();
    return campaigns.find(
      (campaign) =>
        roleOf(campaign, userId) === 'jogador' && linkedSheetId(campaign, userId) === sheetId,
    );
  }

  /**
   * O Mestre escolhe a capa da campanha: reduzida no aparelho (lado maior até 1200 px, WebP)
   * e guardada na campanha. Com a sessão aberta, chega aos jogadores na hora.
   */
  async setCover(campaignId: string, file: Blob): Promise<Result<void, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (roleOf(campaign, await this.device.getDeviceId()) !== 'mestre') {
      return failure('nao-e-mestre', 'Só o Mestre escolhe a capa.');
    }
    let embedded;
    try {
      embedded = await embedImage(this.processImage, file, {
        maxSide: COVER_MAX_SIDE,
        maxChars: COVER_MAX_CHARS,
      });
    } catch (error) {
      return failure(
        'capa-invalida',
        error instanceof Error ? error.message : 'Não foi possível usar a imagem.',
      );
    }
    const cover = CoverSchema.safeParse(embedded);
    if (!cover.success) {
      return failure('capa-invalida', 'Não foi possível usar esta imagem. Tente outra.');
    }
    await this.campaigns.save(withCover(campaign, cover.data, this.clock.now()));
    return ok(undefined);
  }

  async removeCover(campaignId: string): Promise<void> {
    const campaign = await this.campaigns.get(campaignId);
    if (campaign) await this.campaigns.save(withCover(campaign, null, this.clock.now()));
  }

  /**
   * Cria ou altera uma criatura do bestiário da campanha (só o Mestre). A criatura passa pelo
   * mesmo formato e pelas mesmas rolagens que o bestiário de um sistema. `portrait` é o retrato
   * novo; sem ele, fica o que a criatura diz ter.
   */
  async saveCreature(
    campaignId: string,
    input: Creature,
    portrait?: Blob,
  ): Promise<Result<Creature, Issue>> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign) return failure('campanha-ausente', 'Campanha não encontrada.');
    if (roleOf(campaign, await this.device.getDeviceId()) !== 'mestre') {
      return failure('nao-e-mestre', 'Só o Mestre mexe no bestiário.');
    }
    const parsed = CreatureSchema.safeParse(input);
    if (!parsed.success) {
      return failure('criatura-invalida', parsed.error.issues[0]?.message ?? 'Criatura inválida.');
    }
    const template = await this.catalog.get(campaign.templateRef.id);
    const [problem] = creatureProblems(parsed.data, template?.checkDice, template?.dice);
    if (problem) return err(problem);
    const bestiary = campaign.bestiary ?? [];
    const exists = bestiary.some((creature) => creature.id === parsed.data.id);
    if (!exists && bestiary.length >= BESTIARY_LIMIT) {
      return failure('bestiario-cheio', `O bestiário tem o limite de ${BESTIARY_LIMIT} criaturas.`);
    }
    let saved = parsed.data;
    if (portrait) {
      const hash = await this.savePortrait(campaignId, saved.name, portrait);
      if (!hash.ok) return hash;
      saved = { ...saved, portrait: hash.value };
    }
    await this.saveBestiary(
      campaign,
      exists
        ? bestiary.map((creature) => (creature.id === saved.id ? saved : creature))
        : [...bestiary, saved],
    );
    return ok(saved);
  }

  async removeCreature(campaignId: string, creatureId: string): Promise<void> {
    const campaign = await this.campaigns.get(campaignId);
    if (!campaign?.bestiary) return;
    await this.saveBestiary(
      campaign,
      campaign.bestiary.filter((creature) => creature.id !== creatureId),
    );
  }

  /** Reduz o retrato e o guarda com as imagens da campanha. */
  private async savePortrait(
    campaignId: string,
    title: string,
    file: Blob,
  ): Promise<Result<string, Issue>> {
    let processed;
    try {
      processed = await this.processImage(file, PORTRAIT_LIMITS);
    } catch (error) {
      return failure(
        'imagem-invalida',
        error instanceof Error ? error.message : 'Não foi possível usar a imagem.',
      );
    }
    const { data, mime, width, height } = processed;
    const hash = hashImage(data);
    await this.images.save(campaignId, {
      meta: {
        id: portraitId(hash),
        origin: 'criatura',
        hash,
        mime,
        size: data.byteLength,
        width,
        height,
        title,
        caption: '',
        createdAt: this.clock.now(),
      },
      data,
    });
    return ok(hash);
  }

  /** Grava o bestiário e apaga os retratos que nenhuma criatura usa mais. */
  private async saveBestiary(campaign: Campaign, bestiary: Creature[]): Promise<void> {
    await this.campaigns.save({ ...campaign, bestiary, updatedAt: this.clock.now() });
    const used = new Set(bestiary.map((creature) => creature.portrait));
    for (const { portrait } of campaign.bestiary ?? []) {
      if (portrait && !used.has(portrait)) {
        await this.images.delete(campaign.id, portraitId(portrait));
      }
    }
  }

  /** Apaga a campanha deste dispositivo (o Mestre encerra; o jogador sai). Fichas ficam. */
  async delete(campaignId: string): Promise<void> {
    await this.sessionStates.deleteCampaign(campaignId);
    await this.secrets.deleteCampaign(campaignId);
    await this.rollLog.deleteCampaign(campaignId);
    await this.gmKeys.deleteCampaign(campaignId);
    await this.journal.deleteCampaign(campaignId);
    await this.images.deleteCampaign(campaignId);
    await this.chat.deleteCampaign(campaignId);
    await this.tracks.deleteCampaign(campaignId);
    await this.story.deleteCampaign(campaignId);
    await this.documents.deleteCampaign(campaignId);
    await this.murals.deleteCampaign(campaignId);
    await this.ships.deleteCampaign(campaignId);
    await this.schedules.deleteCampaign(campaignId);
    await this.discord.deleteCampaign(campaignId);
    await this.worlds.deleteCampaign(campaignId);
    await this.campaigns.delete(campaignId);
  }

  /** Este dispositivo como membro da campanha. */
  private async me(campaign: Campaign) {
    const userId = await this.device.getDeviceId();
    const member = campaign.members.find((m) => m.userId === userId);
    const displayName =
      member?.displayName ??
      (userId === campaign.gmId ? campaign.gmName : await this.device.getDisplayName()) ??
      'Jogador';
    return { userId, displayName };
  }
}
