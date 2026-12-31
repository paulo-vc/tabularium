import '@fontsource/league-gothic/latin-400.css';
import '@fontsource/smokum/latin-400.css';
import type { Campaign, SystemTemplate } from '@tabula/domain';
import { useMemo } from 'react';
import { MonsterStudio } from '../monstros/Studio';
import { sacramentoNpcs } from './npc-system';

/** As fichas de NPC do Juiz. */
export function SacramentoMonsters({
  campaign,
  template,
}: {
  campaign: Campaign;
  template: SystemTemplate | undefined;
}) {
  const system = useMemo(() => sacramentoNpcs(template), [template]);
  return <MonsterStudio campaign={campaign} system={system} />;
}
