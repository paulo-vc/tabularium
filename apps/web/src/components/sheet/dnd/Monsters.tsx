import type { Campaign, SystemTemplate } from '@tabula/domain';
import { useMemo } from 'react';
import { MonsterStudio } from '../monstros/Studio';
import { dndMonsters } from './monster-system';

/** A área de monstros do Mestre, nas regras da 5ª edição. */
export function DndMonsters({
  campaign,
  template,
}: {
  campaign: Campaign;
  template: SystemTemplate | undefined;
}) {
  const system = useMemo(() => dndMonsters(template), [template]);
  return <MonsterStudio campaign={campaign} system={system} />;
}
