import { isNotesField, type CompiledTemplate, type SheetValues } from '@tabula/domain';

/**
 * O campo de texto "Anotações" do sistema, quando vazio: a parte de anotações da ficha o
 * substitui. Com texto (de uma versão antiga do app), ele continua à vista.
 */
export const replacedByNotes = (compiled: CompiledTemplate, values: SheetValues): string[] =>
  compiled.template.fields
    .filter((field) => isNotesField(field) && !values[field.id])
    .map((field) => field.id);
