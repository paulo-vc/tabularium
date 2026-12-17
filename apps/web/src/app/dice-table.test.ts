import { ok, parseDice, rollDice, type RollEntry } from '@tabula/domain';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiceStage, DiceStageOptions } from '@/lib/dice3d/stage';
import { DiceTable, type DiceTableSettings } from './dice-table';

const SETTINGS: DiceTableSettings = {
  enabled: true,
  motion: true,
  byHand: false,
  color: '#a51f2d',
  finish: 'liso',
};

let ids = 0;
function entryOf(label: string, expression: string, more: Partial<RollEntry> = {}): RollEntry {
  const parsed = parseDice(expression);
  if (!parsed.ok) throw new Error(parsed.error.message);
  const result = rollDice(parsed.value, () => 4);
  const id = `r${++ids}`;
  return {
    id,
    at: Date.now(),
    authorId: 'eu',
    authorName: 'Eu',
    label,
    result,
    secret: false,
    ...more,
  };
}

/** Uma mesa com o palco 3D falso: cada jogada dura 2 s. */
function setUp(settings: Partial<DiceTableSettings> = {}) {
  const stage = {
    lay: vi.fn<DiceStage['lay']>(),
    hold: vi.fn<DiceStage['hold']>(),
    play: vi.fn<DiceStage['play']>(() => new Promise((done) => setTimeout(done, 2000))),
    setAccent: vi.fn<DiceStage['setAccent']>(),
    dispose: vi.fn<DiceStage['dispose']>(),
  };
  let hand: DiceStageOptions | undefined;
  const roll = vi.fn((input: { label: string; expression: string; secret?: boolean }) => {
    const entry = entryOf(input.label, input.expression, { secret: input.secret === true });
    table.receive(entry, true);
    return Promise.resolve(ok(entry));
  });
  const table = new DiceTable({ roll });
  table.configure({ ...SETTINGS, ...settings });
  table.attach({
    canvas: document.createElement('canvas'),
    accent: () => '#d9a83f',
    load: (_, options) => {
      hand = options;
      return Promise.resolve(stage);
    },
  });
  const labels = () => table.snapshot().results.map((entry) => entry.label);
  return { table, stage, roll, labels, hand: () => hand as DiceStageOptions };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('mesa de dados', () => {
  it('a rolagem abre a mesa, o resultado sai quando os dados param, e ela fecha sozinha', async () => {
    const { table, stage, labels } = setUp();
    table.receive(entryOf('Furtividade', '1d20+5'), true);
    await wait(100);
    expect(table.snapshot()).toMatchObject({ open: true, phase: 'rolando', results: [] });
    expect(stage.play.mock.calls[0]?.[0]).toMatchObject([{ shape: 'd20', face: 4 }]);
    await wait(2000);
    expect(table.snapshot().phase).toBe('parada');
    expect(labels()).toEqual(['Furtividade']);
    await wait(6000);
    expect(table.snapshot().open).toBe(false);
  });

  it('com alguém mexendo, não fecha sozinha', async () => {
    const { table } = setUp();
    table.receive(entryOf('Furtividade', '1d20'), true);
    await wait(2100);
    table.keep();
    await wait(60_000);
    expect(table.snapshot().open).toBe(true);
  });

  it('ataque e dano caem um depois do outro, e os dois resultados ficam', async () => {
    const { table, stage, labels } = setUp();
    table.receive(entryOf('Espada: ataque', '1d20+5'), true);
    table.receive(entryOf('Espada: dano', '1d8+3'), true);
    await wait(2100);
    expect(labels()).toEqual(['Espada: ataque']);
    await wait(3000);
    expect(stage.play).toHaveBeenCalledTimes(2);
    expect(labels()).toEqual(['Espada: dano', 'Espada: ataque']);
    // Um lance novo, depois, começa com a mesa limpa.
    table.receive(entryOf('Percepção', '1d20'), true);
    await wait(2100);
    expect(labels()).toEqual(['Percepção']);
  });

  it('rolagem livre: os dados postos um a um são rolados pela sessão', async () => {
    const { table, roll } = setUp();
    table.open();
    for (const shape of ['d20', 'd6', 'd20'] as const) table.add(shape);
    expect(table.snapshot().table).toMatchObject({ text: '2d20 + d6', range: { min: 3, max: 46 } });
    void table.roll();
    await wait(2100);
    expect(roll).toHaveBeenCalledWith(expect.objectContaining({ expression: '2d20 + 1d6' }));
    // Depois de rolar, dá para pôr mais um no mesmo conjunto.
    table.add('d4');
    expect(table.snapshot().table?.text).toBe('2d20 + d6 + d4');
  });

  it('a força da mão vai para a jogada, e o resultado vem da sessão', async () => {
    const { table, stage, roll, hand } = setUp();
    table.open();
    table.add('d20');
    await wait(10);
    hand().onGrab();
    expect(table.snapshot().phase).toBe('na-mao');
    hand().onThrow({ x: 12, z: -7 });
    await wait(2100);
    expect(roll).toHaveBeenCalledTimes(1);
    expect(stage.play.mock.calls[0]?.[2]).toMatchObject({ speed: { x: 12, z: -7 } });
  });

  it('"Jogar com a mão": a rolagem da ficha espera a pessoa jogar', async () => {
    const { table, stage, hand } = setUp({ byHand: true });
    const asked = table.askThrow({ label: 'Furtividade', expression: '2d20kh1+5' });
    await wait(10);
    expect(table.snapshot()).toMatchObject({ open: true, phase: 'esperando' });
    expect(stage.hold.mock.calls[0]?.[0]).toHaveLength(2);
    hand().onThrow({ x: 20, z: 0 });
    await expect(asked).resolves.toBe(true);
  });

  it('fechar ou limpar a mesa desiste da rolagem que esperava', async () => {
    const { table } = setUp({ byHand: true });
    const first = table.askThrow({ label: 'Furtividade', expression: '1d20' });
    await wait(10);
    table.close();
    await expect(first).resolves.toBe(false);
    const second = table.askThrow({ label: 'Percepção', expression: '1d20' });
    await wait(10);
    table.clear();
    await expect(second).resolves.toBe(false);
  });

  it('sem a preferência, ou sem dado que dê para mostrar, a ficha rola na hora', async () => {
    await expect(setUp().table.askThrow({ label: 'A', expression: '1d20' })).resolves.toBe(true);
    const { table } = setUp({ byHand: true });
    await expect(table.askThrow({ label: 'A', expression: '1d3' })).resolves.toBe(true);
    expect(table.snapshot().open).toBe(false);
  });

  it('a rolagem de outra pessoa não abre a mesa nem tira os dados postos nela', async () => {
    const { table, stage, labels } = setUp();
    const ana = { authorId: 'ana', authorName: 'Ana', diceColor: '#1d4ed8' };
    table.receive(entryOf('Furtividade', '1d20', ana), false);
    expect(table.snapshot().open).toBe(false);
    expect(labels()).toEqual(['Furtividade']);
    await wait(7000);
    expect(labels()).toEqual([]);

    table.open();
    table.add('d6');
    table.receive(entryOf('Percepção', '1d20', ana), false);
    await wait(10);
    expect(stage.play).not.toHaveBeenCalled();
    expect(labels()).toEqual(['Percepção']);

    // Com a mesa livre, cai nela, na cor de quem rolou, e não dá para repetir por ela.
    table.clear();
    table.receive(entryOf('Atletismo', '1d20', ana), false);
    await wait(2100);
    expect(stage.play.mock.calls[0]?.[1]).toEqual({ color: '#1d4ed8', finish: 'liso' });
    expect(table.snapshot().table?.again).toBeUndefined();
  });

  it('a própria rolagem lacrada, ao ser revelada, não cai de novo', async () => {
    const { table, stage } = setUp();
    const entry = entryOf('Furtividade', '1d20', { sealed: 'lacrada' });
    table.receive(entry, true);
    await wait(9000);
    table.receive({ ...entry, sealed: 'revelada' }, true);
    await wait(10);
    expect(stage.play).toHaveBeenCalledTimes(1);
    expect(table.snapshot()).toMatchObject({ open: false, results: [{ sealed: 'revelada' }] });
  });

  it('repetir uma rolagem secreta continua secreta', async () => {
    const { table, roll } = setUp();
    table.receive(entryOf('Armadilha', '1d20', { secret: true }), true);
    await wait(2100);
    void table.roll();
    await wait(10);
    expect(roll).toHaveBeenCalledWith(expect.objectContaining({ secret: true }));
  });
});
