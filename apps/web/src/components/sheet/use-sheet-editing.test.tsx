import type { CompiledTemplate, SheetValues } from '@tabula/domain';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useSheetEditing } from './use-sheet-editing';

const compiled = { template: { fields: [] }, formulas: [] } as unknown as CompiledTemplate;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** A ficha com a classe 'antiga' gravada, e o que apareceu na tela a cada desenho. */
function edit() {
  const shown: unknown[] = [];
  const persist = vi.fn(() => Promise.resolve());
  const hook = renderHook(
    ({ stored }: { stored: SheetValues }) => {
      const editing = useSheetEditing(compiled, stored, persist);
      shown.push(editing.values.classe);
      return editing;
    },
    { initialProps: { stored: { classe: 'antiga' } as SheetValues } },
  );
  return { ...hook, shown, persist };
}

it('não volta ao valor antigo entre gravar e a ficha gravada chegar', async () => {
  const { result, rerender, shown, persist } = edit();
  act(() => result.current.onChange('classe', 'nova'));
  await act(() => vi.advanceTimersByTimeAsync(450));
  expect(persist).toHaveBeenCalledWith('classe', 'nova');
  expect(result.current.values.classe).toBe('nova');

  rerender({ stored: { classe: 'nova' } });
  expect(shown.slice(shown.indexOf('nova'))).not.toContain('antiga');
  // Dali em diante vale o que chega de fora.
  rerender({ stored: { classe: 'do Mestre' } });
  expect(result.current.values.classe).toBe('do Mestre');
});

it('mostra o valor gravado quando ele não é o mesmo que foi pedido', async () => {
  const { result, rerender } = edit();
  act(() => result.current.onChange('classe', 'nova'));
  await act(() => vi.advanceTimersByTimeAsync(450));
  rerender({ stored: { classe: 'ajustada' } });
  await act(() => vi.advanceTimersByTimeAsync(1100));
  expect(result.current.values.classe).toBe('ajustada');
});
