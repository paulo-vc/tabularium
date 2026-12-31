import { EMPTY_SHIP, type Ship } from '@tabula/domain';
import { describe, expect, it } from 'vitest';
import {
  boonOfAlly,
  campChange,
  chargeBand,
  freeService,
  giveHelp,
  helperSays,
  NEW_HELPER,
  placeForHelper,
  readBand,
  removeHelper,
  saveHelper,
  setBand,
  setStock,
  stockName,
  whyNot,
  type Helper,
} from './band';
import { readCharacter } from './character';
import { endCombat, type Character } from './rules';

let now = 0;
const actor = (id = 'ana') => ({ id, gm: false, now: (now += 1), entryId: `linha-${now}` });
const helper = (changes: Partial<Helper>): Helper => ({
  ...NEW_HELPER,
  id: 'h',
  name: 'Walter',
  ...changes,
});
const person = (changes: Partial<Character> = {}): Character => ({
  ...readCharacter({}),
  ...changes,
});
const camp = (ship: Ship = EMPTY_SHIP) => campChange(ship, actor());
const id = () => 'novo';

describe('o bando', () => {
  it('nasce vazio, e cabe mais em cada estoque a cada nível', () => {
    expect(readBand(EMPTY_SHIP)).toMatchObject({ level: 1, room: 5, money: 0, phase: 0 });
    const third = setBand({ nivel: 3 })(EMPTY_SHIP, actor());
    expect(readBand(third).room).toBe(15);
    expect([0, 4, 7, 8, 10].map((amount) => stockName(amount, 15))).toEqual([
      'Vazio',
      'Baixo',
      'Médio',
      'Médio',
      'Alto',
    ]);
  });

  it('cada pessoa usa um serviço por fase, e a fase nova devolve', () => {
    const doctor = helper({ boon: 'vida', amount: 2 });
    expect(whyNot(doctor, readBand(EMPTY_SHIP), person(), '')).toBe('Só na Fase de Bando');
    let ship = saveHelper(doctor)(camp(), actor());
    ship = {
      ...ship,
      mates: [{ id: 'ana', at: 1, name: 'Rosa', role: '', spirit: 0, posts: [] }],
    };
    ship = chargeBand(doctor)(ship, actor());
    expect(readBand(ship).mates[0]?.used).toBe('Walter');
    expect(readBand(freeService('ana')(ship, actor())).mates[0]?.used).toBe('');
    ship = camp(camp(ship));
    expect(readBand(ship)).toMatchObject({ phase: 2, resting: true, mates: [{ used: '' }] });
  });

  it('o médico cobra um unguento da mochila e recupera Vida', () => {
    const doctor = helper({ boon: 'vida', amount: 2, cost: 'item', fee: 'unguento' });
    const hurt = person({ lost: 3 });
    expect(whyNot(doctor, readBand(camp()), hurt, '')).toBe('Falta unguento na mochila');
    hurt.items.push({ id: 'u', name: 'Unguento', slots: 1 });
    expect(whyNot(doctor, readBand(camp()), hurt, '')).toBe('');
    giveHelp(doctor, hurt, id);
    expect(hurt).toMatchObject({ lost: 1, items: [] });
  });

  it('a dinamite custa réis e vai para a mochila', () => {
    const bomber = helper({ boon: 'item', gift: 'Banana de dinamite', cost: 'reis', price: 10 });
    expect(helperSays(bomber)).toBe('Dá Banana de dinamite; custa 10 réis');
    const poor = person({ money: 5 });
    expect(whyNot(bomber, readBand(camp()), poor, '')).toBe('Falta dinheiro no bolso');
    const buyer = person();
    giveHelp(bomber, buyer, id);
    expect(buyer).toMatchObject({ money: 190, items: [{ name: 'Banana de dinamite' }] });
  });

  it('a ação da cozinheira acaba com o combate; a melhoria que vale sempre fica', () => {
    const one = person();
    giveHelp(helper({ boon: 'acao' }), one, id);
    const canary = helper({ id: 'c', boon: 'soma', gives: 'arma-rf', amount: 2, always: true });
    giveHelp(canary, one, id);
    expect(one.allies).toHaveLength(2);
    endCombat(one);
    expect(one.allies).toMatchObject([{ id: 'bando-c', gives: 'arma-rf', amount: 2 }]);
  });

  it('usar o estoque o baixa, e quem sai deixa o lugar', () => {
    const cook = helper({ boon: 'acao', cost: 'alimentos' });
    let ship = saveHelper(cook)(setStock('alimentos', 1)(camp(), actor()), actor());
    ship = chargeBand(cook)(ship, actor());
    expect(readBand(ship).stocks.alimentos).toBe(0);
    expect(whyNot(cook, readBand(ship), person(), '')).toBe('Falta alimentos no estoque');
    ship = removeHelper('h')(ship, actor());
    expect(readBand(ship).helpers).toEqual([]);
    expect(placeForHelper(ship, id)).toBe('h');
  });

  it('o bônus escrito na ficha do NPC vira a ajuda dele', () => {
    expect(boonOfAlly('+1 em Medicina enquanto estiver junto.')).toEqual({
      boon: 'soma',
      gives: 'a1',
      amount: 1,
    });
    expect(boonOfAlly('Conhece um atalho.')).toEqual({ boon: 'livre' });
  });
});
