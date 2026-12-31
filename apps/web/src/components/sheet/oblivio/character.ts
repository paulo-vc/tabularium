import { contas, type Ficha } from '@tabula/oblivio';
import type { SheetValues } from '@tabula/domain';
import type { Changes } from '../saved-sheet';

const clamp = (value: number, max = 99) => Math.max(0, Math.min(max, Math.trunc(value)));

/** Os números da folha nos campos comuns, para os cartões, os pedidos de teste e o combate. */
export function commonValues(sheet: Ficha): Changes {
  const sums = contas(sheet);
  return {
    jogador: sheet.jogador,
    papel: sums.papel.n,
    motivacao: sheet.motivacao,
    carne: clamp(sheet.carne),
    forca: clamp(sheet.forca),
    prontidao: clamp(sheet.fuga),
    determinacao: clamp(sheet.determinacao),
    mente: clamp(sheet.mente),
    folego: clamp(sums.folego),
    dor: clamp(sums.dor),
    protecao: clamp(sums.protecao),
    coragem: clamp(sums.coragem),
    velocidade: clamp(sums.velocidade),
    estresse: { current: clamp(sums.pe, 999), max: clamp(sums.total, 999) },
    pa: { current: clamp(sheet.pa.c), max: clamp(sheet.pa.m) },
  };
}

/** O que o Mestre também muda pelos campos comuns: ali vale o que está neles. */
export function vitalsOf(values: SheetValues): Partial<Pick<Ficha, 'pa'>> {
  const { pa } = values;
  return pa && typeof pa === 'object' && 'current' in pa
    ? { pa: { c: Number(pa.current), m: Number(pa.max) } }
    : {};
}
