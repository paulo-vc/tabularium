import type { Campaign, SystemTemplate } from '@tabula/domain';
import { useMemo } from 'react';
import { DndMonsters } from '../dnd/lazy';
import { DND_TEMPLATE_ID } from '../dnd/template-id';
import { pathfinderMonsters } from '../pathfinder/monster-system';
import { PATHFINDER_TEMPLATE_ID } from '../pathfinder/rules';
import { vacuoMonsters } from '../vacuo/monster-system';
import { ChamadoDeCthulhuTable } from '../chamado-de-cthulhu/lazy';
import { CTHULHU_TEMPLATE_ID } from '../chamado-de-cthulhu/template-id';
import { DeltaVerdeTable } from '../delta-verde/lazy';
import { DELTA_VERDE_TEMPLATE_ID } from '../delta-verde/template-id';
import { SacramentoMonsters } from '../sacramento/lazy';
import { SACRAMENTO_TEMPLATE_ID } from '../sacramento/template-id';
import { SegundaOrdemTable } from '../segunda-ordem/lazy';
import { SEGUNDA_ORDEM_TEMPLATE_ID } from '../segunda-ordem/template-id';
import { MonsterStudio } from './Studio';

interface Props {
  campaign: Campaign;
  template: SystemTemplate | undefined;
}
/** A área de monstros do sistema da campanha. */
export const MonsterArea = (props: Props) =>
  props.campaign.templateRef.id === DND_TEMPLATE_ID ? (
    <DndMonsters {...props} />
  ) : props.campaign.templateRef.id === SACRAMENTO_TEMPLATE_ID ? (
    <SacramentoMonsters {...props} />
  ) : props.campaign.templateRef.id === SEGUNDA_ORDEM_TEMPLATE_ID ? (
    <SegundaOrdemTable {...props} />
  ) : props.campaign.templateRef.id === CTHULHU_TEMPLATE_ID ? (
    <ChamadoDeCthulhuTable {...props} />
  ) : props.campaign.templateRef.id === DELTA_VERDE_TEMPLATE_ID ? (
    <DeltaVerdeTable {...props} />
  ) : (
    <OwnMonsters {...props} />
  );

function OwnMonsters({ campaign, template }: Props) {
  const system = useMemo(
    () =>
      campaign.templateRef.id === PATHFINDER_TEMPLATE_ID
        ? pathfinderMonsters(template)
        : vacuoMonsters(template),
    [campaign.templateRef.id, template],
  );
  return <MonsterStudio campaign={campaign} system={system} />;
}
