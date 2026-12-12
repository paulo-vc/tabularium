import type { CompiledTemplate, SheetValues } from '@tabula/domain';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Estados graves: os que tiram o personagem de jogo (morrendo, inconsciente, enlouquecendo).
 * Só eles viram carimbo; o resto das condições continua como etiqueta.
 */
const GRAVES = new Set([
  'morrendo',
  'morto',
  'morta',
  'inconsciente',
  'enlouquecendo',
  'insano',
  'insana',
]);

const chave = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

export const isGrave = (condition: string): boolean => GRAVES.has(chave(condition));

/** Condições graves marcadas na ficha, em qualquer seleção múltipla (ex.: Condições). */
export function graveConditions(compiled: CompiledTemplate, values: SheetValues): string[] {
  const found: string[] = [];
  for (const field of compiled.template.fields) {
    if (field.type !== 'select' || !field.multiple) continue;
    const raw = values[field.id];
    const chosen = Array.isArray(raw) ? (raw as string[]) : [];
    for (const option of field.options) {
      if (chosen.includes(option.value) && isGrave(option.label)) found.push(option.label);
    }
  }
  return found;
}

/** Carimbo: caixa alta em mono, contorno duplo, levemente torto, na cor de perigo. */
export function Carimbo({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('carimbo', className)}>{children}</span>;
}
