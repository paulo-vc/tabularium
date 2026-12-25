import type { AbilityType, CreatureAttack } from '@tabula/domain';

export const ABILITY_LABELS: Record<AbilityType, { one: string; many: string }> = {
  passiva: { one: 'Passiva', many: 'Passivas' },
  acao: { one: 'Ação', many: 'Ações' },
  reacao: { one: 'Reação', many: 'Reações' },
  especial: { one: 'Especial', many: 'Especiais' },
};

export const abilityType = (ability: CreatureAttack): AbilityType => ability.type ?? 'acao';
