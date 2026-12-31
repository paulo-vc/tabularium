import type { SheetValues } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { BLANK_CLASS, CLASSES, libraryOf, NO_HOMEBREW, type Homebrew } from './book';
import {
  changesFrom,
  isTooLong,
  readCharacter,
  readHomebrew,
  homebrewText,
  STORED,
  writeCharacter,
  writeHomebrew,
  type Character,
} from './character';
import { gearItem, goldOf, magicItem, pay, priceText, receive, stack } from './items';
import { damage, heal, longRest, mirrorOf, sheetOf, shortRest } from './rules';

const BOOK = libraryOf(NO_HOMEBREW);
const make = (changes: Partial<Character>): Character => ({ ...readCharacter({}), ...changes });
const calc = (changes: Partial<Character>, library = BOOK) => sheetOf(make(changes), library);
const gear = (id: string, more = {}) => {
  const one = BOOK.gearById.get(id);
  if (!one) throw new Error(id);
  return { ...gearItem(one, id), equipped: true, ...more };
};
const magic = (id: string) => {
  const one = BOOK.magicById.get(id);
  if (!one) throw new Error(id);
  return magicItem(one, 'magico', BOOK);
};
const levels = (id: string, count: number) => Array.from({ length: count }, () => id);
const FIGHTER: Partial<Character> = {
  race: 'humano',
  subrace: 'padrao',
  levels: ['guerreiro'],
  base: { for: 15, des: 13, con: 14, int: 8, sab: 12, car: 10 },
};

describe('as contas da ficha', () => {
  it('guerreiro humano de 1º nível: atributos, vida e resistências', () => {
    const sheet = calc(FIGHTER);
    expect(sheet.scores).toMatchObject({ for: 16, des: 14, con: 15 });
    expect(sheet.hpMax).toBe(12);
    expect(sheet.proficiency).toBe(2);
    expect(sheet.saves.for).toEqual({ value: 5, proficient: true });
    expect(sheet.saves.des.proficient).toBe(false);
  });

  it('a armadura e o escudo entram na CA, e a Destreza respeita o limite', () => {
    expect(calc(FIGHTER).ca).toBe(12);
    expect(calc({ ...FIGHTER, items: [gear('chain-mail'), gear('shield')] }).ca).toBe(18);
    expect(calc({ ...FIGHTER, items: [gear('chain-shirt')] }).ca).toBe(15);
    expect(calc({ ...FIGHTER, items: [gear('chain-mail', { magic: 1 })] }).ca).toBe(17);
  });

  it('a arma em uso vira ataque, e o bônus mágico soma no acerto e no dano', () => {
    const { attacks } = calc({ ...FIGHTER, items: [gear('longsword', { magic: 1 })] });
    expect(attacks[0]).toMatchObject({ bonus: 6, damage: '1d8+4' });
  });

  it('defesa sem armadura do bárbaro e do monge', () => {
    const base = { for: 10, des: 14, con: 16, int: 10, sab: 14, car: 10 };
    expect(calc({ base, levels: ['barbaro'] }).ca).toBe(15);
    expect(calc({ base, levels: ['monge'] }).ca).toBe(14);
  });

  it('o mago conjura pela Inteligência, com os espaços da tabela', () => {
    const { casting, slots } = calc({
      levels: levels('mago', 5),
      base: { for: 8, des: 14, con: 12, int: 18, sab: 10, car: 10 },
    });
    expect(casting[0]).toMatchObject({ class: 'mago', dc: 15, attack: 7, max: 9 });
    expect(slots.slice(0, 4)).toEqual([4, 3, 2, 0]);
  });

  it('multiclasse soma os níveis de conjurador, e o bruxo fica à parte', () => {
    const { slots, pact } = calc({
      levels: [...levels('clerigo', 3), ...levels('paladino', 4), ...levels('bruxo', 3)],
    });
    // 3 + 4/2 = 5º nível de conjurador.
    expect(slots.slice(0, 4)).toEqual([4, 3, 2, 0]);
    expect(pact).toEqual({ count: 2, circle: 2 });
  });

  it('toda classe faz a conta do 1º ao 20º nível', () => {
    for (const { id } of CLASSES) {
      for (let level = 1; level <= 20; level++) {
        const sheet = calc({ levels: levels(id, level) });
        expect(sheet.level).toBe(level);
        expect(sheet.hpMax).toBeGreaterThanOrEqual(level);
        expect(sheet.features.length).toBeGreaterThan(0);
        for (const { max } of sheet.resources) expect(max).toBeGreaterThan(0);
      }
    }
  });

  it('o que falta escolher some quando é escolhido', () => {
    const ids = (changes: Partial<Character>) => calc(changes).todo.map(({ id }) => id);
    expect(ids({ levels: ['guerreiro'] })).toContain('raca');
    expect(ids(FIGHTER)).not.toContain('raca');
    expect(ids(FIGHTER)).toContain('pericias:guerreiro');
    expect(ids({ ...FIGHTER, skills: { guerreiro: ['atletismo', 'percepcao'] } })).not.toContain(
      'pericias:guerreiro',
    );
  });
});

describe('vida e descanso', () => {
  it('o dano gasta os temporários antes, e zerar acaba com a concentração', () => {
    const hurt = damage(make({ hp: 10, tempHp: 4, concentration: 'Bênção' }), 10, 7);
    expect(hurt).toMatchObject({ hp: 7, tempHp: 0, concentration: 'Bênção' });
    expect(damage(hurt, 10, 7)).toMatchObject({ hp: 0, concentration: '', deathFailures: 0 });
    expect(damage(hurt, 10, 17).deathFailures).toBe(3);
  });
  it('curar passa do zero, respeita o máximo e apaga os testes contra a morte', () => {
    const down = make({ hp: 0, deathFailures: 2, deathSuccesses: 1 });
    expect(heal(down, 10, 25)).toMatchObject({ hp: 10, deathFailures: 0, deathSuccesses: 0 });
  });
  it('o descanso curto devolve o pacto; o longo, tudo', () => {
    const tired = make({
      levels: levels('bruxo', 4),
      hp: 3,
      pact: 2,
      slots: [1, 0, 0, 0, 0, 0, 0, 0, 0],
      hitDice: { bruxo: 3 },
      exhaustion: 2,
    });
    const sheet = sheetOf(tired, BOOK);
    expect(shortRest(tired, sheet)).toMatchObject({ hp: 3, pact: 0, slots: tired.slots });
    const rested = longRest(tired, sheet, BOOK);
    expect(rested).toMatchObject({ hp: sheet.hpMax, pact: 0, exhaustion: 1 });
    expect(rested.slots.every((used) => used === 0)).toBe(true);
    expect(rested.hitDice.bruxo).toBe(1);
  });
});

describe('o que a ficha guarda', () => {
  it('grava e lê o mesmo personagem', () => {
    const character = make({
      ...FIGHTER,
      hp: 9,
      items: [gear('longsword')],
      spells: [{ id: 'light', class: 'mago' }],
      extras: [{ name: 'Bênção', text: 'Do templo' }],
      conditions: ['caido'],
      boosts: { 'guerreiro:4': { kind: 'atributos', abilities: ['for', 'for'] } },
    });
    const values = writeCharacter(character) as SheetValues;
    expect(readCharacter(values)).toEqual(character);
    expect(changesFrom(values, writeCharacter({ ...character, hp: 5 }))).toEqual({
      pv: { current: 5 },
    });
  });
  it('um texto maior que um campo se divide, e o que não cabe é recusado', () => {
    const with_ = (size: number) =>
      writeCharacter(make({ extras: [{ name: 'Longo', text: '⚔️😀'.repeat(size) }] }));
    const values = with_(4000);
    expect(isTooLong(values)).toBe(false);
    expect(readCharacter(values as SheetValues).extras[0]?.text).toBe('⚔️😀'.repeat(4000));
    expect(isTooLong(with_(4000 * STORED.habilidades))).toBe(true);
  });
  it('um campo estragado não derruba a ficha', () => {
    expect(readCharacter({ construcao: '{"levels":', mochila: '7' })).toEqual(readCharacter({}));
  });
  it('uma subclasse criada vale como as do livro', () => {
    const own: Homebrew = {
      ...NO_HOMEBREW,
      subclasses: [
        {
          id: 'guerreiro/x-1',
          class: 'guerreiro',
          name: 'Cavaleiro Arcano',
          own: true,
          features: [{ level: 3, name: 'Elo com a arma', text: 'Chama a arma.' }],
          casting: { list: 'mago', ability: 'int' },
        },
      ],
    };
    const read = readHomebrew(homebrewText(writeHomebrew(own) as SheetValues));
    expect(read).toEqual(own);
    const sheet = calc(
      { levels: levels('guerreiro', 3), subclasses: { guerreiro: 'guerreiro/x-1' } },
      libraryOf(read),
    );
    expect(sheet.features.map(({ feature }) => feature.name)).toContain('Elo com a arma');
    expect(sheet.casting[0]?.ability).toBe('int');
    expect(sheet.slots[0]).toBe(2);
  });
  it('uma classe criada faz as contas como as do livro', () => {
    const own: Homebrew = {
      ...NO_HOMEBREW,
      classes: [
        {
          ...BLANK_CLASS,
          id: 'x-1',
          name: 'Tecelão de Sangue',
          die: 10,
          main: ['car', 'con'],
          saves: ['con', 'car'],
          proficiencies: ['all-armor', 'simple-weapons'],
          magic: 'metade',
          ability: 'car',
          mode: 'prepara',
          list: 'clerigo',
          features: [{ level: 1, name: 'Pacto rubro', text: 'Bebe a vida.' }],
          resources: [{ name: 'Sangue', amount: 'nivel', rest: 'curto' }],
        },
      ],
    };
    const read = readHomebrew(homebrewText(writeHomebrew(own) as SheetValues));
    expect(read).toEqual(own);
    const book = libraryOf(read);
    const base = { for: 10, des: 10, con: 14, int: 10, sab: 10, car: 16 };
    const sheet = calc({ levels: levels('x-1', 5), base }, book);
    expect(sheet.hpMax).toBe(10 + 2 + 4 * (6 + 2));
    expect(sheet.saves.car).toEqual({ value: 6, proficient: true });
    expect(sheet.armor.has('pesada')).toBe(true);
    // Como o paladino de 5º nível: metade do nível mais Carisma, até o 2º círculo.
    expect(sheet.casting[0]).toMatchObject({ list: 'clerigo', max: 5, top: 2, dc: 14 });
    expect(sheet.slots.slice(0, 3)).toEqual([4, 2, 0]);
    expect(sheet.resources).toContainEqual(expect.objectContaining({ name: 'Sangue', max: 5 }));
    expect(sheet.features.map(({ feature }) => feature.name)).toEqual([
      'Pacto rubro',
      'Conjuração',
    ]);
    // Sem subclasse, a ficha não pede uma.
    expect(sheet.choices.map(({ kind }) => kind)).toEqual(['melhoria']);
    const character = make({ levels: levels('x-1', 5), base });
    expect(mirrorOf(character, sheet, book).classe).toBe('Tecelão de Sangue 5');
  });
  it('uma raça criada dá perícias e resistências', () => {
    const book = libraryOf({
      ...NO_HOMEBREW,
      races: [
        {
          id: 'x-2',
          name: 'Povo do Sal',
          english: '',
          text: '',
          abilities: { con: 2 },
          speed: 10.5,
          languages: ['Comum'],
          traits: [],
          subraces: [],
          skills: ['atletismo'],
          resistances: ['frio'],
          own: true,
        },
      ],
    });
    const sheet = calc({ race: 'x-2', levels: levels('mago', 1) }, book);
    expect(sheet.skills.atletismo?.rank).toBe(1);
    expect(sheet.resistances).toEqual(['frio']);
    expect(sheet.scores.con).toBe(12);
    expect(sheet.speed).toBe(10.5);
  });
  it('os números que o Mestre lê saem das contas', () => {
    const character = make({ ...FIGHTER, items: [gear('chain-mail')] });
    expect(mirrorOf(character, sheetOf(character, BOOK), BOOK)).toMatchObject({
      classe: 'Guerreiro 1',
      raca: 'Humano',
      ca: 16,
      iniciativa: 2,
      pv_max: 12,
      for: 16,
    });
  });
});

describe('dinheiro e mochila', () => {
  const purse = (coins: object) => ({ pl: 0, po: 0, pe: 0, pp: 0, pc: 0, ...coins });
  it('paga com troco, sem perder nem criar moeda', () => {
    expect(pay(purse({ po: 1 }), 0.1)).toEqual(purse({ pp: 9 }));
    expect(pay(purse({ po: 1 }), 1.01)).toBeNull();
    for (const [coins, price] of [
      [{ pl: 1, pp: 3 }, 4.55],
      [{ pe: 3, pc: 7 }, 1.02],
      [{ pl: 2, po: 3, pe: 1, pp: 9, pc: 9 }, 17.38],
    ] as const) {
      const left = pay(purse(coins), price);
      expect(left && goldOf(left)).toBeCloseTo(goldOf(purse(coins)) - price, 5);
    }
    expect(goldOf(receive(purse({}), 7.55))).toBeCloseTo(7.55, 5);
  });
  it('escreve o preço na moeda que cabe', () => {
    expect([15, 0.5, 0.02].map(priceText)).toEqual(['15 PO', '5 PP', '2 PC']);
  });
  it('junta o que é igual, mas não duas armas', () => {
    const items = [{ ...gear('torch'), equipped: false }];
    stack(items, { ...gear('torch'), id: 'outra', equipped: false, count: 4 });
    expect(items.map(({ count }) => count)).toEqual([5]);
    stack(items, { ...gear('dagger'), equipped: false });
    stack(items, { ...gear('dagger'), equipped: false });
    expect(items).toHaveLength(3);
  });
  it('a arma mágica usa a peça comum por baixo e pede sintonia', () => {
    const oathbow = magic('m-oathbow');
    expect(oathbow).toMatchObject({ ref: 'longbow', attunes: true });
    expect(magic('m-ring-of-protection').ref).toBe('m-ring-of-protection');
  });
  it('o anel de proteção só soma com sintonia', () => {
    const ring = { ...magic('m-ring-of-protection'), equipped: true };
    expect(calc({ ...FIGHTER, items: [ring] }).ca).toBe(12);
    expect(calc({ ...FIGHTER, items: [{ ...ring, attuned: true }] }).ca).toBe(13);
  });
});

describe('aliados', () => {
  const ally = (gives: string, near = true) => ({
    id: gives,
    name: 'Lira',
    text: '',
    gives,
    amount: 1,
    near,
  });
  it('quem está junto soma na perícia e nos números; quem está longe, não', () => {
    const alone = calc({});
    const sheet = calc({
      allies: [ally('pericia_medicina'), ally('ca'), ally('iniciativa', false)],
    });
    expect(sheet.skills.medicina?.value).toBe((alone.skills.medicina?.value ?? 0) + 1);
    expect(sheet.skills.religiao?.value).toBe(alone.skills.religiao?.value);
    expect(sheet.ca).toBe(alone.ca + 1);
    expect(sheet.initiative).toBe(alone.initiative);
  });
  it('a ficha guarda e lê os aliados', () => {
    const allies = [{ ...ally('pericia_medicina'), text: 'Cobra em histórias' }];
    const values = writeCharacter(make({ allies })) as SheetValues;
    expect(readCharacter(values).allies).toEqual(allies);
  });
});

it('no nível 20, a magia vai até o 9º círculo', () => {
  for (const id of ['mago', 'bardo', 'clerigo']) {
    const sheet = calc({ levels: Array<string>(20).fill(id) });
    expect(sheet.casting[0]?.top).toBe(9);
  }
});
