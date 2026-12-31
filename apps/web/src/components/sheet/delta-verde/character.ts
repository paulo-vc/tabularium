import { deriva, type Contas, type Criado, type Ficha } from '@tabula/delta-verde';
import type { SheetValues } from '@tabula/domain';
import type { Changes } from '../saved-sheet';

const KEYS = ['for', 'con', 'des', 'int', 'pod', 'car'] as const;
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Math.trunc(value)));

/** Os números da folha nos campos comuns, para os cartões, os pedidos de teste e o combate. */
export function commonValues(sheet: Ficha, made: Criado): Changes {
  const sums: Contas = deriva(sheet, made);
  const skill = (name: string) => clamp(sums.P[name]?.t ?? 0, 999);
  return {
    jogador: sheet.jog,
    codinome: sheet.cod,
    profissao: sheet.prof,
    empregador: sheet.emp,
    epoca: sums.op.n,
    ...Object.fromEntries(KEYS.map((key) => [key, clamp(sheet.a[key], 99)])),
    pv: { current: clamp(sheet.pv, 999), max: clamp(sums.pvM, 999) },
    von: { current: clamp(sheet.von, 999), max: clamp(sums.vonM, 999) },
    san: { current: clamp(sheet.san, 99), max: clamp(sums.sanM, 99) },
    ruptura: clamp(sheet.rup, 99),
    dano_extra: sums.dx,
    busca: skill('Busca'),
    alerta: skill('Alerta'),
    ler_pessoas: skill('Ler Pessoas'),
    furtividade: skill('Furtividade'),
    esquiva: skill('Esquiva'),
  };
}

const current = (values: SheetValues, id: string): number | null => {
  const value = values[id];
  return value && typeof value === 'object' && 'current' in value ? Number(value.current) : null;
};

/** O que o Mestre também muda pelos campos comuns: ali vale o que está neles. */
export function vitalsOf(values: SheetValues): Partial<Pick<Ficha, 'pv' | 'von' | 'san'>> {
  return Object.fromEntries(
    (['pv', 'von', 'san'] as const).flatMap((id) => {
      const value = current(values, id);
      return value === null ? [] : [[id, value]];
    }),
  );
}
