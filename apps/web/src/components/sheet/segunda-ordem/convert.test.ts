import {
  compileTemplate,
  CreatureSchema,
  FieldValueSchema,
  type SystemTemplate,
} from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import characters from '../../../../../../packages/templates/community/segunda-ordem-personagens.json';
import system from '../../../../../../packages/templates/community/segunda-ordem.json';
import { convertCharacter, convertCreature, readMarks, readSegundaOrdem } from './convert';

const template = system as SystemTemplate;

const HEMOFORO = {
  t: 'c',
  nome: 'Hemóforo',
  nv: 1,
  gr: 1,
  cat: 'Criatura',
  ele: 'Hemogeia',
  at: { f: 8, m: 4, e: 6 },
  per: { atle: 6, luta: 6, furt: 6, perc: 6 },
  pvM: 20,
  ac: [{ id: 'a', n: 'Garra Pulsante', t: 'luta', x: 'Dano *RA+2*, corte.', f: 'c' }],
  hab: [{ id: 'b', n: 'Sede', x: 'Recupera *2 PV*.', t: 'Passiva' }],
  enn: 'Ponto fraco',
  en: '*Fogo*.',
};

describe('marcas do texto', () => {
  it('troca dados, espaços de Ímpeto e PD', () => {
    expect(readMarks('{i} somar +[4] em um *teste*.')).toBe('1 espaço: somar +d4 em um teste.');
    expect(readMarks('{i}{i}{i} para subir')).toBe('3 espaços para subir');
    expect(readMarks('gaste *2* {p} e role [4][4]', true)).toBe('gaste **2** PD e role 2d4');
    expect(readMarks('[4][6]')).toBe('d4+d6');
  });
});

describe('criatura', () => {
  it('vira a do bestiário, com o dano nas notas', () => {
    const creature = convertCreature(HEMOFORO);
    expect(CreatureSchema.safeParse(creature).success).toBe(true);
    expect(creature).toMatchObject({
      id: 'hemoforo',
      kind: 'Criatura de Hemogeia, nível 1',
      hp: 20,
      initiative: '0',
    });
    expect(creature.attacks).toEqual([
      {
        id: 'h1',
        name: 'Garra Pulsante',
        roll: '1d6+1d8',
        notes: 'Corpo a corpo, Luta. Dano RA+2, corte.',
      },
      { id: 'h2', name: 'Sede', type: 'passiva', notes: 'Recupera 2 PV.' },
    ]);
    expect(creature.text).toContain('## Ponto fraco\n**Fogo**.');
    expect(creature.attacks[0]).toEqual(template.bestiary?.[0]?.attacks[0]);
  });

  it('o que não cabe como habilidade fica nas notas', () => {
    const many = Array.from({ length: 24 }, (_, i) => ({ n: `H${i}`, x: 'a' }));
    const creature = convertCreature({ ...HEMOFORO, hab: many });
    expect(creature.attacks).toHaveLength(24);
    expect(creature.text).toContain('## Mais habilidades\n**H23.** a');
  });

  it('um arquivo estragado não quebra', () => {
    for (const bad of [null, 3, [], { at: 'x', ac: 'y', pvM: 'z', hab: [null] }]) {
      expect(CreatureSchema.safeParse(convertCreature(bad)).success).toBe(true);
      expect(convertCharacter(bad).name).toBe('Sem nome');
    }
  });
});

describe('personagem', () => {
  const compiled = compileTemplate(template);
  const fields = new Map(template.fields.map((field) => [field.id, field]));

  it('os 18 dos playtests cabem no sistema', () => {
    expect(compiled.ok).toBe(true);
    const file = readSegundaOrdem(JSON.stringify(characters));
    expect(file?.characters).toHaveLength(18);
    expect(file?.creatures).toHaveLength(0);
    for (const { name, values } of (file?.characters ?? []).map(convertCharacter)) {
      for (const [id, value] of Object.entries(values)) {
        const field = fields.get(id);
        expect(field, `${name}: ${id}`).toBeDefined();
        expect(FieldValueSchema.safeParse(value).success, `${name}: ${id}`).toBe(true);
        if (field?.type === 'select') {
          expect(field.options.map((option) => option.value)).toContain(value);
        }
        if (field?.type === 'list' && Array.isArray(value)) {
          const known = field.itemFields.map((item) => item.id);
          for (const item of value) {
            if (typeof item === 'object')
              expect(known).toEqual(expect.arrayContaining(Object.keys(item.values)));
          }
        }
      }
      expect(JSON.stringify(values)).not.toMatch(/\{[ip]\}|\[\d+\]/);
    }
  });

  it('a arma vira ataque com o teste certo e o dano em RA', () => {
    const { values } = convertCharacter({
      nome: 'A',
      at: { f: 10, m: 6, e: 6 },
      per: { luta: 6, pont: 8 },
      it: [
        { n: 'Espada', e: 1, x: 'arma corpo a corpo, dano RA+3, corte' },
        { n: 'Arco', e: 2, x: 'arma à distância, dano RA+1' },
        { n: 'Corda', e: 1, x: '' },
      ],
    });
    expect(values.ataques).toMatchObject([
      { values: { nome: 'Espada', teste: '1d6+1d10', dano: 'RA+3' } },
      { values: { nome: 'Arco', teste: '1d8+1d10', dano: 'RA+1' } },
    ]);
    expect(values.itens).toHaveLength(3);
  });

  it('perícia com outro nome ou atributo entra na lista das próprias', () => {
    const { values } = convertCharacter({
      nome: 'A',
      at: { f: 6, m: 10, e: 8 },
      per: { luta: 6 },
      atp: { luta: 'm' },
      px: [{ id: 'q', n: 'Aptidão (Exatas)', a: 'm', d: 8 }],
    });
    expect(values.pericias_extras).toMatchObject([
      { values: { nome: 'Aptidão (Exatas)', teste: '1d8+1d10' } },
      { values: { nome: 'Luta', teste: '1d6+1d10' } },
    ]);
  });
});

it('outro arquivo não é da ficha avulsa', () => {
  expect(readSegundaOrdem('{"kind":"tabula/sheet"}')).toBeNull();
  expect(readSegundaOrdem('"app":"segunda-ordem"')).toBeNull();
});

it('um grupo sem o nome da página é reconhecido pelos atributos e pelas perícias', () => {
  const person = { t: 'a', nome: 'Rin', at: { f: 6, m: 6, e: 6 }, per: {} };
  expect(readSegundaOrdem(JSON.stringify({ fichas: [person] }))?.characters).toHaveLength(1);
  expect(readSegundaOrdem(JSON.stringify({ fichas: [HEMOFORO] }))?.creatures).toHaveLength(1);
  expect(readSegundaOrdem('{"fichas":[]}')).toBeNull();
  expect(readSegundaOrdem('{"fichas":[{"nome":"Outra coisa"}]}')).toBeNull();
});
