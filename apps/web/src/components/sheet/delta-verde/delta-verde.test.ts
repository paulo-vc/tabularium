import {
  doTexto,
  emTexto,
  fichaNova,
  leArquivo,
  leMesa,
  NADA_CRIADO,
  type Mesa,
} from '@tabula/delta-verde';
import {
  compileTemplate,
  createSheet,
  TrackerSchema,
  type SheetValues,
  type SystemTemplate,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import template from '../../../../../../packages/templates/community/delta-verde.json';
import { SHEET_FIELDS } from '../saved-sheet';
import { SheetMemory } from './memory';
import { changesOf } from './saving';
import { followTracker, trackerOf } from './turn-order';

const compiled = (() => {
  const result = compileTemplate(template as SystemTemplate);
  if (!result.ok) throw new Error(result.error.map((issue) => issue.message).join('\n'));
  return result.value;
})();
const EPOCA = 'Operação atual';
const blank = createSheet(compiled, { id: 's', name: 'Rute', ownerId: 'u', now: 0 }).values;
const rute = { ...fichaNova('hoje'), nome: 'Rute', prof: 'Agente federal', pv: 9, qd: [] };
const saved = { ...blank, ...changesOf(rute, NADA_CRIADO) } as SheetValues;

describe('a folha guardada nos campos do sistema', () => {
  it('todo campo que a folha grava existe no sistema', () => {
    const ids = compiled.template.fields.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(Object.keys(changesOf(rute, NADA_CRIADO) ?? {})));
    expect(ids).toEqual(expect.arrayContaining(SHEET_FIELDS));
  });

  it('volta igual do texto, e os números comuns acompanham', () => {
    expect(new SheetMemory().read(saved, '')?.ficha).toEqual({ ...rute, img: '' });
    expect(saved).toMatchObject({ profissao: 'Agente federal', epoca: EPOCA, pv: { current: 9 } });
  });

  it('ficha em branco: sem folha ainda', () => {
    expect(new SheetMemory().read(blank, '')).toBeNull();
  });

  it('a Vida mudada pelo Mestre nos campos comuns vale na folha', () => {
    const hurt = { ...saved, pv: { current: 3, max: 10 } };
    expect(new SheetMemory().read(hurt, '')?.ficha.pv).toBe(3);
  });

  it('um texto que chegou pela metade não apaga a folha que já estava aberta', () => {
    const memory = new SheetMemory();
    const open = memory.read(saved, '');
    expect(memory.read({ ...saved, folha: '{"app":' }, '')).toBe(open);
  });

  it('não aceita uma ficha que não cabe', () => {
    const photo = 'x'.repeat(400_000);
    expect(changesOf({ ...rute, tm: { fi: `data:${photo}` } }, NADA_CRIADO)).toBeNull();
  });

  it('leva junto a época criada pela pessoa', () => {
    const era = {
      k: 'e1',
      n: 'Marte',
      vida: [],
      nm: [],
      nf: [],
      sn: [],
      emp: [],
      mis: [],
    };
    const made = leArquivo(
      JSON.stringify({
        app: 'dossie',
        fichas: [{ sis: 'dossie', nome: 'A' }],
        mesa: { op: [era] },
      }),
    )?.criado;
    const text = emTexto({ ...rute, amb: 'e1' }, made ?? NADA_CRIADO);
    expect(doTexto(text, '')?.mesa.op.map(({ n }) => n)).toEqual(['Marte']);
  });

  it('recusa um arquivo de outra coisa', () => {
    expect(leArquivo('{"app":"segunda-ordem","fichas":[{"t":"a"}]}')).toBeNull();
    expect(leArquivo('não é json')).toBeNull();
  });
});

describe('a ordem que os jogadores veem', () => {
  const beast = (template.bestiary ?? [])[0];
  const table: Mesa = leMesa({
    rod: 1,
    vez: 0,
    vis: true,
    ps: [
      { id: 'a', n: 'Rute', pv: 9, des: 12, ficha: 'sheet-1' },
      { id: 'b', n: beast?.name, pv: 13, des: 13 },
    ],
  });
  const sheets = [{ id: 'sheet-1', f: rute }];
  const seats = [{ sheetId: 'sheet-1', userId: 'ana' }];

  it('age antes quem tem mais DES, e a do jogador é dele', () => {
    const tracker = trackerOf(table, sheets, seats);
    expect(TrackerSchema.safeParse(tracker).success).toBe(true);
    expect(tracker).toMatchObject({
      phase: 'combate',
      activeId: 'b',
      combatants: [
        { id: 'b', kind: 'npc', hp: { value: 13 } },
        { id: 'sheet-1', kind: 'jogador', userId: 'ana', name: 'Rute' },
      ],
    });
  });

  it('por teste de DES, a ordem segue o nível de sucesso', () => {
    const rolled: Mesa = {
      ...table,
      ini: 'teste',
      ps: table.ps.map((one) => ({ ...one, tirou: one.ficha ? 1 : 100 })),
    };
    const tracker = trackerOf(rolled, sheets, seats);
    expect(TrackerSchema.safeParse(tracker).success).toBe(true);
    expect(tracker?.combatants.map(({ name, initiative }) => [name, initiative])).toEqual([
      ['Rute (extremo)', 2],
      [expect.stringContaining('(falha crítica)'), 1],
    ]);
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
