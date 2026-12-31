import { emTexto, fichaNova, leMesa, type Ficha, type Mesa } from '@tabula/oblivio';
import {
  compileTemplate,
  createSheet,
  StageActionSchema,
  StageSchema,
  TrackerSchema,
  type SheetValues,
  type SystemTemplate,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import template from '../../../../../../packages/templates/community/oblivio.json';
import { SHEET_FIELDS } from '../saved-sheet';
import { SheetMemory } from './memory';
import { changesOf } from './saving';
import { actionOf, playOf, sceneOf, stageOf } from './stage';
import { followTracker, trackerOf } from './turn-order';

const compiled = (() => {
  const result = compileTemplate(template as SystemTemplate);
  if (!result.ok) throw new Error(result.error.map((issue) => issue.message).join('\n'));
  return result.value;
})();
const blank = createSheet(compiled, { id: 's', name: 'Ísis', ownerId: 'u', now: 0 }).values;
const isis: Ficha = {
  ...fichaNova(),
  nome: 'Ísis',
  papel: 'quem_cuida',
  carne: 3,
  fuga: 2,
  pa: { c: 3, m: 5 },
};
isis.estresse = { ...isis.estresse, torso: { c: 2, m: 8, stage: 0 } };
const saved = { ...blank, ...changesOf(isis) } as SheetValues;

describe('a folha guardada nos campos do sistema', () => {
  it('todo campo que a folha grava existe no sistema', () => {
    const ids = compiled.template.fields.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(Object.keys(changesOf(isis) ?? {})));
    expect(ids).toEqual(expect.arrayContaining(SHEET_FIELDS));
  });

  it('volta igual do texto, e os números comuns acompanham', () => {
    expect(new SheetMemory().read(saved, '')).toEqual(isis);
    expect(saved).toMatchObject({
      papel: 'Quem Cuida',
      prontidao: 2,
      estresse: { current: 2 },
      pa: { current: 3, max: 5 },
    });
  });

  it('ficha em branco: sem folha ainda', () => {
    expect(new SheetMemory().read(blank, '')).toBeNull();
  });

  it('os PA mudados pelo Mestre nos campos comuns valem na folha', () => {
    const spent = { ...saved, pa: { current: 0, max: 5 } };
    expect(new SheetMemory().read(spent, '')?.pa.c).toBe(0);
  });

  it('um texto que chegou pela metade não apaga a folha que já estava aberta', () => {
    const memory = new SheetMemory();
    const open = memory.read(saved, '');
    expect(memory.read({ ...saved, folha: '{"app":' }, '')).toBe(open);
  });

  it('não aceita uma ficha que não cabe', () => {
    const photo = `data:image/jpeg;base64,${'x'.repeat(400_000)}`;
    expect(changesOf({ ...isis, aj: { fun: photo } })).toBeNull();
    expect(emTexto(isis)).toContain('"app":"oblivio"');
  });
});

describe('a ordem que os jogadores veem', () => {
  const table: Mesa = leMesa({
    rod: 1,
    vez: 0,
    vis: true,
    ps: [
      { id: 'b', n: 'Rato Cego', pe: 1, lim: 4, pront: 4 },
      { id: 'a', n: 'Ísis', pront: 2, ficha: 'sheet-1' },
    ],
  });
  const sheets = [{ id: 'sheet-1', f: isis }];
  const seats = [{ sheetId: 'sheet-1', userId: 'ana' }];

  it('segue a fila, e a vez do jogador é dele', () => {
    const tracker = trackerOf(table, sheets, seats);
    expect(TrackerSchema.safeParse(tracker).success).toBe(true);
    expect(tracker).toMatchObject({
      phase: 'combate',
      activeId: 'b',
      combatants: [
        { id: 'b', kind: 'npc', initiative: 2, hp: { value: 3, max: 4 } },
        { id: 'sheet-1', kind: 'jogador', userId: 'ana', name: 'Ísis' },
      ],
    });
  });

  it('nada aparece sem o Mestre mostrar', () => {
    expect(trackerOf({ ...table, vis: false }, sheets, seats)).toBeNull();
  });

  it('a cena acompanha quem terminou a própria vez', () => {
    const tracker = trackerOf(table, sheets, seats);
    if (!tracker) throw new Error('sem ordem');
    expect(followTracker(table, tracker, sheets, seats)).toBe(table);
    expect(
      followTracker(table, { ...tracker, activeId: 'sheet-1', round: 2 }, sheets, seats),
    ).toMatchObject({ vez: 1, rod: 2 });
  });
});

describe('o palco que vai para a mesa', () => {
  const picture = 'data:image/webp;base64,UklGRg';
  const table: Mesa = {
    ...leMesa({
      ps: [
        { id: 'p', n: 'Ísis', ficha: 's', pe: 0, lim: 8, prot: 2, protM: 2, pa: 3, paM: 5 },
        { id: 'r', n: 'Rato', b: 'x-rato-cego', pe: 3, lim: 4, prot: 7, protM: 7, pa: 5, paM: 5 },
      ],
      rod: 2,
      vez: 1,
      fundo: 'tunel',
    }),
    vis: true,
  };
  const sheets = [{ id: 's', f: { ...isis, corpo: picture } }];
  const shown = stageOf(table, sheets, [], [{ sheetId: 's' }]);

  it('leva os números das Personas e só o estado das Ameaças', () => {
    expect(StageSchema.safeParse(shown?.stage).success).toBe(true);
    const [player, rat] = shown?.stage.figures ?? [];
    expect(player).toMatchObject({ side: 0, place: 1, sheetId: 's', stress: { value: 2, max: 8 } });
    expect(rat).toMatchObject({ side: 1, place: 1, condition: 'muito-ferida', open: false });
    expect(JSON.stringify(rat)).not.toMatch(/stress|armor|points|\b7\b/);
    expect([...(shown?.pictures ?? [])]).toEqual([['p', picture]]);
    expect(stageOf({ ...table, vis: false }, sheets, [], [])).toBeNull();
  });

  it('o golpe que espera vai só para quem joga, e volta igual', () => {
    const hit = { id: 'g', de: 'Rato', g: 'Mordida', para: 'p', pe: 4, maz: ['ferida'] };
    const waiting = { ...table, noAr: [hit, { ...hit, id: 'h', para: 'r' }] };
    const view = stageOf(waiting, sheets, [], [{ sheetId: 's' }]);
    expect(StageSchema.safeParse(view?.stage).success).toBe(true);
    expect(view && sceneOf(view.stage, view.pictures).noAr).toEqual([hit]);
    expect(playOf(actionOf({ t: 'receber', golpe: 'g' }))).toEqual({ t: 'receber', golpe: 'g' });
    expect(playOf(actionOf({ t: 'sair' }))).toEqual({ t: 'sair' });
  });

  it('as Habilidades e o jeito de usar o palco vão e voltam iguais', () => {
    const plays = [
      { t: 'ferir', para: 'r', prot: 1, pe: 2, g: 'Aríete', direto: true, ariete: true },
      { t: 'curar', para: ['p', 'r'], pe: 3, g: 'Última Esperança' },
      { t: 'marcar', para: 'r', k: 'nochao', poe: true, g: 'Ponto Fraco' },
      { t: 'proteger', para: 'p', prot: 2, g: 'Feedback Defensivo' },
      { t: 'apoiar', para: 'p', x: 'Age agora', g: 'Instrução Decisiva' },
    ] as const;
    for (const play of plays) {
      const action = StageActionSchema.parse(
        actionOf({ ...play } as Parameters<typeof actionOf>[0]),
      );
      expect(playOf(action)).toEqual(play);
    }
    const manual = stageOf({ ...table, mao: true }, sheets, [], [{ sheetId: 's' }]);
    expect(StageSchema.parse(manual?.stage).manual).toBe(true);
    expect(manual && sceneOf(manual.stage, manual.pictures).mao).toBe(true);
  });

  it('na folha de quem joga, volta a ser a cena', () => {
    if (!shown) throw new Error('sem palco');
    const scene = sceneOf(shown.stage, shown.pictures);
    expect(scene).toMatchObject({ rod: 2, vez: 'r', fundo: 'tunel' });
    expect(scene.quem[0]).toMatchObject({ n: 'Ísis', ficha: 's', corpo: picture, lugar: 1 });
    expect(scene.quem[1]?.estado?.x).toBe('Muito ferida');
    expect(playOf({ kind: 'ferir', to: 'r', armor: 1, damage: 4 })).toEqual({
      t: 'ferir',
      para: 'r',
      prot: 1,
      pe: 4,
    });
  });
});
