import {
  checkCompatibility,
  createSheet,
  FORMAT_VERSION,
  MAX_IMPORT_BYTES,
  parseExport,
  PORTRAIT_LARGE_SIDE,
  PORTRAIT_MAX_CHARS,
  serializeExport,
  type CharacterSheet,
  type DeviceRepository,
  type Issue,
  type SheetRepository,
  type SystemTemplate,
  type TemplateRepository,
} from '@tabula/domain';
import { CTHULHU_TEMPLATE_ID } from '@/components/sheet/chamado-de-cthulhu/template-id';
import { OBLIVIO_TEMPLATE_ID } from '@/components/sheet/oblivio/template-id';
import type { ReadCharacter, ReadFile } from '@/components/sheet/loose-file';
import { SEGUNDA_ORDEM_TEMPLATE_ID } from '@/components/sheet/segunda-ordem/template-id';
import { embedImage, type ImageProcessor } from '@/lib/image-processing';
import type { TemplateCatalog } from './catalog';
import { copyName, type Clock, type IdGenerator } from './sheets';

export type ImportResult =
  | { ok: true; kind: 'template'; template: SystemTemplate }
  | {
      ok: true;
      kind: 'sheet';
      sheet: CharacterSheet;
      installedTemplate: boolean;
      /** Quantas fichas vieram no arquivo, se foi mais de uma. */
      total?: number;
    }
  | { ok: false; issues: Issue[] };

const failure = (code: string, message: string): ImportResult => ({
  ok: false,
  issues: [{ code, path: [], message }],
});

/** Template importado nunca é "nativo": vira local, salvo se veio da comunidade. */
const asInstalled = (template: SystemTemplate): SystemTemplate => ({
  ...template,
  source: template.source === 'community' ? 'community' : 'local',
});

/** Arquivo pronto para salvar. */
export interface ExportFile {
  filename: string;
  content: string;
  /** Tipo do conteúdo (JSON, se não disser). */
  type?: string;
}

/** Nome de arquivo seguro: "Thorin, o Anão!" → "thorin-o-anao". */
export function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'arquivo';
}

/** As fichas avulsas que o app sabe ler, e o sistema de cada uma. */
const LOOSE_FILES: readonly {
  /** Está no arquivo delas: evita baixar o leitor à toa. */
  mark: RegExp;
  templateId: string;
  system: string;
  onlyCreatures: string;
  open: () => Promise<{
    readCharacters: (device: DeviceRepository, text: string) => Promise<ReadFile | null>;
  }>;
}[] = [
  {
    mark: /"sis"\s*:\s*"coc"|"(chamado-de-cthulhu|investigador)"/,
    templateId: CTHULHU_TEMPLATE_ID,
    system: 'Chamado de Cthulhu (fã)',
    onlyCreatures: 'Este arquivo é da mesa. Abra-o na campanha, em Guardião › Carregar JSON.',
    open: () => import('@/components/sheet/chamado-de-cthulhu/read-file'),
  },
  {
    mark: /"habsel"|"app":\s*"oblivio"/,
    templateId: OBLIVIO_TEMPLATE_ID,
    system: 'Oblívio RPG (fã)',
    onlyCreatures: 'Este arquivo é da mesa. Abra-o na campanha, em Mestre › Carregar JSON.',
    open: () => import('@/components/sheet/oblivio/read-file'),
  },
  {
    mark: /segunda-ordem|"fichas"/,
    templateId: SEGUNDA_ORDEM_TEMPLATE_ID,
    system: 'Segunda Ordem (fã)',
    onlyCreatures: 'Este arquivo só traz criaturas. Abra-o na campanha, em Mestre › Carregar JSON.',
    open: () => import('@/components/sheet/segunda-ordem/read-file'),
  },
];

/** Casos de uso de importação e exportação de arquivos. */
export class FileService {
  constructor(
    private readonly sheets: SheetRepository,
    private readonly templates: TemplateRepository,
    private readonly catalog: TemplateCatalog,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
    private readonly device: DeviceRepository,
    private readonly processImage: ImageProcessor,
  ) {}

  /** Ficha exportada com o template embutido: o arquivo abre em qualquer instalação. */
  exportSheet(sheet: CharacterSheet, template: SystemTemplate): ExportFile {
    const content = serializeExport({
      kind: 'tabula/sheet',
      formatVersion: FORMAT_VERSION,
      exportedAt: new Date(this.clock.now()).toISOString(),
      payload: sheet,
      template,
    });
    return { filename: `${slugify(sheet.name)}.ficha.json`, content };
  }

  exportTemplate(template: SystemTemplate): ExportFile {
    const content = serializeExport({
      kind: 'tabula/template',
      formatVersion: FORMAT_VERSION,
      exportedAt: new Date(this.clock.now()).toISOString(),
      // Uma cópia exportada de um template nativo, ao ser importada, vira um template local.
      payload: template.source === 'builtin' ? { ...template, source: 'local' } : template,
    });
    return { filename: `${slugify(template.name)}.sistema.json`, content };
  }

  /**
   * Instala um sistema vindo de fora (arquivo importado ou enviado pelo Mestre). Nunca
   * substitui um sistema nativo nem rebaixa um sistema instalado para versão anterior.
   */
  async installTemplate(incoming: SystemTemplate): Promise<ImportResult> {
    const template = asInstalled(incoming);
    if (this.catalog.isBuiltin(template.id)) {
      return failure(
        'template-nativo',
        `"${template.name}" já vem com o app e não pode ser substituído.`,
      );
    }
    const current = await this.templates.get(template.id);
    if (current && checkCompatibility(current, template).kind === 'versao-anterior') {
      return failure(
        'versao-anterior',
        `Você já tem uma versão mais nova de "${template.name}" (${current.version}).`,
      );
    }
    await this.templates.save(template);
    return { ok: true, kind: 'template', template };
  }

  /**
   * O arquivo salvo por uma ficha avulsa: cada personagem vira uma ficha do sistema de fãs dela,
   * que já precisa estar instalado. `null` se o arquivo for outra coisa.
   */
  private async importLoose(text: string): Promise<ImportResult | null> {
    if (text.length > MAX_IMPORT_BYTES) return null;
    for (const { mark, templateId, system, onlyCreatures, open } of LOOSE_FILES) {
      if (!mark.test(text)) continue;
      const { readCharacters } = await open();
      const file = await readCharacters(this.device, text);
      if (!file) continue;
      if (file.characters.length === 0) {
        return failure(
          'sem-personagens',
          file.creatures > 0 ? onlyCreatures : 'Este arquivo não traz nenhum personagem.',
        );
      }
      const template = await this.catalog.get(templateId);
      return template
        ? this.createLoose(template, file.characters)
        : failure('template-ausente', `Instale antes o sistema "${system}", pela Comunidade.`);
    }
    return null;
  }

  private async createLoose(
    template: SystemTemplate,
    characters: readonly ReadCharacter[],
  ): Promise<ImportResult | null> {
    const compiled = this.catalog.compile(template);
    const ownerId = await this.device.getDeviceId();
    const created: CharacterSheet[] = [];
    for (const { name, values, image } of characters) {
      // Um retrato que não abre não impede a ficha de entrar.
      const portrait =
        image &&
        (await embedImage(this.processImage, image, {
          maxSide: PORTRAIT_LARGE_SIDE,
          maxChars: PORTRAIT_MAX_CHARS,
        }).catch(() => null));
      const blank = createSheet(compiled, {
        id: this.ids.newId(),
        name,
        ownerId,
        now: this.clock.now(),
      });
      const sheet: CharacterSheet = {
        ...blank,
        ...(portrait && { portrait }),
        values: { ...blank.values, ...values },
      };
      await this.sheets.save(sheet);
      created.push(sheet);
    }
    const [sheet] = created;
    if (!sheet) return null;
    return {
      ok: true,
      kind: 'sheet',
      sheet,
      installedTemplate: false,
      ...(created.length > 1 && { total: created.length }),
    };
  }

  async import(text: string): Promise<ImportResult> {
    const converted = await this.importLoose(text);
    if (converted) return converted;

    const parsed = parseExport(text);
    if (!parsed.ok) return { ok: false, issues: parsed.error };
    const envelope = parsed.value;

    if (envelope.kind === 'tabula/template') return this.installTemplate(envelope.payload);

    // Ficha: garante que o sistema dela esteja disponível.
    const sheetData = envelope.payload;
    let installedTemplate = false;
    if (!(await this.catalog.get(sheetData.templateRef.id))) {
      const embedded = envelope.template;
      if (!embedded || embedded.id !== sheetData.templateRef.id) {
        return failure(
          'template-ausente',
          'O sistema desta ficha não está instalado e não veio junto no arquivo. Importe o sistema primeiro.',
        );
      }
      await this.templates.save(asInstalled(embedded));
      installedTemplate = true;
    }

    // Nunca sobrescreve uma ficha existente: importa como cópia.
    const exists = await this.sheets.get(sheetData.id);
    const now = this.clock.now();
    const sheet: CharacterSheet = exists
      ? { ...sheetData, id: this.ids.newId(), name: copyName(sheetData.name), updatedAt: now }
      : { ...sheetData, updatedAt: now };
    await this.sheets.save(sheet);
    return { ok: true, kind: 'sheet', sheet, installedTemplate };
  }
}
