import { parseDice, rollDice, type SheetValues } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import { libraryOf, NO_HOMEBREW, VIOLENCE, type Homebrew } from './book';
import {
  changesFrom,
  isTooLong,
  readCharacter,
  readHomebrew,
  homebrewText,
  writeCharacter,
  writeHomebrew,
} from './character';
import { bestHand, compare, HANDS, presenceOf } from './duel';
import { ARCHETYPES, checkOf, diceText, isBlank, sheetOf, stow, type Character } from './rules';
import { cardCount } from './card-count';

const BOOK = libraryOf(NO_HOMEBREW);
const person = (changes: Partial<Character> = {}): Character => ({
  ...readCharacter({}),
  ...changes,
});
const own = (id: string) => ({ id: `linha-${id}`, ref: id });
let next = 0;
const newId = () => `novo-${(next += 1)}`;

describe('as contas de Sacramento', () => {
  it('uma ficha em branco começa com 6 de Vida, 1 Ação, 1 Movimento e Defesa 5', () => {
    const blank = person();
    expect(isBlank(blank)).toBe(true);
    expect(sheetOf(blank, BOOK)).toMatchObject({
      level: 1,
      life: 6,
      lifeMax: 6,
      actions: 1,
      moves: 1,
      defense: 5,
    });
  });

  it('os atributos e a cobertura entram na conta', () => {
    const sheet = sheetOf(person({ attributes: [2, 1, 0, 1], cover: 'completa', lost: 3 }), BOOK);
    expect(sheet).toMatchObject({ lifeMax: 8, life: 5, actions: 2, moves: 2, defense: 7 });
  });

  it('a surpresa derruba a Defesa, menos para quem tem Boca na Botija', () => {
    expect(sheetOf(person({ surprised: true }), BOOK).defense).toBe(3);
    expect(sheetOf(person({ surprised: true, abilities: [own('botija')] }), BOOK).defense).toBe(5);
  });

  it('um aliado soma só enquanto está junto', () => {
    const ally = { id: 'z', name: 'Zuza', text: '', gives: 'a3', amount: 1, near: true };
    const guard = { ...ally, id: 'g', gives: 'defesa' };
    const check = (allies: Character['allies']) => {
      const one = person({ allies });
      return checkOf(one, sheetOf(one, BOOK), BOOK, 3);
    };
    expect(check([ally, guard])).toMatchObject({ bonus: 1, why: ['+1 Zuza'] });
    expect(check([{ ...ally, near: false }]).bonus).toBe(0);
    expect(sheetOf(person({ allies: [guard] }), BOOK).defense).toBe(6);
  });

  it('o bônus em fuzil só entra no tiro de fuzil', () => {
    const canary = { id: 'c', name: 'Canário', text: '', gives: 'arma-rf', amount: 2, near: true };
    const one = person({ allies: [canary] });
    const bonus = (id: string) =>
      checkOf(one, sheetOf(one, BOOK), BOOK, VIOLENCE, BOOK.item(id)).bonus;
    expect(bonus('fuzil')).toBe(2);
    expect(bonus('revolver')).toBe(0);
  });

  it('uma habilidade criada soma, e a que parte de uma do livro faz o mesmo que ela', () => {
    const homebrew: Homebrew = {
      ...NO_HOMEBREW,
      abilities: [
        { id: 'x', name: 'Couro grosso', kind: 'Combate', mark: '', text: '', bonus: { vida: 3 } },
        { id: 'y', name: 'Sempre alerta', kind: 'Combate', mark: '', text: '', base: 'botija' },
      ],
    };
    const sheet = sheetOf(
      person({ surprised: true, abilities: [own('x'), own('y')] }),
      libraryOf(homebrew),
    );
    expect(sheet).toMatchObject({ lifeMax: 9, defense: 5 });
  });

  it('os tipos prontos gastam exatamente os pontos do nível 1', () => {
    for (const { attributes, backgrounds, abilities } of ARCHETYPES) {
      const { points } = sheetOf(
        person({
          attributes: [...attributes],
          backgrounds: [...backgrounds],
          abilities: abilities.map(own),
        }),
        BOOK,
      );
      for (const { spent, total } of [points.attributes, points.backgrounds, points.abilities]) {
        expect(spent).toBe(total);
      }
    }
  });

  it('o teste escreve os dados que o app sabe rolar', () => {
    const shooter = person({ backgrounds: [0, 0, 0, 0, 0, 0, 0, 2] });
    const check = checkOf(shooter, sheetOf(shooter, BOOK), BOOK, VIOLENCE);
    expect(diceText(check)).toBe('1d6 + 2');
    for (const text of [diceText(check), '2d6kh1+3']) {
      const parsed = parseDice(text);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(rollDice(parsed.value, () => 1).total).toBeGreaterThan(0);
    }
  });

  it('o Coldre de Sabão puxa uma carta a mais na mesa', () => {
    const save = (changes: Partial<Character>) =>
      writeCharacter(person(changes), BOOK) as SheetValues;
    expect(cardCount(save({}))).toBe(1);
    expect(cardCount(save({ abilities: [{ id: 'x', ref: 'sabao' }] }))).toBe(2);
  });

  it('a compra vai para o lugar certo', () => {
    const now = person();
    const buy = (id: string) => {
      const item = BOOK.item(id);
      if (!item) throw new Error(id);
      stow(now, item, 1, newId);
    };
    buy('revolver');
    expect(now.weapons[0]).toMatchObject({ ref: 'revolver', load: Array(6).fill(true) });
    const lamp = BOOK.items.find(({ name }) => name === 'Lanterna');
    if (lamp) stow(now, lamp, 1, newId);
    expect(now.items.some(({ name }) => name === 'Lanterna')).toBe(true);
  });
});

describe('o que a ficha grava', () => {
  it('vai e volta igual', () => {
    const full = person({
      concept: 'Ex-soldado',
      attributes: [1, 1, 1, 1],
      backgrounds: [1, 0, 2, 0, 1, 0, 0, 1],
      abilities: [own('gatilho')],
      weapons: [{ id: 'a', ref: 'revolver', load: [true, true, false, false, false, false] }],
      items: [{ id: 'b', name: 'Corda', slots: 1 }],
      hand: ['7♣'],
      sina: 1,
      pain: 2,
      lost: 1,
      allies: [{ id: 'z', name: 'Zuza', text: '', gives: 'a3', amount: 1, near: true }],
      trail: {
        ref: '',
        name: 'A minha',
        motto: '',
        steps: [{ text: 'Voltar', times: 2, done: 1 }],
      },
    });
    const saved = writeCharacter(full, BOOK) as SheetValues;
    expect(isTooLong(saved as never)).toBe(false);
    expect(readCharacter(saved)).toEqual(full);
    expect(changesFrom(saved, writeCharacter(readCharacter(saved), BOOK))).toEqual({});
  });

  it('as criações vão e voltam, e texto estragado vira nenhuma', () => {
    const homebrew: Homebrew = {
      abilities: [
        { id: 'x', name: 'Couro', kind: 'Combate', mark: '', text: 'a', bonus: { vida: 1 } },
      ],
      items: [
        { id: 'y', name: 'Bala de prata', section: 'Da casa', slots: 0.5, price: [5, 9] },
        { id: 'z', name: 'Colete', section: 'Da casa', slots: 1, armor: [1, 3, 0, 1] },
      ],
      trails: [{ id: 't', name: 'Paz', motto: '', steps: [{ text: 'um', times: 1 }] }],
    };
    const saved = writeHomebrew(homebrew) as SheetValues;
    expect(readHomebrew(homebrewText(saved))).toEqual(homebrew);
    expect(readHomebrew('{quebrado')).toEqual({ abilities: [], items: [], trails: [] });
  });
});

describe('as mãos do duelo', () => {
  const name = (cards: string) => HANDS[bestHand(cards.split(' ')).score[0] ?? 0];
  it.each([
    ['2♠ 5♥ 9♦ J♣ K♠ 3♥ 7♦', 'Carta alta'],
    ['2♠ 2♥ 9♦ 9♣ K♠ 3♥ 7♦', 'Dois pares'],
    ['A♠ 2♥ 3♦ 4♣ 5♠ K♥ K♦', 'Sequência'],
    ['A♠ 2♠ 9♠ 4♠ 5♠ K♥ K♦', 'Flush'],
    ['A♠ A♥ A♦ 4♣ 4♠ K♥ K♦', 'Full house'],
    ['10♠ J♠ Q♠ K♠ A♠ 2♥ 2♦', 'Royal flush'],
  ])('%s é %s', (cards, hand) => expect(name(cards)).toBe(hand));

  it('desempata pela carta maior, e o ás baixo perde para o seis', () => {
    const hand = (cards: string) => bestHand(cards.split(' '));
    const table = '2♥ 3♦ 4♣ 5♠ J♦';
    expect(compare(hand(`6♥ 9♦ ${table}`), hand(`A♥ 9♦ ${table}`))).toBeGreaterThan(0);
    expect(compare(hand(`A♥ 9♦ ${table}`), hand(`A♣ 8♦ ${table}`))).toBe(0);
  });

  it('três do mesmo naipe na mão chamam a Presença', () => {
    expect(presenceOf(bestHand('A♥ K♥ Q♥ 9♣ 7♠ 3♦ 2♦'.split(' ')))).toBe('♥');
  });
});
