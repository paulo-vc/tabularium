import {
  CampaignSchema,
  CharacterSheetSchema,
  DEFAULT_SOUND_SETTINGS,
  SoundSettingsSchema,
  type SoundSettings,
  PortraitSchema,
  compileTemplate,
  SystemTemplateSchema,
  type Campaign,
  type CampaignRepository,
  type CharacterSheet,
  CHAT_LIMIT,
  ChatMessageSchema,
  type ChatMessage,
  type ChatRepository,
  type DeviceRepository,
  DiscordNoticesSchema,
  type DiscordNotices,
  type DiscordRepository,
  type DraftRepository,
  FieldValueSchema,
  FriendSchema,
  FriendSelfSchema,
  type Friend,
  type FriendRepository,
  type FriendSelf,
  GmSecretKeySchema,
  type FieldValue,
  type Issue,
  LOG_LIMIT,
  RollEntrySchema,
  type RollEntry,
  type RollLogRepository,
  type GmKeyRecord,
  type GmKeyRepository,
  type ImageRepository,
  type ImageWithData,
  sniffImageMime,
  sniffAudioMime,
  StoredTrackSchema,
  type StoredTrack,
  type TrackRepository,
  type TrackWithData,
  type StoredImage,
  StoredImageSchema,
  JournalEntrySchema,
  type JournalEntry,
  type JournalRepository,
  EMPTY_MURAL,
  EMPTY_SHIP,
  emptySchedule,
  ScheduleSchema,
  type Schedule,
  type ScheduleRepository,
  ShipSchema,
  type Ship,
  type ShipRepository,
  type WorldCalendar,
  type WorldCalendarRepository,
  WorldCalendarSchema,
  MuralSchema,
  type Mural,
  type MuralRepository,
  StoredDocumentSchema,
  type StoredDocument,
  type DocumentRepository,
  type SecretValuesRecord,
  type SecretValuesRepository,
  type SessionStateRecord,
  type SessionStateRepository,
  type SheetChanges,
  type SheetRepository,
  type StoryOutline,
  StoryOutlineSchema,
  type StoryNote,
  StoryNoteSchema,
  type StoryRepository,
  type SystemTemplate,
  type TemplateDraft,
  type TemplateRepository,
} from '@tabula/domain';
import { Dexie, type UpdateSpec } from 'dexie';
import type { TabulaDatabase } from './database';

/** Tentativa de gravar dados inválidos. Indica um bug: os casos de uso validam antes. */
export class InvalidDataError extends Error {
  constructor(
    message: string,
    readonly issues: Issue[],
  ) {
    super(`${message}: ${issues.map((issue) => issue.message).join('; ')}`);
    this.name = 'InvalidDataError';
  }
}

const zodIssues = (issues: { message: string; path: PropertyKey[] }[]): Issue[] =>
  issues.map((issue) => ({
    code: 'schema-invalido',
    message: issue.message,
    path: issue.path.filter((p): p is string | number => typeof p !== 'symbol'),
  }));

export class DexieTemplateRepository implements TemplateRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async save(template: SystemTemplate): Promise<void> {
    const parsed = SystemTemplateSchema.safeParse(template);
    if (!parsed.success) {
      throw new InvalidDataError('Template inválido', zodIssues(parsed.error.issues));
    }
    if (parsed.data.source === 'builtin') {
      // Templates nativos vêm do próprio app (@tabula/templates) e não são gravados.
      throw new InvalidDataError('Template inválido', [
        {
          code: 'template-nativo',
          path: ['source'],
          message: 'Templates nativos não são gravados',
        },
      ]);
    }
    const compiled = compileTemplate(parsed.data);
    if (!compiled.ok) throw new InvalidDataError('Template inválido', compiled.error);
    await this.db.templates.put(parsed.data);
  }

  get(id: string): Promise<SystemTemplate | undefined> {
    return this.db.templates.get(id);
  }

  list(): Promise<SystemTemplate[]> {
    return this.db.templates.orderBy('name').toArray();
  }

  async delete(id: string): Promise<void> {
    await this.db.templates.delete(id);
  }
}

export class DexieSheetRepository implements SheetRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async save(sheet: CharacterSheet): Promise<void> {
    const parsed = CharacterSheetSchema.safeParse(sheet);
    if (!parsed.success) {
      throw new InvalidDataError('Ficha inválida', zodIssues(parsed.error.issues));
    }
    await this.db.sheets.put(parsed.data);
  }

  get(id: string): Promise<CharacterSheet | undefined> {
    return this.db.sheets.get(id);
  }

  list(): Promise<CharacterSheet[]> {
    return this.db.sheets.orderBy('updatedAt').reverse().toArray();
  }

  listByTemplate(templateId: string): Promise<CharacterSheet[]> {
    return this.db.sheets.where('templateRef.id').equals(templateId).toArray();
  }

  async update(id: string, changes: SheetChanges): Promise<boolean> {
    const parsed = SheetChangesSchema.safeParse(changes);
    if (!parsed.success) {
      throw new InvalidDataError('Alteração inválida', zodIssues(parsed.error.issues));
    }
    const { name, values, portrait, bonuses, notes, updatedAt } = parsed.data;
    // Caminhos `values.<id>` alteram só aqueles campos. IDs não contêm ".", então são seguros.
    const spec: Record<string, unknown> = { updatedAt };
    if (name !== undefined) spec.name = name;
    // `undefined` numa atualização do Dexie remove a propriedade.
    if (portrait !== undefined) spec.portrait = portrait ?? undefined;
    if (bonuses !== undefined) spec.bonuses = bonuses;
    if (notes !== undefined) spec.notes = notes;
    for (const [fieldId, value] of Object.entries(values ?? {})) spec[`values.${fieldId}`] = value;
    const updated = await this.db.sheets.update(id, spec as UpdateSpec<CharacterSheet>);
    return updated > 0;
  }

  async change(
    id: string,
    change: (sheet: CharacterSheet) => SheetChanges | null,
  ): Promise<boolean> {
    return this.db.transaction('rw', this.db.sheets, async () => {
      const sheet = await this.db.sheets.get(id);
      const changes = sheet && change(sheet);
      return changes ? this.update(id, changes) : false;
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.sheets.delete(id);
  }
}

const SheetChangesSchema = CharacterSheetSchema.pick({
  name: true,
  values: true,
  updatedAt: true,
  bonuses: true,
  notes: true,
})
  .partial({ name: true, values: true, bonuses: true, notes: true })
  .extend({ portrait: PortraitSchema.nullable().optional() });

export class DexieCampaignRepository implements CampaignRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async save(campaign: Campaign): Promise<void> {
    const parsed = CampaignSchema.safeParse(campaign);
    if (!parsed.success) {
      throw new InvalidDataError('Campanha inválida', zodIssues(parsed.error.issues));
    }
    await this.db.campaigns.put(parsed.data);
  }

  get(id: string): Promise<Campaign | undefined> {
    return this.db.campaigns.get(id);
  }

  list(): Promise<Campaign[]> {
    return this.db.campaigns.orderBy('updatedAt').reverse().toArray();
  }

  async delete(id: string): Promise<void> {
    await this.db.campaigns.delete(id);
  }
}

export class DexieSessionStateRepository implements SessionStateRepository {
  constructor(private readonly db: TabulaDatabase) {}

  list(campaignId: string): Promise<SessionStateRecord[]> {
    return this.db.sessionStates.where('campaignId').equals(campaignId).toArray();
  }

  async save(records: SessionStateRecord[]): Promise<void> {
    await this.db.sessionStates.bulkPut(records);
  }

  async delete(campaignId: string, keys: readonly string[]): Promise<void> {
    await this.db.sessionStates.bulkDelete(keys.map((key) => [campaignId, key]));
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.sessionStates.where('campaignId').equals(campaignId).delete();
  }
}

const DEVICE_ID_KEY = 'deviceId';
const DISPLAY_NAME_KEY = 'displayName';
/** O que as fichas próprias guardam no aparelho. */
const KEPT_PREFIX = 'guardado:';
const SOUND_SETTINGS_KEY = 'sons';

export class DexieDeviceRepository implements DeviceRepository {
  constructor(
    private readonly db: TabulaDatabase,
    private readonly generateId: () => string = () => crypto.randomUUID(),
  ) {}

  getDeviceId(): Promise<string> {
    // Transação: duas abas abrindo o app ao mesmo tempo não geram IDs diferentes.
    return this.db.transaction('rw', this.db.settings, async () => {
      const existing = await this.db.settings.get(DEVICE_ID_KEY);
      if (typeof existing?.value === 'string') return existing.value;
      const id = this.generateId();
      await this.db.settings.put({ key: DEVICE_ID_KEY, value: id });
      return id;
    });
  }

  async getDisplayName(): Promise<string | undefined> {
    const setting = await this.db.settings.get(DISPLAY_NAME_KEY);
    return typeof setting?.value === 'string' ? setting.value : undefined;
  }

  async setDisplayName(name: string): Promise<void> {
    await this.db.settings.put({ key: DISPLAY_NAME_KEY, value: name.trim().slice(0, 100) });
  }

  async getSoundSettings(): Promise<SoundSettings> {
    const setting = await this.db.settings.get(SOUND_SETTINGS_KEY);
    const parsed = SoundSettingsSchema.safeParse(setting?.value);
    return parsed.success ? parsed.data : DEFAULT_SOUND_SETTINGS;
  }

  async setSoundSettings(settings: SoundSettings): Promise<void> {
    const parsed = SoundSettingsSchema.safeParse(settings);
    if (!parsed.success) {
      throw new InvalidDataError('Preferências de som inválidas', zodIssues(parsed.error.issues));
    }
    await this.db.settings.put({ key: SOUND_SETTINGS_KEY, value: parsed.data });
  }

  async listKept(prefix: string): Promise<[key: string, value: string][]> {
    const found = await this.db.settings
      .where('key')
      .startsWith(KEPT_PREFIX + prefix)
      .toArray();
    return found.flatMap(({ key, value }) =>
      typeof value === 'string' ? [[key.slice(KEPT_PREFIX.length), value] as [string, string]] : [],
    );
  }

  async setKept(key: string, value: string | null): Promise<void> {
    if (value === null) await this.db.settings.delete(KEPT_PREFIX + key);
    else await this.db.settings.put({ key: KEPT_PREFIX + key, value });
  }
}

/**
 * Rascunhos do criador de sistemas. Não são validados: podem estar incompletos enquanto
 * o usuário edita. A validação acontece ao salvar o sistema.
 */
export class DexieDraftRepository implements DraftRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async save(draft: TemplateDraft): Promise<void> {
    await this.db.drafts.put(draft);
  }

  get(id: string): Promise<TemplateDraft | undefined> {
    return this.db.drafts.get(id);
  }

  list(): Promise<TemplateDraft[]> {
    return this.db.drafts.orderBy('updatedAt').reverse().toArray();
  }

  async delete(id: string): Promise<void> {
    await this.db.drafts.delete(id);
  }
}

export class DexieSecretValuesRepository implements SecretValuesRepository {
  constructor(private readonly db: TabulaDatabase) {}

  get(campaignId: string, sheetId: string): Promise<SecretValuesRecord | undefined> {
    return this.db.secretValues.get([campaignId, sheetId]);
  }

  async update(
    campaignId: string,
    sheetId: string,
    values: Record<string, FieldValue>,
    updatedAt: number,
  ): Promise<void> {
    for (const [fieldId, value] of Object.entries(values)) {
      const parsed = FieldValueSchema.safeParse(value);
      if (!parsed.success) {
        throw new InvalidDataError(
          `Valor secreto inválido em ${fieldId}`,
          zodIssues(parsed.error.issues),
        );
      }
    }
    await this.db.transaction('rw', this.db.secretValues, async () => {
      const current = await this.db.secretValues.get([campaignId, sheetId]);
      await this.db.secretValues.put({
        campaignId,
        sheetId,
        values: { ...current?.values, ...values },
        updatedAt,
      });
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.secretValues.where('campaignId').equals(campaignId).delete();
  }
}

export class DexieGmKeyRepository implements GmKeyRepository {
  constructor(private readonly db: TabulaDatabase) {}

  get(campaignId: string): Promise<GmKeyRecord | undefined> {
    return this.db.gmKeys.get(campaignId);
  }

  async save(record: GmKeyRecord): Promise<void> {
    const parsed = GmSecretKeySchema.safeParse(record.secretKey);
    if (!parsed.success) {
      throw new InvalidDataError('Chave do Mestre inválida', zodIssues(parsed.error.issues));
    }
    await this.db.gmKeys.put({ campaignId: record.campaignId, secretKey: parsed.data });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.gmKeys.delete(campaignId);
  }
}

export class DexieDiscordRepository implements DiscordRepository {
  constructor(private readonly db: TabulaDatabase) {}

  get(campaignId: string): Promise<DiscordNotices | undefined> {
    return this.db.discord.get(campaignId);
  }

  async save(notices: DiscordNotices): Promise<void> {
    const parsed = DiscordNoticesSchema.safeParse(notices);
    if (!parsed.success) {
      throw new InvalidDataError('Avisos do Discord inválidos', zodIssues(parsed.error.issues));
    }
    await this.db.discord.put(parsed.data);
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.discord.delete(campaignId);
  }
}

const FRIEND_SELF_KEY = 'amigos';

export class DexieFriendRepository implements FriendRepository {
  constructor(private readonly db: TabulaDatabase) {}

  get(code: string): Promise<Friend | undefined> {
    return this.db.friends.get(code);
  }

  list(): Promise<Friend[]> {
    return this.db.friends.toArray();
  }

  async save(friend: Friend): Promise<void> {
    const parsed = FriendSchema.safeParse(friend);
    if (!parsed.success) {
      throw new InvalidDataError('Amigo inválido', zodIssues(parsed.error.issues));
    }
    await this.db.friends.put(parsed.data);
  }

  update(code: string, changes: Partial<Friend>): Promise<Friend | undefined> {
    return this.db.transaction('rw', this.db.friends, async () => {
      const current = await this.db.friends.get(code);
      if (!current) return undefined;
      await this.save({ ...current, ...changes });
      return this.db.friends.get(code);
    });
  }

  async delete(code: string): Promise<void> {
    await this.db.friends.delete(code);
  }

  async getSelf(): Promise<FriendSelf | undefined> {
    const parsed = FriendSelfSchema.safeParse((await this.db.settings.get(FRIEND_SELF_KEY))?.value);
    return parsed.success ? parsed.data : undefined;
  }

  async saveSelf(self: FriendSelf): Promise<void> {
    await this.db.settings.put({ key: FRIEND_SELF_KEY, value: FriendSelfSchema.parse(self) });
  }

  updateSelf(change: (self: FriendSelf) => FriendSelf): Promise<void> {
    return this.db.transaction('rw', this.db.settings, async () => {
      const current = await this.getSelf();
      if (current) await this.saveSelf(change(current));
    });
  }
}

export class DexieJournalRepository implements JournalRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string): Promise<JournalEntry[]> {
    const records = await this.db.journal.where('campaignId').equals(campaignId).toArray();
    return records.map((record) => record.entry);
  }

  async save(campaignId: string, entry: JournalEntry): Promise<void> {
    const parsed = JournalEntrySchema.safeParse(entry);
    if (!parsed.success) {
      throw new InvalidDataError('Entrada do diário inválida', zodIssues(parsed.error.issues));
    }
    await this.db.journal.put({ campaignId, id: parsed.data.id, entry: parsed.data });
  }

  async delete(campaignId: string, entryId: string): Promise<void> {
    await this.db.journal.delete([campaignId, entryId]);
  }

  async keepOnly(campaignId: string, keep: readonly string[]): Promise<void> {
    const kept = new Set(keep);
    await this.db.journal
      .where('campaignId')
      .equals(campaignId)
      .filter((record) => !kept.has(record.id))
      .delete();
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.journal.where('campaignId').equals(campaignId).delete();
  }
}

export class DexieDocumentRepository implements DocumentRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string): Promise<StoredDocument[]> {
    const records = await this.db.documents.where('campaignId').equals(campaignId).toArray();
    return records.map((record) => record.document);
  }

  async save(campaignId: string, document: StoredDocument): Promise<void> {
    const parsed = StoredDocumentSchema.safeParse(document);
    if (!parsed.success) {
      throw new InvalidDataError('Documento inválido', zodIssues(parsed.error.issues));
    }
    await this.db.documents.put({ campaignId, id: parsed.data.id, document: parsed.data });
  }

  async change(
    campaignId: string,
    documentId: string,
    change: (document: StoredDocument) => StoredDocument | null,
  ): Promise<StoredDocument | undefined> {
    return this.db.transaction('rw', this.db.documents, async () => {
      const current = (await this.db.documents.get([campaignId, documentId]))?.document;
      const next = current && change(current);
      if (next) await this.save(campaignId, next);
      return next ?? current;
    });
  }

  async delete(campaignId: string, documentId: string): Promise<void> {
    await this.db.documents.delete([campaignId, documentId]);
  }

  async keepOnly(campaignId: string, keep: readonly string[]): Promise<void> {
    const kept = new Set(keep);
    await this.db.documents
      .where('campaignId')
      .equals(campaignId)
      .filter((record) => record.document.origin === 'recebido' && !kept.has(record.id))
      .delete();
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.documents.where('campaignId').equals(campaignId).delete();
  }
}

export class DexieMuralRepository implements MuralRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async get(campaignId: string): Promise<Mural> {
    const record = await this.db.murals.get(campaignId);
    if (!record) return EMPTY_MURAL;
    const { campaignId: _campaignId, ...mural } = record;
    return mural;
  }

  async change(campaignId: string, change: (mural: Mural) => Mural): Promise<Mural> {
    return this.db.transaction('rw', this.db.murals, async () => {
      const current = await this.get(campaignId);
      const next = change(current);
      if (next === current) return current;
      const parsed = MuralSchema.safeParse(next);
      if (!parsed.success) {
        throw new InvalidDataError('Mural inválido', zodIssues(parsed.error.issues));
      }
      await this.db.murals.put({ campaignId, ...parsed.data });
      return parsed.data;
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.murals.delete(campaignId);
  }
}

export class DexieShipRepository implements ShipRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async get(campaignId: string): Promise<Ship> {
    const record = await this.db.ships.get(campaignId);
    if (!record) return EMPTY_SHIP;
    const { campaignId: _campaignId, ...ship } = record;
    return ship;
  }

  async change(campaignId: string, change: (ship: Ship) => Ship): Promise<Ship> {
    return this.db.transaction('rw', this.db.ships, async () => {
      const current = await this.get(campaignId);
      const next = change(current);
      if (next === current) return current;
      const parsed = ShipSchema.safeParse(next);
      if (!parsed.success) {
        throw new InvalidDataError('Navio inválido', zodIssues(parsed.error.issues));
      }
      await this.db.ships.put({ campaignId, ...parsed.data });
      return parsed.data;
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.ships.delete(campaignId);
  }
}

export class DexieWorldCalendarRepository implements WorldCalendarRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async get(campaignId: string): Promise<WorldCalendar | undefined> {
    const record = await this.db.worldCalendars.get(campaignId);
    if (!record) return undefined;
    const { campaignId: _campaignId, ...calendar } = record;
    return calendar;
  }

  async change(
    campaignId: string,
    change: (calendar: WorldCalendar | undefined) => WorldCalendar | undefined,
  ): Promise<WorldCalendar | undefined> {
    return this.db.transaction('rw', this.db.worldCalendars, async () => {
      const current = await this.get(campaignId);
      const next = change(current);
      if (next === current) return current;
      if (!next) {
        await this.db.worldCalendars.delete(campaignId);
        return undefined;
      }
      const parsed = WorldCalendarSchema.safeParse(next);
      if (!parsed.success) {
        throw new InvalidDataError('Calendário inválido', zodIssues(parsed.error.issues));
      }
      await this.db.worldCalendars.put({ campaignId, ...parsed.data });
      return parsed.data;
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.worldCalendars.delete(campaignId);
  }
}

export class DexieScheduleRepository implements ScheduleRepository {
  constructor(private readonly db: TabulaDatabase) {}

  get(campaignId: string): Promise<Schedule | undefined> {
    return this.db.schedules.get(campaignId);
  }

  list(): Promise<Schedule[]> {
    return this.db.schedules.toArray();
  }

  async change(campaignId: string, change: (schedule: Schedule) => Schedule): Promise<Schedule> {
    return this.db.transaction('rw', this.db.schedules, async () => {
      const current = (await this.get(campaignId)) ?? emptySchedule(campaignId);
      const next = change(current);
      if (next === current) return current;
      const parsed = ScheduleSchema.safeParse(next);
      if (!parsed.success) {
        throw new InvalidDataError('Agenda inválida', zodIssues(parsed.error.issues));
      }
      await this.db.schedules.put(parsed.data);
      return parsed.data;
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.schedules.delete(campaignId);
  }
}

export class DexieStoryRepository implements StoryRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string): Promise<StoryNote[]> {
    const records = await this.db.storyNotes.where('campaignId').equals(campaignId).toArray();
    return records.map((record) => record.note);
  }

  async change(
    campaignId: string,
    change: (notes: readonly StoryNote[]) => readonly StoryNote[],
  ): Promise<readonly StoryNote[]> {
    return this.db.transaction('rw', this.db.storyNotes, async () => {
      const changed = change(await this.list(campaignId)).map((note) => {
        const parsed = StoryNoteSchema.safeParse(note);
        if (!parsed.success) {
          throw new InvalidDataError('Nota inválida', zodIssues(parsed.error.issues));
        }
        return parsed.data;
      });
      await this.db.storyNotes.bulkPut(changed.map((note) => ({ campaignId, id: note.id, note })));
      return changed;
    });
  }

  async delete(campaignId: string, noteId: string): Promise<void> {
    await this.db.storyNotes.delete([campaignId, noteId]);
  }

  async getOutline(campaignId: string): Promise<StoryOutline | undefined> {
    const record = await this.db.storyBoards.get(campaignId);
    return record && { columns: record.columns, chapters: record.chapters ?? [] };
  }

  async saveOutline(campaignId: string, outline: StoryOutline): Promise<void> {
    const parsed = StoryOutlineSchema.safeParse(outline);
    if (!parsed.success) {
      throw new InvalidDataError('Organização inválida', zodIssues(parsed.error.issues));
    }
    await this.db.storyBoards.put({ campaignId, ...parsed.data });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.storyNotes.where('campaignId').equals(campaignId).delete();
    await this.db.storyBoards.delete(campaignId);
  }
}

export class DexieImageRepository implements ImageRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string, origin: StoredImage['origin']): Promise<StoredImage[]> {
    const records = await this.db.images.where({ campaignId, origin }).toArray();
    return records.map((record) => record.meta).sort((a, b) => b.createdAt - a.createdAt);
  }

  async get(campaignId: string, imageId: string): Promise<ImageWithData | undefined> {
    const record = await this.db.images.get([campaignId, imageId]);
    return record && { meta: record.meta, data: record.data };
  }

  async findByHash(campaignId: string, hash: string): Promise<ImageWithData | undefined> {
    const record = await this.db.images.where({ campaignId, hash }).first();
    return record && { meta: record.meta, data: record.data };
  }

  async save(campaignId: string, { meta, data }: ImageWithData): Promise<void> {
    const parsed = StoredImageSchema.safeParse(meta);
    if (!parsed.success) {
      throw new InvalidDataError('Imagem inválida', zodIssues(parsed.error.issues));
    }
    // O conteúdo precisa ser o que os dados dizem: tamanho e tipo real (pelos primeiros bytes).
    if (data.byteLength !== parsed.data.size || sniffImageMime(data) !== parsed.data.mime) {
      throw new InvalidDataError('O conteúdo não confere com a imagem', []);
    }
    await this.db.images.put({
      campaignId,
      id: parsed.data.id,
      hash: parsed.data.hash,
      origin: parsed.data.origin,
      meta: parsed.data,
      data,
    });
  }

  async delete(campaignId: string, imageId: string): Promise<void> {
    await this.db.images.delete([campaignId, imageId]);
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.images.where('campaignId').equals(campaignId).delete();
  }
}

export class DexieRollLogRepository implements RollLogRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string): Promise<RollEntry[]> {
    const records = await this.db.rollLog
      .where('[campaignId+at]')
      .between([campaignId, Dexie.minKey], [campaignId, Dexie.maxKey])
      .toArray();
    return records.map((record) => record.entry);
  }

  async add(campaignId: string, entries: readonly RollEntry[]): Promise<void> {
    for (const entry of entries) {
      const parsed = RollEntrySchema.safeParse(entry);
      if (!parsed.success) {
        throw new InvalidDataError('Rolagem inválida', zodIssues(parsed.error.issues));
      }
    }
    await this.db.transaction('rw', this.db.rollLog, async () => {
      for (const entry of entries) {
        const exists = await this.db.rollLog.get([campaignId, entry.id]);
        if (!exists) await this.db.rollLog.put({ campaignId, id: entry.id, at: entry.at, entry });
      }
      // Mantém só as mais recentes.
      const keys = await this.db.rollLog
        .where('[campaignId+at]')
        .between([campaignId, Dexie.minKey], [campaignId, Dexie.maxKey])
        .primaryKeys();
      const excess = keys.length - LOG_LIMIT;
      if (excess > 0) await this.db.rollLog.bulkDelete(keys.slice(0, excess));
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.rollLog.where('campaignId').equals(campaignId).delete();
  }
}

export class DexieChatRepository implements ChatRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string): Promise<ChatMessage[]> {
    const records = await this.db.chat
      .where('[campaignId+at]')
      .between([campaignId, Dexie.minKey], [campaignId, Dexie.maxKey])
      .toArray();
    return records.map((record) => record.message);
  }

  async add(campaignId: string, messages: readonly ChatMessage[]): Promise<void> {
    for (const message of messages) {
      const parsed = ChatMessageSchema.safeParse(message);
      if (!parsed.success) {
        throw new InvalidDataError('Mensagem inválida', zodIssues(parsed.error.issues));
      }
    }
    await this.db.transaction('rw', this.db.chat, async () => {
      for (const message of messages) {
        const exists = await this.db.chat.get([campaignId, message.id]);
        if (!exists) {
          await this.db.chat.put({ campaignId, id: message.id, at: message.at, message });
        }
      }
      // Mantém só as mais recentes.
      const keys = await this.db.chat
        .where('[campaignId+at]')
        .between([campaignId, Dexie.minKey], [campaignId, Dexie.maxKey])
        .primaryKeys();
      const excess = keys.length - CHAT_LIMIT;
      if (excess > 0) await this.db.chat.bulkDelete(keys.slice(0, excess));
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.chat.where('campaignId').equals(campaignId).delete();
  }
}

export class DexieTrackRepository implements TrackRepository {
  constructor(private readonly db: TabulaDatabase) {}

  async list(campaignId: string, origin: StoredTrack['origin']): Promise<StoredTrack[]> {
    const records = await this.db.tracks.where({ campaignId, origin }).toArray();
    return records.map((record) => record.meta).sort((a, b) => b.createdAt - a.createdAt);
  }

  async get(campaignId: string, trackId: string): Promise<TrackWithData | undefined> {
    const record = await this.db.tracks.get([campaignId, trackId]);
    return record && { meta: record.meta, data: record.data };
  }

  async findByHash(campaignId: string, hash: string): Promise<TrackWithData | undefined> {
    const record = await this.db.tracks.where({ campaignId, hash }).first();
    return record && { meta: record.meta, data: record.data };
  }

  async save(campaignId: string, { meta, data }: TrackWithData): Promise<void> {
    const parsed = StoredTrackSchema.safeParse(meta);
    if (!parsed.success) {
      throw new InvalidDataError('Trilha inválida', zodIssues(parsed.error.issues));
    }
    // O conteúdo precisa ser o que os dados dizem: tamanho e tipo real (pelos primeiros bytes).
    if (data.byteLength !== parsed.data.size || sniffAudioMime(data) !== parsed.data.mime) {
      throw new InvalidDataError('O conteúdo não confere com a trilha', []);
    }
    await this.db.tracks.put({
      campaignId,
      id: parsed.data.id,
      hash: parsed.data.hash,
      origin: parsed.data.origin,
      meta: parsed.data,
      data,
    });
  }

  async delete(campaignId: string, trackId: string): Promise<void> {
    await this.db.tracks.delete([campaignId, trackId]);
  }

  async receivedBytes(): Promise<number> {
    const received = await this.db.tracks.filter((t) => t.origin === 'recebida').toArray();
    return received.reduce((sum, t) => sum + t.meta.size, 0);
  }

  async pruneReceived(maxBytes: number, keep: readonly string[]): Promise<void> {
    await this.db.transaction('rw', this.db.tracks, async () => {
      const received = (await this.db.tracks.filter((t) => t.origin === 'recebida').toArray())
        // As mais antigas primeiro: são as que saem.
        .sort((a, b) => a.meta.createdAt - b.meta.createdAt);
      let total = received.reduce((sum, t) => sum + t.meta.size, 0);
      for (const track of received) {
        if (total <= maxBytes) break;
        if (keep.includes(track.hash)) continue;
        await this.db.tracks.delete([track.campaignId, track.id]);
        total -= track.meta.size;
      }
    });
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.db.tracks.where('campaignId').equals(campaignId).delete();
  }
}
