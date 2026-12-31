import {
  acabaTurnoSozinho,
  comecaTurno,
  fichaNova,
  jogaNoPalco,
  nasFichas,
  MesaDeOblivio,
  ordemDaMesa,
  type DaMesa,
  type Ficha,
  type Mesa,
} from '@tabula/oblivio';
import type { Campaign } from '@tabula/domain';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useServices } from '@/app/services-context';
import { useCombatSheets } from '@/components/live/combat-sheets';
import { useLiveSession } from '@/components/live/use-live-session';
import { Opening } from '../Opening';
import { changesFrom, savedSheet } from '../saved-sheet';
import { useTableRoll } from '../use-table-roll';
import { SheetMemory } from './memory';
import { changesOf, TOO_BIG } from './saving';
import { playOf, stageOf } from './stage';
import { followTracker, trackerOf } from './turn-order';
import { useGameMasterTable, useMade } from './use-kept';

/** A mesa de Quem Narra: as Ameaças e o criador, as Personas guardadas e a cena. */
export function OblivioTable({
  campaign,
  open = 'am',
}: {
  campaign: Campaign;
  open?: 'am' | 'ce';
}) {
  const { session, diceTable } = useServices();
  const live = useLiveSession();
  const [made, saveMade] = useMade();
  const [table, saveTable] = useGameMasterTable(campaign.id);
  const roll = useTableRoll({ campaignId: campaign.id, secret: true });
  const active = live.kind === 'mestre' && live.campaignId === campaign.id;
  const players = active ? live.players : null;

  const [memories] = useState(() => new Map<string, SheetMemory>());
  const sheets = useMemo(
    () =>
      (players ?? []).flatMap(({ sheetId, sheet }): DaMesa[] => {
        if (!sheet) return [];
        const memory = memories.get(sheetId) ?? new SheetMemory();
        memories.set(sheetId, memory);
        const read = memory.read(sheet.values, sheet.portrait?.src ?? '');
        // Quem ainda não abriu a folha também tem lugar na cena.
        return [{ id: sheetId, f: read ?? { ...fichaNova(), nome: sheet.name } }];
      }),
    [players, memories],
  );

  /** Quem está online, com a folha pronta, escolhe onde recebe os golpes. */
  const choosers = useMemo(
    () =>
      (players ?? [])
        .filter(({ online, sheet }) => online && savedSheet(sheet?.values ?? {}))
        .map(({ sheetId }) => sheetId),
    [players],
  );

  const stored = useCombatSheets(campaign);
  const saved = useMemo(
    () =>
      stored.flatMap(({ id, values, portrait }): DaMesa[] => {
        const read = new SheetMemory().read(values, portrait?.src ?? '');
        return read ? [{ id, f: read }] : [];
      }),
    [stored],
  );

  /** As Personas guardadas também podem estar na cena. */
  const present = useMemo(() => [...sheets, ...(made?.fi ?? [])], [sheets, made]);
  const initiative = active ? live.initiative : null;
  const now = useRef({ table, present, players });
  const apply = useRef<{
    changeTable: (next: Mesa) => void;
    changePlayer: (sheetId: string, sheet: Ficha) => void;
    turnPassed: (before: Mesa, after: Mesa) => void;
  } | null>(null);
  useEffect(() => {
    now.current = { table, present, players };
  }, [table, present, players]);
  useEffect(() => {
    const { table, present, players } = now.current;
    if (!initiative || !table?.vis) return;
    const next = followTracker(table, initiative, present, players ?? []);
    if (next === table) return;
    saveTable(next);
    apply.current?.turnPassed(table, next);
  }, [initiative, saveTable]);

  // Quem joga vê o palco como ele está aqui. Só vai o que mudou.
  const shown = useRef('');
  useEffect(() => {
    if (!active || !table) return;
    const view = stageOf(table, present, made?.am ?? [], players ?? []);
    const now = JSON.stringify([view?.stage, [...(view?.pictures ?? [])]]);
    if (now === shown.current) return;
    shown.current = now;
    session.setStage(view?.stage ?? null, view?.pictures);
  }, [active, session, table, present, made, players]);

  const changeTable = (next: Mesa) => {
    saveTable(next);
    if (!active || (!next.vis && !table?.vis)) return;
    const result = session.updateInitiative(campaign.id, () =>
      trackerOf(next, present, players ?? []),
    );
    if (!result.ok) {
      toast.error('Não foi possível mostrar a ordem', { description: result.error.message });
    }
  };
  const changePlayer = (sheetId: string, sheet: Ficha) => {
    const now = players?.find((player) => player.sheetId === sheetId)?.sheet?.values;
    if (!now) return;
    // Escrever numa folha em branco tiraria de quem joga a escolha de como começar.
    if (!savedSheet(now)) {
      toast.error('Quem joga ainda não começou esta ficha');
      return;
    }
    const next = changesOf(sheet);
    if (!next) {
      toast.error('A ficha ficou grande demais', TOO_BIG);
      return;
    }
    memories.get(sheetId)?.keep({ ...now, ...next }, sheet);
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

  const turnPassed = (before: Mesa, after: Mesa) => {
    // Quem termina o turno sofre as Mazelas, e quem começa recupera os PA.
    const last = before.rod ? ordemDaMesa(before)[before.vez] : undefined;
    const done = present.find(({ id }) => id === last?.ficha)?.f;
    const hasBegun = (id: string) =>
      !!savedSheet(players?.find(({ sheetId }) => sheetId === id)?.sheet?.values ?? {});
    const seated = (id: string | undefined) => players?.some(({ sheetId }) => sheetId === id);
    // Na mão, nem as Mazelas causam PE sozinhas.
    const ended = done && !before.mao ? acabaTurnoSozinho(done) : undefined;
    const turn = ordemDaMesa(after)[after.vez];
    const sheet = present.find(({ id }) => id === turn?.ficha)?.f;
    if (turn?.ficha && sheet && seated(turn.ficha) && hasBegun(turn.ficha)) {
      changePlayer(turn.ficha, comecaTurno(sheet));
    }
    if (
      last?.ficha &&
      last.ficha !== turn?.ficha &&
      ended &&
      ended !== done &&
      seated(last.ficha)
    ) {
      changePlayer(last.ficha, ended);
    }
  };

  useEffect(() => {
    apply.current = { changeTable, changePlayer, turnPassed };
  });
  /** O que quem joga fez no palco entra na cena, na ordem em que chegou. */
  const calls = active ? live.stageCalls : null;
  useEffect(() => {
    const last = calls?.at(-1);
    const { table, present, players } = now.current;
    if (!calls || !last || !table || !made) return;
    const seated = (players ?? []).map(({ sheetId }) => sheetId);
    let next = table;
    let kept = made.fi;
    /** Uma jogada atrás da outra pode mudar a mesma ficha. */
    let sheets = present;
    for (const { sheetId, action } of calls) {
      const play = playOf(action);
      const after = jogaNoPalco(
        next,
        sheetId,
        play,
        seated,
        sheets.find(({ id }) => id === sheetId)?.f,
      );
      const touched = after === next ? [] : nasFichas(after, play, sheetId, sheets, seated);
      for (const one of touched) {
        sheets = sheets.map((sheet) => (sheet.id === one.id ? one : sheet));
        if (kept.some(({ id }) => id === one.id)) {
          kept = kept.map((sheet) => (sheet.id === one.id ? one : sheet));
        } else apply.current?.changePlayer(one.id, one.f);
      }
      if (action.kind === 'sair' && after !== next && next.rod) {
        const was = ordemDaMesa(next)[next.vez];
        if (was?.ficha === sheetId) apply.current?.turnPassed(next, after);
      }
      next = after;
    }
    if (next !== table) apply.current?.changeTable(next);
    if (kept !== made.fi) saveMade({ ...made, fi: kept });
    session.clearStageCalls(last.n);
  }, [calls, session, table, made, saveMade]);

  if (!made || !table) return <Opening />;
  return (
    <MesaDeOblivio
      ponte={{
        mesa: table,
        aoMudarMesa: changeTable,
        fichas: sheets,
        guardadas: saved,
        aoMudarFicha: changePlayer,
        criado: made,
        aoCriar: saveMade,
        aoRolar: roll,
        fechaDados: () => diceTable.close(),
        mostravel: active,
        escolhem: choosers,
        inicio: open,
      }}
    />
  );
}
