import {
  cardsOnTable,
  computeDerived,
  CREATURE_HP_MAX,
  INITIATIVE_RANGE,
  dealCard,
  initiativeExpression,
  nextTurn,
  summaryResources,
  updateCombatant,
  type Campaign,
  type CharacterSheet,
  type CompiledTemplate,
  type Tracker,
} from '@tabula/domain';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { drawCards } from './InitiativeCards';
import { turnKitOf } from './turn-kit';
import { useLiveSession } from './use-live-session';

/** Com o que uma ficha entra no combate: o primeiro recurso do resumo dela e a iniciativa. */
export function combatStart(
  sheet: Pick<CharacterSheet, 'values' | 'bonuses'>,
  compiled: CompiledTemplate,
) {
  const kit = turnKitOf(compiled.template.id);
  const derived = computeDerived(compiled, sheet.values, sheet.bonuses);
  const [life] = summaryResources(compiled, sheet.values, derived);
  const max = Math.min(CREATURE_HP_MAX, Math.trunc(life?.max ?? 0));
  return {
    initiative: kit?.initiative ?? initiativeExpression(compiled, sheet.values, derived),
    hp:
      life && max >= 1
        ? { value: Math.max(0, Math.min(max, Math.trunc(life.current))), max }
        : undefined,
  };
}

export const clampInitiative = (value: number) =>
  Math.max(-INITIATIVE_RANGE, Math.min(INITIATIVE_RANGE, value));

const NONE: readonly CharacterSheet[] = [];
/** As fichas deste aparelho que o Mestre pode pôr no combate, com os NPCs da campanha antes. */
export function useCombatSheets(campaign: Campaign): readonly CharacterSheet[] {
  const { campaigns } = useServices();
  const sheets = useLiveQuery(() => campaigns.compatibleSheets(campaign), [campaigns, campaign]);
  if (!sheets) return NONE;
  const isNpc = ({ id }: CharacterSheet) => campaign.npcs?.includes(id) ?? false;
  return [...sheets.filter(isNpc), ...sheets.filter((sheet) => !isNpc(sheet))];
}

/** Rola a iniciativa dos jogadores que ainda não rolaram e, na preparação, começa o combate. */
export function useMissingInitiatives(campaignId: string, compiled: CompiledTemplate | undefined) {
  const { session } = useServices();
  const live = useLiveSession();
  const tracker = live.kind === 'mestre' && live.campaignId === campaignId ? live.initiative : null;
  const cards = turnKitOf(compiled?.template.id)?.cards;
  const missing =
    live.kind !== 'mestre' || !tracker || !compiled
      ? []
      : tracker.combatants.flatMap((one) => {
          const sheet = live.players.find(({ sheetId }) => sheetId === one.id)?.sheet;
          if (cards)
            return one.initiative === 0
              ? [{ id: one.id, name: one.name, sheet, expression: '' }]
              : [];
          const expression =
            one.kind === 'jogador' && one.initiative === 0 && sheet
              ? combatStart(sheet, compiled).initiative
              : undefined;
          return expression ? [{ id: one.id, name: one.name, sheet, expression }] : [];
        });
  /** Uma carta para cada um que está sem; quem puxa mais fica com a maior. */
  const deal = async () => {
    const counts = new Map<string, number>();
    for (const { id, sheet } of missing) {
      counts.set(id, sheet && cards ? await cards.count(sheet.values) : 1);
    }
    return (tracker: Tracker) => {
      const next = tracker.combatants.reduce((now, { id, initiative }) => {
        const count = counts.get(id);
        const [card] = count && initiative === 0 ? drawCards(cardsOnTable(now), count) : [];
        return card ? dealCard(now, id, card) : now;
      }, tracker);
      return next.phase === 'preparando' ? nextTurn(next) : next;
    };
  };
  const roll = async () => {
    if (cards) {
      const change = await deal();
      session.updateInitiative(campaignId, (now) => now && change(now));
      return;
    }
    const rolled = new Map<string, number>();
    for (const { id, name, expression } of missing) {
      if (!expression) continue;
      const result = await session.roll({ label: `Iniciativa: ${name}`, expression });
      if (!result.ok) {
        toast.error('Não foi possível rolar', { description: result.error.message });
        return;
      }
      rolled.set(id, clampInitiative(result.value.result.total));
    }
    const result = session.updateInitiative(campaignId, (now) => {
      if (!now) return now;
      // Quem rolou por conta própria enquanto isso fica com o que tirou.
      const next = now.combatants.reduce((tracker, { id, initiative }) => {
        const value = rolled.get(id);
        return value === undefined || initiative !== 0
          ? tracker
          : updateCombatant(tracker, id, { initiative: value });
      }, now);
      return next.phase === 'preparando' ? nextTurn(next) : next;
    });
    if (!result.ok)
      toast.error('Não foi possível alterar o combate', { description: result.error.message });
  };
  const label =
    tracker?.phase !== 'preparando'
      ? cards
        ? 'Puxar para quem falta'
        : 'Rolar quem falta'
      : cards
        ? 'Puxar cartas e iniciar'
        : 'Rolar todos e iniciar';
  return { missing: missing.length, roll, label };
}
