import { deriva, type Contas, type Criado, type Ficha } from '@tabula/chamado-de-cthulhu';
import type { SheetValues } from '@tabula/domain';
import type { Changes } from '../saved-sheet';

const KEYS = ['for', 'con', 'tam', 'des', 'apa', 'edu', 'int', 'pod'] as const;
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Math.trunc(value)));

/** Os números da folha nos campos comuns, para os cartões, os pedidos de teste e o combate. */
export function commonValues(sheet: Ficha, made: Criado): Changes {
  const sums: Contas = deriva(sheet, made);
  const skill = (name: string) => clamp(sums.P[name]?.t ?? 0, 999);
  return {
    jogador: sheet.jog,
    ocupacao: sheet.oc,
    epoca: sums.amb.n,
    idade: clamp(sheet.idade, 999),
    residencia: sheet.res,
    ...Object.fromEntries(KEYS.map((key) => [key, clamp(sheet.a[key], 999)])),
    pv: { current: clamp(sheet.pv, 999), max: clamp(sums.pvM, 999) },
    san: { current: clamp(sheet.san, 99), max: clamp(sums.sanM, 99) },
    pm: { current: clamp(sheet.pm, 999), max: clamp(sums.pmM, 999) },
    sorte: clamp(sheet.sorte, 99),
    movimento: clamp(sums.mov, 99),
    dano_extra: sums.dx[0],
    encontrar: skill('Encontrar'),
    escutar: skill('Escutar'),
    psicologia: skill('Psicologia'),
    furtividade: skill('Furtividade'),
    esquivar: skill('Esquivar'),
  };
}

const current = (values: SheetValues, id: string): number | null => {
  const value = values[id];
  return value && typeof value === 'object' && 'current' in value ? Number(value.current) : null;
};

/** O que o Mestre também muda pelos campos comuns: ali vale o que está neles. */
export function vitalsOf(values: SheetValues): Partial<Pick<Ficha, 'pv' | 'san' | 'pm' | 'sorte'>> {
  const pv = current(values, 'pv');
  const san = current(values, 'san');
  const pm = current(values, 'pm');
  return {
    ...(pv !== null && { pv }),
    ...(san !== null && { san }),
    ...(pm !== null && { pm }),
    ...(typeof values.sorte === 'number' && { sorte: values.sorte }),
  };
}
