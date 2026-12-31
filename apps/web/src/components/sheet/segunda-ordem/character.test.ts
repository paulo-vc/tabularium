import { compileTemplate, type SheetValues, type SystemTemplate } from '@tabula/domain';
import type { Ficha } from '@tabula/segunda-ordem';
import { describe, expect, it } from 'vitest';
import segundaOrdem from '../../../../../../packages/templates/community/segunda-ordem.json';
import { changesFrom, SHEET_FIELDS, savedSheet, splitSheet } from '../saved-sheet';
import { fromFields } from './character';
import { SheetMemory } from './memory';

const compiled = compileTemplate(segundaOrdem as unknown as SystemTemplate);
if (!compiled.ok) throw new Error('sistema inválido');
const system = compiled.value;

describe('a folha nos campos', () => {
  it('divide e junta sem perder nada, nem um emoji na emenda', () => {
    const text = `${'a'.repeat(9_999)}😀${'b'.repeat(15_000)}`;
    const parts = splitSheet(text);
    expect(savedSheet(parts)).toBe(text);
    expect(Object.values(parts).every((part) => String(part).length <= 10_000)).toBe(true);
  });

  it('todos os campos existem no sistema', () => {
    const ids = new Set(system.template.fields.map((field) => field.id));
    expect(SHEET_FIELDS.filter((id) => !ids.has(id))).toEqual([]);
  });

  it('só manda o que mudou', () => {
    expect(changesFrom({ folha: 'a' }, { folha: 'a', folha_2: '', nivel: 3 })).toEqual([
      ['nivel', 3],
    ]);
  });
});

it('uma ficha em branco não vira folha; uma preenchida nos campos comuns vira', () => {
  expect(fromFields(system, {}, 'Bia')).toBeNull();
  expect(fromFields(system, { fisico: 'd8', pv: { current: 3, max: 9 } }, 'Bia')).toMatchObject({
    nome: 'Bia',
    at: { f: 8 },
    pv: 3,
    pvM: 9,
  });
});

describe('a folha na tela', () => {
  const sheet = (extra: Partial<Ficha>) =>
    ({ t: 'a', nome: 'Bia', pv: 0, img: { u: '', w: 1, h: 1 }, ...extra }) as Ficha;
  const memory = () =>
    new SheetMemory({
      doTexto: (text, portrait, vitals) =>
        text.endsWith('}') ? sheet({ ...vitals, img: { u: portrait, w: 1, h: 1 } }) : null,
      leFicha: (raw) => (raw ? sheet({ nome: 'Dos campos' }) : null),
    });
  const values = (text: string, pv: number): SheetValues => ({
    folha: text,
    pv: { current: pv, max: 10 },
  });

  it('continua o mesmo objeto enquanto nada muda, e acompanha o PV que o Mestre mexeu', () => {
    const kept = memory();
    const first = kept.read(values('{}', 10), 'foto');
    expect(kept.read(values('{}', 10), 'foto')).toBe(first);
    expect(kept.read(values('{}', 4), 'foto')).toMatchObject({ pv: 4, img: { u: 'foto' } });
  });

  it('com os campos chegando um a um, fica a última que deu para ler', () => {
    const kept = memory();
    const first = kept.read(values('{}', 10), '');
    expect(kept.read(values('{"no', 10), '')).toBe(first);
  });

  it('sem folha guardada, monta pelos campos', () => {
    expect(memory().read({}, '', () => ({}))).toMatchObject({ nome: 'Dos campos' });
    expect(memory().read({}, '')).toBeNull();
  });
});
