import type {
  Campaign,
  CharacterSheet,
  ChatMessage,
  DiscordNotices,
  Friend,
  GmKeyRecord,
  StoredDocument,
  StoredImage,
  StoredTrack,
  JournalEntry,
  Mural,
  Ship,
  WorldCalendar,
  RollEntry,
  Schedule,
  SecretValuesRecord,
  SessionStateRecord,
  StoryChapter,
  StoryColumn,
  StoryNote,
  SystemTemplate,
  TemplateDraft,
} from '@tabula/domain';
import { Dexie, type EntityTable, type Table } from 'dexie';

/** Par chave/valor de configuração local. */
export interface Setting {
  key: string;
  value: unknown;
}

export const DEFAULT_DATABASE_NAME = 'tabula';

/** Uma imagem (galeria do Mestre ou recebida na cutscene), com o conteúdo. */
export interface ImageRecord {
  campaignId: string;
  id: string;
  hash: string;
  origin: StoredImage['origin'];
  meta: StoredImage;
  data: Uint8Array;
}

/** Uma trilha da música (biblioteca do Mestre ou recebida pelo jogador), com o conteúdo. */
export interface TrackRecord {
  campaignId: string;
  id: string;
  hash: string;
  origin: StoredTrack['origin'];
  meta: StoredTrack;
  data: Uint8Array;
}

/** Uma entrada do diário, guardada por campanha. */
export interface JournalRecord {
  campaignId: string;
  id: string;
  entry: JournalEntry;
}

/** Um documento da campanha (do Mestre no Acervo ou recebido pelo jogador). */
export interface DocumentRecord {
  campaignId: string;
  id: string;
  document: StoredDocument;
}

/** Uma nota da história do Mestre, guardada por campanha. */
export interface StoryNoteRecord {
  campaignId: string;
  id: string;
  note: StoryNote;
}

/** As colunas do quadro e os capítulos da história de uma campanha. */
export interface StoryBoardRecord {
  campaignId: string;
  columns: StoryColumn[];
  chapters?: StoryChapter[];
}

/** A cópia do mural de investigação neste aparelho. */
export interface MuralRecord extends Mural {
  campaignId: string;
}

/** O calendário do mundo de uma campanha. */
export interface WorldCalendarRecord extends WorldCalendar {
  campaignId: string;
}

/** A cópia do navio do bando neste aparelho. */
export interface ShipRecord extends Ship {
  campaignId: string;
}

/** Uma mensagem do chat de uma campanha. */
export interface ChatRecord {
  campaignId: string;
  id: string;
  at: number;
  message: ChatMessage;
}

/** Uma rolagem no registro de uma campanha. */
export interface RollLogRecord {
  campaignId: string;
  id: string;
  at: number;
  entry: RollEntry;
}

/**
 * Banco local (IndexedDB). É a fonte da verdade do app (ADR 0003).
 *
 * Mudanças de schema exigem uma nova chamada a `this.version(n)` com a migração
 * correspondente; versões anteriores nunca são editadas.
 */
export class TabulaDatabase extends Dexie {
  templates!: EntityTable<SystemTemplate, 'id'>;
  sheets!: EntityTable<CharacterSheet, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  campaigns!: EntityTable<Campaign, 'id'>;
  sessionStates!: Table<SessionStateRecord, [string, string]>;
  drafts!: EntityTable<TemplateDraft, 'id'>;
  secretValues!: Table<SecretValuesRecord, [string, string]>;
  rollLog!: Table<RollLogRecord, [string, string]>;
  gmKeys!: EntityTable<GmKeyRecord, 'campaignId'>;
  journal!: Table<JournalRecord, [string, string]>;
  images!: Table<ImageRecord, [string, string]>;
  chat!: Table<ChatRecord, [string, string]>;
  tracks!: Table<TrackRecord, [string, string]>;
  friends!: EntityTable<Friend, 'code'>;
  storyNotes!: Table<StoryNoteRecord, [string, string]>;
  storyBoards!: EntityTable<StoryBoardRecord, 'campaignId'>;
  documents!: Table<DocumentRecord, [string, string]>;
  murals!: EntityTable<MuralRecord, 'campaignId'>;
  ships!: EntityTable<ShipRecord, 'campaignId'>;
  schedules!: EntityTable<Schedule, 'campaignId'>;
  discord!: EntityTable<DiscordNotices, 'campaignId'>;
  worldCalendars!: EntityTable<WorldCalendarRecord, 'campaignId'>;

  constructor(name: string = DEFAULT_DATABASE_NAME) {
    super(name);
    this.version(1).stores({
      templates: 'id, name',
      sheets: 'id, updatedAt, templateRef.id',
      settings: 'key',
    });
    // v2 (Fase 3): campanhas. Só acrescenta uma tabela; os dados existentes não mudam.
    this.version(2).stores({
      campaigns: 'id, updatedAt',
    });
    // v3 (Fase 3d): estado da sessão ao vivo, para continuar de onde parou.
    this.version(3).stores({
      sessionStates: '[campaignId+key], campaignId',
    });
    // v4 (Fase 6): rascunhos do criador de sistemas.
    this.version(4).stores({
      drafts: 'id, updatedAt',
    });
    // v5 (Fase 7): valores dos campos secretos, só no aparelho do Mestre.
    this.version(5).stores({
      secretValues: '[campaignId+sheetId], campaignId',
    });
    // v6 (Fase 7b): registro de rolagens da sessão.
    this.version(6).stores({
      rollLog: '[campaignId+id], campaignId, [campaignId+at]',
    });
    // v7: chave privada do Mestre de cada campanha (identidade verificável), só neste aparelho.
    this.version(7).stores({
      gmKeys: 'campaignId',
    });
    // v8: diário da campanha (notas do Mestre e entradas compartilhadas com a mesa).
    this.version(8).stores({
      journal: '[campaignId+id], campaignId',
    });
    // v9: imagens da cutscene (galeria do Mestre e as recebidas pelo jogador).
    this.version(9).stores({
      images: '[campaignId+id], campaignId, [campaignId+hash], [campaignId+origin]',
    });
    // v10: chat da sessão.
    this.version(10).stores({
      chat: '[campaignId+id], campaignId, [campaignId+at]',
    });
    // v11: trilhas da música do Mestre (a biblioteca dele e as recebidas pelos jogadores).
    this.version(11).stores({
      tracks: '[campaignId+id], campaignId, [campaignId+hash], [campaignId+origin]',
    });
    // v12: amigos, pedidos de amizade e bloqueados (as chaves ficam em `settings`).
    this.version(12).stores({
      friends: 'code',
    });
    // v13: história do Mestre (notas e colunas do quadro). Só acrescenta tabelas.
    this.version(13).stores({
      storyNotes: '[campaignId+id], campaignId',
      storyBoards: 'campaignId',
    });
    // v14: documentos da campanha (Acervo do Mestre e recebidos pelos jogadores).
    this.version(14).stores({
      documents: '[campaignId+id], campaignId',
    });
    // v15: mural de investigação (uma cópia em cada aparelho da mesa).
    this.version(15).stores({
      murals: 'campaignId',
    });
    // v16: navio do bando (uma cópia em cada aparelho da mesa).
    this.version(16).stores({
      ships: 'campaignId',
    });
    // v17: sessões marcadas e quem vai (uma cópia em cada aparelho da mesa).
    this.version(17).stores({
      schedules: 'campaignId',
    });
    // v18: avisos no Discord. O endereço é um segredo e fica fora da cópia de segurança.
    this.version(18).stores({
      discord: 'campaignId',
    });
    // v19: calendário do mundo.
    this.version(19).stores({
      worldCalendars: 'campaignId',
    });
  }
}
