import {
  checkExpression,
  criticalDamage,
  expressionWithMode,
  listItemValue,
  parseDice,
  shiftDieStep,
  stepDiceExpression,
  supportsRollMode,
  type CustomDie,
  type RollMode,
  type FieldOf,
  type ListItem,
} from '@tabula/domain';
import { DicesIcon, SwordIcon, SwordsIcon } from 'lucide-react';
import { createContext, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Uma rolagem de um grupo. `critical`: a expressão no lugar desta se a primeira for crítico. */
export interface GroupRoll {
  name: string;
  expression: string;
  critical?: string | undefined;
}

/** Quem rola os dados da ficha (a sessão ao vivo, ou só um aviso fora dela). */
export interface Roller {
  roll: (label: string, expression: string) => void;
  /**
   * Várias rolagens de uma vez, num aviso só (ex.: "Espada longa": ataque e dano). Cada uma
   * entra no registro como "<title>: <name>".
   */
  rollAll: (title: string, rolls: readonly GroupRoll[]) => void;
  /** Dado dos testes do sistema ("1d20", "2d12"…). */
  checkDice: string;
  /** O menor resultado é o melhor (`lowerIsBetter` do sistema). */
  lowerIsBetter?: boolean | undefined;
  /** Como sai o próximo teste ou ataque; volta a "normal" depois dele. */
  mode: RollMode;
  setMode: (mode: RollMode) => void;
  /** Quantos dados o teste do campo rola (ex.: o atributo); sem isso, um. */
  checkCount?: ((fieldId: string) => number | undefined) | undefined;
  /** Faces dos dados de passo de um campo (ex.: `[8, 6]` → `1d8+1d6`). */
  stepSides?: ((fieldId: string) => number[] | undefined) | undefined;
  /** Só há testes por dados de passo: a barra oferece -1 passo / Normal / +1 passo. */
  stepMode?: boolean | undefined;
  /** O sistema tem dados de passo, com ou sem testes comuns ao lado. */
  stepDice?: boolean | undefined;
  /** Dados do sistema (`4dF`), aceitos nas expressões. */
  dice?: readonly CustomDie[] | undefined;
}

/** Sem provedor, a ficha não mostra botões de rolar (ex.: cards resumidos). */
export const RollContext = createContext<Roller | null>(null);

/** A rolagem escrita num ataque, com o modo escolhido (um passo, ou vantagem). */
export const attackExpression = (roller: Roller, expression: string): string =>
  expressionWithMode(expression, roller.mode, roller.stepMode ? 'passo' : 'vantagem', {
    lowerIsBetter: roller.lowerIsBetter === true,
    custom: roller.dice ?? [],
  });

/** Botão de rolar uma expressão de dados. Some se a expressão for inválida. */
export function RollButton({ label, expression }: { label: string; expression: string }) {
  const roller = useContext(RollContext);
  if (!roller || !parseDice(expression, roller.dice).ok) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="shrink-0"
      aria-label={`Rolar ${label}`}
      title={`Rolar ${expression}`}
      onClick={() => roller.roll(label, expression)}
    >
      <DicesIcon />
    </Button>
  );
}

/** Botão de teste: o dado do sistema mais o modificador (ex.: 1d20+5), com vantagem se escolhida. */
export function CheckButton({
  label,
  modifier,
  fieldId,
}: {
  label: string;
  modifier: number;
  /** O campo do teste: o sistema pode rolar vários dados (`checkDiceFrom`) ou dados de passo (`rollDiceFrom`). */
  fieldId?: string | undefined;
}) {
  const roller = useContext(RollContext);
  if (!roller) return null;
  const stepSides = fieldId === undefined ? undefined : roller.stepSides?.(fieldId);
  const count =
    stepSides !== undefined || fieldId === undefined ? undefined : roller.checkCount?.(fieldId);
  const expression =
    stepSides !== undefined
      ? stepDiceExpression(stepSides, modifier, roller.mode)
      : checkExpression(roller.checkDice, modifier, roller.mode, count, roller.lowerIsBetter);
  if (!parseDice(expression, roller.dice).ok) return null;
  // Teste com vários dados (OP1: "3d20") ou dados de passo (OP2: "d8+d6" ou "d8+d6+2").
  let dice: string | null = null;
  if (stepSides !== undefined) {
    const delta: -1 | 0 | 1 =
      roller.mode === 'vantagem' ? 1 : roller.mode === 'desvantagem' ? -1 : 0;
    const base = stepSides
      .map((sides, index) => `d${index === 0 ? shiftDieStep(sides, delta) : sides}`)
      .join('+');
    dice = modifier === 0 ? base : `${base}${modifier > 0 ? '+' : '-'}${Math.abs(modifier)}`;
  } else if (count !== undefined) {
    dice = /^\d+d\d+/.exec(expression)?.[0] ?? null;
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size={dice ? 'sm' : 'icon'}
      className={cn(
        'shrink-0',
        dice && 'h-8 gap-1 px-1.5 font-mono text-xs',
        roller.mode !== 'normal' && 'text-primary',
      )}
      aria-label={`Rolar ${label}`}
      title={`Rolar ${expression}`}
      onClick={() => {
        roller.roll(label, expression);
        roller.setMode('normal');
      }}
    >
      <DicesIcon />
      {dice}
    </Button>
  );
}

/** No celular, só o começo do nome aparece ("Vant"); o leitor de tela lê o nome inteiro. */
interface RollModeOption {
  mode: RollMode;
  label: string;
  rest: string;
  full: string;
  spaced?: boolean;
  hint: string;
}

const MODES: readonly RollModeOption[] = [
  { mode: 'normal', label: 'Normal', rest: '', full: 'Normal', hint: 'Um dado' },
  {
    mode: 'vantagem',
    label: 'Vant',
    rest: 'agem',
    full: 'Vantagem',
    hint: 'Dois dados, fica o maior',
  },
  {
    mode: 'desvantagem',
    label: 'Desv',
    rest: 'antagem',
    full: 'Desvantagem',
    hint: 'Dois dados, fica o menor',
  },
];

const STEP_MODES: readonly RollModeOption[] = [
  {
    mode: 'desvantagem',
    label: '−1',
    rest: 'passo',
    full: '−1 passo',
    spaced: true,
    hint: 'Desce o dado principal em 1 passo',
  },
  {
    mode: 'normal',
    label: 'Normal',
    rest: '',
    full: 'Normal',
    hint: 'Dados normais da ficha',
  },
  {
    mode: 'vantagem',
    label: '+1',
    rest: 'passo',
    full: '+1 passo',
    spaced: true,
    hint: 'Sobe o dado principal em 1 passo',
  },
];

/**
 * Vantagem/desvantagem (em sistemas de dado único, como 1d20) ou −1/+1 passo (em sistemas de
 * dados de passo) no próximo teste ou ataque da ficha.
 */
export function RollModeBar({ className }: { className?: string | undefined }) {
  const roller = useContext(RollContext);
  if (!roller) return null;
  const usesStep = roller.stepMode === true;
  if (!usesStep && !supportsRollMode(roller.checkDice)) return null;
  const items = usesStep ? STEP_MODES : MODES;
  return (
    <div
      role="group"
      aria-label="Próximo teste ou ataque"
      title="Vale para o próximo teste ou ataque"
      className={cn('bg-muted/50 flex shrink-0 items-center gap-0.5 rounded-md p-0.5', className)}
    >
      {items.map(({ mode, label, rest, full, spaced, hint }) => (
        <Button
          key={mode}
          type="button"
          size="sm"
          variant={roller.mode === mode ? (mode === 'normal' ? 'secondary' : 'default') : 'ghost'}
          aria-pressed={roller.mode === mode}
          aria-label={full}
          title={
            roller.stepDice && !usesStep && mode !== 'normal'
              ? `${hint}; nos dados de passo, ${mode === 'vantagem' ? '+1' : '−1'} passo`
              : hint
          }
          className="h-7 gap-0 px-1.5 text-xs sm:px-2"
          onClick={() => roller.setMode(mode)}
        >
          {label}
          {rest && <span className={cn('max-sm:sr-only', spaced && 'ml-1')}>{rest}</span>}
        </Button>
      ))}
    </div>
  );
}

/**
 * Botões de ataque de um item de uma lista de ataques (`attack` no sistema): "Ataque" rola a
 * expressão de ataque (ou o dado dos testes + o bônus); "Ataque + dano" rola os dois juntos.
 */
export function AttackButtons({
  field,
  item,
  name,
}: {
  field: FieldOf<'list'>;
  item: ListItem;
  /** Nome do item (ex.: "Espada longa"), para o registro e o aviso. */
  name: string;
}) {
  const roller = useContext(RollContext);
  const attack = field.attack;
  if (!roller || !attack) return null;
  const bonusField = attack.bonus ? field.itemFields.find((f) => f.id === attack.bonus) : undefined;
  const rollField = attack.roll ? field.itemFields.find((f) => f.id === attack.roll) : undefined;
  const damageField = attack.damage
    ? field.itemFields.find((f) => f.id === attack.damage)
    : undefined;
  const bonus = bonusField ? Number(listItemValue(bonusField, item)) || 0 : 0;
  const customRoll = rollField ? String(listItemValue(rollField, item) ?? '').trim() : '';
  const hasCustomRoll = customRoll !== '' && parseDice(customRoll, roller.dice).ok;
  let hit: string | null = null;
  if (hasCustomRoll) {
    const base = attackExpression(roller, customRoll);
    hit = bonus === 0 ? base : `${base}${bonus > 0 ? '+' : '-'}${Math.abs(bonus)}`;
  } else if (bonusField) {
    hit = checkExpression(roller.checkDice, bonus, roller.mode, undefined, roller.lowerIsBetter);
  }
  const damage = damageField ? String(listItemValue(damageField, item) ?? '') : '';
  const hasDamage = damage.trim() !== '' && parseDice(damage, roller.dice).ok;
  if (hit === null || !parseDice(hit, roller.dice).ok) return null;
  const hitExpression = hit;
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn('h-8', roller.mode !== 'normal' && 'border-primary text-primary')}
        aria-label={`Atacar com ${name}`}
        title={`Rolar ${hitExpression}`}
        onClick={() => {
          roller.rollAll(name, [{ name: 'ataque', expression: hitExpression }]);
          roller.setMode('normal');
        }}
      >
        <SwordIcon /> Ataque
      </Button>
      {hasDamage && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn('h-8', roller.mode !== 'normal' && 'border-primary text-primary')}
          aria-label={`Atacar com ${name} e rolar o dano`}
          title={`Rolar ${hitExpression} e ${damage}`}
          onClick={() => {
            roller.rollAll(name, [
              { name: 'ataque', expression: hitExpression },
              {
                name: 'dano',
                expression: damage,
                // Crítico (o 20 natural no d20): o dobro de dados no dano.
                ...(!hasCustomRoll &&
                  supportsRollMode(roller.checkDice) && {
                    critical: criticalDamage(damage, roller.dice),
                  }),
              },
            ]);
            roller.setMode('normal');
          }}
        >
          <SwordsIcon /> Ataque + dano
        </Button>
      )}
    </div>
  );
}
