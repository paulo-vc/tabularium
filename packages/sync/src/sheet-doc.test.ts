import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { deepEqual, META, NOTES, readSheet, reconcile, VALUES } from './sheet-doc';
import { newSheet, withValue } from './test-helpers';

describe('reconcile/readSheet', () => {
  it('ida e volta: a ficha lida é a escrita', () => {
    const doc = new Y.Doc();
    const sheet = withValue(newSheet('s1', 'u1'), 'itens', [
      { id: 'i1', values: { nome: 'Corda' } },
    ]);
    reconcile(doc, sheet);
    expect(readSheet(doc)).toEqual({
      id: 's1',
      name: 'Ficha s1',
      ownerId: 'u1',
      templateRef: sheet.templateRef,
      values: sheet.values,
      bonuses: [],
      notes: [],
      invalidValues: 0,
    });
  });

  it('o retrato vai junto, sai quando é removido, e um inválido é ignorado', () => {
    const doc = new Y.Doc();
    const portrait = {
      src: 'data:image/webp;base64,UklGRgEAAABXRUJQVlA4IA==',
      width: 300,
      height: 384,
    };
    const sheet = { ...newSheet('s1', 'u1'), portrait };
    reconcile(doc, sheet);
    expect(readSheet(doc)?.portrait).toEqual(portrait);

    reconcile(doc, newSheet('s1', 'u1'));
    expect(readSheet(doc)?.portrait).toBeUndefined();

    // Vindo de outro participante: um "retrato" SVG some, e a ficha continua valendo.
    doc.getMap(META).set('portrait', { ...portrait, src: 'data:image/svg+xml;base64,PHN2Zz4=' });
    expect(readSheet(doc)).toMatchObject({ id: 's1', name: 'Ficha s1' });
    expect(readSheet(doc)?.portrait).toBeUndefined();
  });

  it('só as anotações mostradas ao Mestre entram no documento', () => {
    const doc = new Y.Doc();
    const note = (id: string, shared: boolean) => ({
      id,
      title: id,
      body: `texto ${id}`,
      shared,
      createdAt: 1,
      updatedAt: 1,
    });
    const sheet = newSheet('s1', 'u1');
    reconcile(doc, { ...sheet, notes: [note('privada', false), note('pista', true)] });
    expect(readSheet(doc)?.notes).toEqual([note('pista', true)]);
    expect(new TextDecoder().decode(Y.encodeStateAsUpdate(doc))).not.toContain('privada');

    reconcile(doc, { ...sheet, notes: [note('privada', false), note('pista', false)] });
    expect(doc.getMap(NOTES).size).toBe(0);

    // Vindo de outro participante: o que não é uma anotação mostrada é ignorado.
    doc.getMap(NOTES).set('a', note('a', false));
    doc.getMap(NOTES).set('b', note('outro-id', true));
    doc.getMap(NOTES).set('c', { id: 'c' });
    expect(readSheet(doc)?.notes).toEqual([]);
  });

  it('escreve só a diferença (nenhuma atualização quando nada mudou)', () => {
    const doc = new Y.Doc();
    const sheet = newSheet('s1', 'u1');
    reconcile(doc, sheet);
    let updates = 0;
    doc.on('update', () => updates++);

    reconcile(doc, JSON.parse(JSON.stringify(sheet))); // mesmo conteúdo, outros objetos
    expect(updates).toBe(0);

    reconcile(doc, withValue(sheet, 'forca', 18));
    expect(updates).toBe(1);
    expect(doc.getMap(VALUES).get('forca')).toBe(18);
  });

  it('remove campos que deixaram de existir na ficha', () => {
    const doc = new Y.Doc();
    const sheet = newSheet('s1', 'u1');
    reconcile(doc, sheet);
    const { forca: _removed, ...rest } = sheet.values;
    reconcile(doc, { ...sheet, values: rest });
    expect(readSheet(doc)?.values).not.toHaveProperty('forca');
  });

  it('descarta valores inválidos vindos da rede e conta quantos', () => {
    const doc = new Y.Doc();
    reconcile(doc, newSheet('s1', 'u1'));
    const values = doc.getMap(VALUES);
    values.set('forca', Number.NaN);
    values.set('chave inválida!', 1);
    values.set('obj', { qualquer: 'coisa' });
    const snapshot = readSheet(doc);
    expect(snapshot?.invalidValues).toBe(3);
    expect(snapshot?.values).not.toHaveProperty('forca');
  });

  it('documento sem metadados válidos não é uma ficha', () => {
    const doc = new Y.Doc();
    doc.getMap('meta').set('id', 'ok');
    expect(readSheet(doc)).toBeNull();
  });

  it('deepEqual ignora a ordem das chaves e compara listas', () => {
    expect(deepEqual({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(deepEqual([1, 2], [2, 1])).toBe(false);
    expect(deepEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(deepEqual([], {})).toBe(false);
  });
});
