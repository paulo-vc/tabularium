import { comecaVez, contas, ordemDaMesa, type DaMesa, type Mesa } from '@tabula/oblivio';
import { CREATURE_HP_MAX, type Combatant, type Tracker } from '@tabula/domain';

interface Seat {
  sheetId: string;
  userId: string;
}

/**
 * A cena de Quem Narra como a ordem de turno que os jogadores veem. A ordem é a da fila, então o
 * número é só o lugar nela. O que resta de Estresse aparece como a vida de quem é da mesa.
 */
export function trackerOf(
  table: Mesa,
  sheets: readonly DaMesa[],
  seats: readonly Seat[],
): Tracker | null {
  if (!table.vis || table.ps.length === 0) return null;
  const present = ordemDaMesa(table).map((one) => ({
    one,
    sheet: sheets.find(({ id }) => id === one.ficha)?.f,
  }));
  const combatants = present.map(({ one, sheet }, place): Combatant => {
    const seat = seats.find(({ sheetId }) => sheetId === one.ficha);
    const sums = sheet && contas(sheet);
    const max = Math.max(1, Math.min(CREATURE_HP_MAX, sums?.total ?? one.lim));
    const left = Math.max(0, max - (sums?.pe ?? one.pe));
    return {
      id: seat?.sheetId ?? one.id,
      name: ((sheet?.nome || one.n).trim() || 'Sem nome').slice(0, 80),
      initiative: present.length - place,
      hidden: false,
      ...(seat
        ? { kind: 'jogador', userId: seat.userId }
        : { kind: 'npc', hp: { value: left, max } }),
    };
  });
  const active = combatants[table.vez];
  return table.rod > 0 && active
    ? { phase: 'combate', round: table.rod, activeId: active.id, combatants }
    : { phase: 'preparando', round: 1, activeId: null, combatants };
}

/**
 * O jogador pode terminar a vez dele pela tela do combate: a cena de Quem Narra acompanha. Devolve a
 * mesma mesa se nada mudou.
 */
export function followTracker(
  table: Mesa,
  tracker: Tracker,
  sheets: readonly DaMesa[],
  seats: readonly Seat[],
): Mesa {
  const mine = trackerOf(table, sheets, seats);
  if (mine?.phase !== 'combate' || tracker.phase !== 'combate') return table;
  const turn = mine.combatants.findIndex(({ id }) => id === tracker.activeId);
  if (turn < 0 || (turn === table.vez && tracker.round === table.rod)) return table;
  return comecaVez(
    { ...table, vez: turn, rod: tracker.round },
    ordemDaMesa(table)[turn]?.id ?? '',
    ({ ficha, protM, mais = 0 }) => {
      const sheet = sheets.find(({ id }) => id === ficha)?.f;
      return sheet ? contas(sheet).protecao + mais : protM;
    },
  );
}
