import {
  GuardiaoDeCthulhu,
  juntaCriado,
  type Criado,
  type DaMesa,
  type Ficha,
  type Mesa,
} from '@tabula/chamado-de-cthulhu';
import type { Campaign } from '@tabula/domain';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useLiveSession } from '@/components/live/use-live-session';
import { Opening } from '../Opening';
import { changesFrom } from '../saved-sheet';
import { useTableRoll } from '../use-table-roll';
import { SheetMemory } from './memory';
import { changesOf, TOO_BIG } from './saving';
import { followTracker, trackerOf } from './turn-order';
import { useKeeperTable, useMade } from './use-kept';

/** A mesa do Guardião: bestiário e criador, cena por DES, quadro e Códice. */
export function ChamadoDeCthulhuTable({
  campaign,
  open = 'bi',
}: {
  campaign: Campaign;
  open?: 'bi' | 'ce';
}) {
  const { session } = useServices();
  const live = useLiveSession();
  const [made, saveMade] = useMade();
  const [table, saveTable] = useKeeperTable(campaign.id);
  const roll = useTableRoll({ campaignId: campaign.id, secret: true });
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const players = active ? live.players : null;

  const [memories] = useState(() => new Map<string, SheetMemory>());
  const seated = useMemo(
    () =>
      (players ?? []).flatMap(({ sheetId, sheet }) => {
        if (!sheet) return [];
        const memory = memories.get(sheetId) ?? new SheetMemory();
        memories.set(sheetId, memory);
        const read = memory.read(sheet.values, sheet.portrait?.src ?? '');
        return read ? [{ id: sheetId, ...read }] : [];
      }),
    [players, memories],
  );
  /** Com as criações de quem joga, para as contas das fichas deles saírem certas. */
  const all = useMemo(
    () =>
      made && seated.reduce((sum: Criado, { mesa }) => juntaCriado(sum, { ...mesa, bi: [] }), made),
    [made, seated],
  );
  const sheets = useMemo(() => seated.map(({ id, ficha }): DaMesa => ({ id, f: ficha })), [seated]);

  const initiative = active ? live.initiative : null;
  const now = useRef({ table, sheets, players });
  useEffect(() => {
    now.current = { table, sheets, players };
  }, [table, sheets, players]);
  useEffect(() => {
    const { table, sheets, players } = now.current;
    if (!initiative || !table?.vis) return;
    const next = followTracker(table, initiative, sheets, players ?? []);
    if (next !== table) saveTable(next);
  }, [initiative, saveTable]);

  if (!made || !all || !table) return <Opening />;

  const changeTable = (next: Mesa) => {
    saveTable(next);
    if (!active || (!next.vis && !table.vis)) return;
    const result = session.updateInitiative(campaign.id, () =>
      trackerOf(next, sheets, players ?? []),
    );
    if (!result.ok) {
      toast.error('Não foi possível mostrar a ordem', { description: result.error.message });
    }
  };
  const changePlayer = (sheetId: string, sheet: Ficha) => {
    const now = players?.find((player) => player.sheetId === sheetId)?.sheet?.values;
    if (!now) return;
    const next = changesOf(sheet, all);
    if (!next) {
      toast.error('A ficha ficou grande demais', TOO_BIG);
      return;
    }
    memories.get(sheetId)?.keep({ ...now, ...next }, { ficha: sheet, mesa: all });
    void (async () => {
      for (const [id, value] of changesFrom(now, next)) {
        const result = await session.setPlayerValue(campaign.id, sheetId, id, value);
        if (!result.ok) {
          toast.error('Não foi possível mudar a ficha', { description: result.error.message });
          return;
        }
      }
    })();
  };

  return (
    <GuardiaoDeCthulhu
      ponte={{
        mesa: table,
        aoMudarMesa: changeTable,
        fichas: sheets,
        aoMudarFicha: changePlayer,
        criado: all,
        aoCriar: saveMade,
        aoRolar: roll,
        mostravel: active,
        inicio: open,
      }}
    />
  );
}
