import type { CompiledTemplate } from '../template/compile';
import type { DerivedValues } from './compute';
import type { ResourceValue, SheetValues } from './schema';
import { conditionallyHidden } from './visibility';

/**
 * Os recursos que resumem a ficha (PV, PE…): os que o sistema põe no resumo do Mestre ou, sem
 * resumo, o primeiro. O máximo é o calculado, quando o sistema o calcula.
 */
export function summaryResources(
  compiled: CompiledTemplate,
  values: SheetValues,
  derived: DerivedValues,
) {
  const hidden = conditionallyHidden(compiled, values);
  const summary = compiled.template.layouts.gmSummary;
  const all = compiled.template.fields.filter(
    (field) => field.type === 'resource' && !hidden.has(field.id),
  );
  const shown = summary?.length
    ? all.filter((field) => summary.includes(field.id))
    : all.slice(0, 1);
  return shown.flatMap((field) => {
    const value = values[field.id] as ResourceValue | undefined;
    if (!value || typeof value !== 'object' || !('current' in value)) return [];
    const max = derived.resourceMax[field.id];
    return [{ field, value, current: value.current, max: max?.ok ? max.value : value.max }];
  });
}
