import { DEFAULT_DICE_COLOR, type SystemAccent } from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { DiceTableSettings, DiceTableState } from '@/app/dice-table';
import { useServices } from '@/app/services-context';

/**
 * As preferências dos dados 3D neste aparelho (ligados se nunca escolhidos). Com eles, os
 * resultados aparecem na mesa de dados, no lugar dos avisos.
 */
export function useDiceSettings(): DiceTableSettings {
  const { sounds } = useServices();
  const settings = useLiveQuery(() => sounds.settings(), [sounds]);
  return useMemo(
    () => ({
      enabled: settings !== undefined && settings.dice3d !== false,
      motion: settings?.diceMotion !== false,
      byHand: settings?.diceByHand === true,
      color: settings?.diceColor ?? DEFAULT_DICE_COLOR,
      finish: settings?.diceFinish ?? 'liso',
    }),
    [settings],
  );
}

/** O que acontece na mesa de dados agora. */
export function useDiceTable(): DiceTableState {
  const { diceTable } = useServices();
  return useSyncExternalStore(diceTable.subscribe, diceTable.snapshot);
}

/** A mesa de dados fica na cor do sistema desta ficha ou campanha enquanto ela está aberta. */
export function useDiceAccent(accent: SystemAccent | undefined): void {
  const { diceTable } = useServices();
  useEffect(() => {
    diceTable.setAccent(accent);
    return () => diceTable.setAccent(undefined);
  }, [diceTable, accent]);
}
