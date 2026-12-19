import {
  checkDiceCount,
  describeRoll,
  isCriticalRoll,
  rollsOnlyStepDice,
  stepDiceSides,
  usesStepDice,
  type CompiledTemplate,
  type DerivedValues,
  type RollMode,
  type SheetValues,
} from '@tabula/domain';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useDiceAccent, useDiceSettings } from './use-dice-table';
import type { Roller } from '@/components/sheet/roll-context';

/**
 * Rolagens feitas pela ficha: entram no registro da sessão (se houver uma) e o resultado
 * aparece num aviso.
 */
export function useRoller(
  compiled: CompiledTemplate,
  /** Com a ficha, os testes que rolam pelo valor de um campo (ex.: o atributo) sabem quantos. */
  sheet?: { values: SheetValues; derived: DerivedValues },
): Roller {
  const { session, diceTable } = useServices();
  // Com os dados 3D, o resultado aparece na mesa de dados: sem aviso repetido.
  const { enabled: tray } = useDiceSettings();
  useDiceAccent(compiled.template.accent);
  const checkDice = compiled.template.checkDice ?? '1d20';
  const lowerIsBetter = compiled.template.lowerIsBetter === true;
  const stepDice = usesStepDice(compiled);
  const stepMode = rollsOnlyStepDice(compiled);
  const dice = compiled.template.dice;
  const [mode, setMode] = useState<RollMode>('normal');
  return useMemo(
    () => ({
      checkDice,
      lowerIsBetter,
      stepMode,
      stepDice,
      dice,
      mode,
      setMode,
      checkCount: (fieldId: string) =>
        sheet ? checkDiceCount(compiled, sheet.values, sheet.derived, fieldId) : undefined,
      stepSides: (fieldId: string) =>
        sheet ? stepDiceSides(compiled, sheet.values, sheet.derived, fieldId) : undefined,
      roll: (label, expression) => {
        void (async () => {
          // "Jogar com a mão": espera a pessoa arremessar (ou desistir).
          if (!(await diceTable.askThrow({ label, expression, dice }))) return;
          const result = await session.roll({ label, expression, dice });
          if (!result.ok) {
            toast.error('Não foi possível rolar', { description: result.error.message });
          } else if (!tray) {
            toast(`${label}: ${result.value.result.total}`, {
              description: describeRoll(result.value.result),
            });
          }
        })();
      },
      rollAll: (title, rolls) => {
        void (async () => {
          const results = [];
          let critical = false;
          for (const [index, roll] of rolls.entries()) {
            // No crítico da primeira (o 20 natural do ataque), as seguintes rolam o dobro de dados.
            const crit = critical && roll.critical !== undefined;
            const name = crit ? `${roll.name} crítico` : roll.name;
            const input = {
              label: `${title}: ${name}`,
              expression: crit ? (roll.critical ?? roll.expression) : roll.expression,
              dice,
            };
            if (!(await diceTable.askThrow(input))) return;
            const result = await session.roll(input);
            if (!result.ok) {
              toast.error('Não foi possível rolar', { description: result.error.message });
              return;
            }
            if (index === 0) critical = isCriticalRoll(result.value.result, lowerIsBetter);
            results.push({ name, entry: result.value });
          }
          if (tray) return;
          // "Espada longa: ataque 17 · dano 9", com a conta de cada um embaixo.
          toast(
            `${title}: ${results.map((r) => `${r.name} ${r.entry.result.total}`).join(' · ')}`,
            {
              description: results.map((r) => describeRoll(r.entry.result)).join(' | '),
            },
          );
        })();
      },
    }),
    [
      session,
      diceTable,
      checkDice,
      lowerIsBetter,
      stepMode,
      stepDice,
      dice,
      tray,
      mode,
      compiled,
      sheet,
    ],
  );
}
