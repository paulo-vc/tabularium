import {
  changeVault,
  saveShipItem,
  setShipFields,
  shipItems,
  shipMates,
  shipValues,
  vaultOf,
  type Ship,
  type ShipActor,
} from '@tabula/domain';
import { ALLY_GIVES, type Character } from './rules';

/*
 * O bando da campanha: a base, os estoques, o arsenal e a gente que ajuda na Fase de Bando. Mora no
 * mesmo lugar do navio de One Piece e da nave de Vácuo, que já chega a todos ao vivo.
 */

export const STOCKS = [
  ['alimentos', 'Alimentos'],
  ['provisoes', 'Provisões'],
  ['medicamentos', 'Medicamentos'],
  ['municoes', 'Armas e munições'],
] as const;
export type StockId = (typeof STOCKS)[number][0];
export const LEVEL_MAX = 10;
/** Quanto cabe por nível, até alguém escrever outro número: a conta é da casa. */
const ROOM_BY_LEVEL = 5;
export const PEOPLE_MAX = 30;

export const BOONS = [
  ['livre', 'Só o que está escrito'],
  ['acao', 'Ações no próximo combate'],
  ['movimento', 'Movimentos no próximo combate'],
  ['vida', 'Recupera Vida'],
  ['dor', 'Recupera Dor'],
  ['soma', 'Soma em um número da ficha'],
  ['item', 'Dá um item'],
] as const;
export type Boon = (typeof BOONS)[number][0];
export const COSTS = [
  ['', 'De graça'],
  ['reis', 'Réis de quem usa'],
  ['caixa', 'Réis do bando'],
  ['item', 'Um item da mochila'],
  ...STOCKS.map(([id, name]) => [id, `Estoque: ${name}`] as const),
] as const;
export type Cost = (typeof COSTS)[number][0];

/** Alguém do bando, ou uma melhoria da base. */
export interface Helper {
  id: string;
  name: string;
  role: string;
  text: string;
  boon: Boon;
  amount: number;
  /** Onde soma (`ALLY_GIVES`), quando `boon` é "soma". */
  gives: string;
  /** O item que dá, quando `boon` é "item". */
  gift: string;
  cost: Cost;
  price: number;
  /** O item que cobra, quando `cost` é "item". */
  fee: string;
  /** Vale sempre, sem gastar o serviço da fase. */
  always: boolean;
}
export const NEW_HELPER: Helper = {
  id: '',
  name: '',
  role: '',
  text: '',
  boon: 'livre',
  amount: 1,
  gives: '',
  gift: '',
  cost: '',
  price: 1,
  fee: '',
  always: false,
};

export interface Band {
  name: string;
  place: string;
  level: number;
  /** Quanto cabe em cada estoque. */
  room: number;
  stocks: Record<StockId, number>;
  money: number;
  /** Quantas Fases de Bando já começaram, e se a última ainda corre. */
  phase: number;
  resting: boolean;
  helpers: Helper[];
  arsenal: { id: string; name: string; amount: string }[];
  mates: { id: string; name: string; role: string; used: string }[];
}

const PERSON = 'gente-';
const SERVICE = 'servico-';
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const whole = (value: unknown, max: number, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(max, Math.trunc(value)))
    : fallback;
const oneOf = <T extends string>(list: readonly (readonly [T, string])[], value: unknown) =>
  list.find(([id]) => id === value)?.[0];

function parse(value: unknown): Record<string, unknown> {
  try {
    const found: unknown = JSON.parse(text(value) || '{}');
    return found !== null && typeof found === 'object' ? (found as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
function readHelper(id: string, value: unknown): Helper | null {
  const saved = parse(value);
  if (!text(saved.name)) return null;
  return {
    id,
    name: text(saved.name),
    role: text(saved.role),
    text: text(saved.text),
    boon: oneOf(BOONS, saved.boon) ?? 'livre',
    amount: whole(saved.amount, 9, 1),
    gives: text(saved.gives),
    gift: text(saved.gift),
    cost: oneOf(COSTS, saved.cost) ?? '',
    price: whole(saved.price, 99_999, 1),
    fee: text(saved.fee),
    always: saved.always === true,
  };
}

export function readBand(ship: Ship): Band {
  const values = shipValues(ship);
  const level = Math.max(1, whole(values.bando_nivel, LEVEL_MAX, 1));
  const room = whole(values.bando_espaco, 999) || level * ROOM_BY_LEVEL;
  const phase = whole(values.bando_fase, 99_999);
  const helpers = Object.entries(values).flatMap(([id, value]) =>
    id.startsWith(PERSON) ? (readHelper(id.slice(PERSON.length), value) ?? []) : [],
  );
  return {
    name: text(values.bando_nome),
    place: text(values.bando_lugar),
    level,
    room,
    stocks: Object.fromEntries(
      STOCKS.map(([id]) => [id, whole(values[`bando_${id}`], 999)]),
    ) as Record<StockId, number>,
    money: vaultOf(ship),
    phase,
    resting: values.bando_parado === true,
    helpers,
    arsenal: shipItems(ship).map(({ id, name, amount }) => ({ id, name, amount })),
    mates: shipMates(ship).map(({ id, name, role }) => {
      const service = parse(values[SERVICE + id]);
      const used = service.phase === phase && phase > 0 ? text(service.helper) : '';
      return { id, name, role, used };
    }),
  };
}

/** "Baixo", "Médio" ou "Alto", como na lista do bando. */
export function stockName(amount: number, room: number): string {
  if (amount === 0) return 'Vazio';
  const share = amount / Math.max(1, room);
  return share <= 1 / 3 ? 'Baixo' : share < 2 / 3 ? 'Médio' : 'Alto';
}

type Change = (ship: Ship, actor: ShipActor) => Ship;
export const setBand =
  (changes: { nome?: string; lugar?: string; nivel?: number; espaco?: number }): Change =>
  (ship, actor) =>
    setShipFields(
      ship,
      actor,
      Object.fromEntries(Object.entries(changes).map(([id, value]) => [`bando_${id}`, value])),
    );
export const setStock =
  (id: StockId, amount: number): Change =>
  (ship, actor) =>
    setShipFields(ship, actor, { [`bando_${id}`]: Math.max(0, amount) });
export const saveHelper =
  ({ id, ...helper }: Helper): Change =>
  (ship, actor) =>
    setShipFields(ship, actor, { [PERSON + id]: JSON.stringify(helper) });
/** O lugar de quem saiu fica vazio, para a saída valer em todos os aparelhos. */
export const removeHelper =
  (id: string): Change =>
  (ship, actor) =>
    setShipFields(ship, actor, { [PERSON + id]: '' });
/** Onde guardar alguém novo: no lugar de quem saiu, se há um. */
export const placeForHelper = (ship: Ship, newId: () => string): string =>
  Object.entries(shipValues(ship))
    .find(([id, value]) => id.startsWith(PERSON) && value === '')?.[0]
    .slice(PERSON.length) ?? newId();

/** Monta o acampamento (outra Fase de Bando) ou volta para a estrada. */
export const campChange: Change = (ship, actor) => {
  const { phase, resting } = readBand(ship);
  return setShipFields(ship, actor, {
    bando_parado: !resting,
    ...(!resting && { bando_fase: phase + 1 }),
  });
};
/** Devolve o serviço da fase a quem já usou. */
export const freeService =
  (userId: string): Change =>
  (ship, actor) =>
    setShipFields(ship, actor, { [SERVICE + userId]: '' });

const sameName = (a: string, b: string) => {
  const plain = (one: string) => one.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  return plain(a) !== '' && plain(a) === plain(b);
};

/** Por que não dá para usar agora, ou vazio. */
export function whyNot(helper: Helper, band: Band, character: Character, used: string): string {
  if (!helper.always) {
    if (!band.resting) return 'Só na Fase de Bando';
    if (used) return 'Seu serviço desta fase já foi';
  }
  const { cost, price } = helper;
  if (cost === 'reis' && character.money < price) return 'Falta dinheiro no bolso';
  if (cost === 'caixa' && band.money < price) return 'Falta dinheiro no bando';
  if (cost === 'item' && !character.items.some(({ name }) => sameName(name, helper.fee)))
    return `Falta ${helper.fee || 'o item'} na mochila`;
  const stock = STOCKS.find(([id]) => id === cost);
  if (stock && band.stocks[stock[0]] < price) return `Falta ${stock[1].toLowerCase()} no estoque`;
  return '';
}

/** O que sai do bando quando alguém usa: a conta e o serviço da fase. */
export const chargeBand =
  (helper: Helper): Change =>
  (ship, actor) => {
    const { phase, stocks } = readBand(ship);
    let next = ship;
    if (helper.cost === 'caixa') next = changeVault(next, actor, -helper.price);
    const stock = STOCKS.find(([id]) => id === helper.cost)?.[0];
    return setShipFields(next, actor, {
      ...(stock && { [`bando_${stock}`]: Math.max(0, stocks[stock] - helper.price) }),
      ...(!helper.always && {
        [SERVICE + actor.id]: JSON.stringify({ phase, helper: helper.name }),
      }),
    });
  };

/** O que muda na ficha de quem usa. */
export function giveHelp(helper: Helper, character: Character, newId: () => string) {
  const { boon, amount, cost, price, name } = helper;
  if (cost === 'reis') character.money = Math.max(0, character.money - price);
  if (cost === 'item') {
    const at = character.items.findIndex((item) => sameName(item.name, helper.fee));
    if (at >= 0) character.items.splice(at, 1);
  }
  if (boon === 'vida') character.lost = Math.max(0, character.lost - amount);
  if (boon === 'dor') character.pain = Math.max(0, character.pain - amount);
  if (boon === 'item' && helper.gift)
    character.items.push({
      id: newId(),
      name: amount > 1 ? `${amount}× ${helper.gift}` : helper.gift,
      slots: 1,
    });
  // O que veio de outra fase acaba quando se usa outro serviço.
  const id = `bando-${helper.id}`;
  character.allies = character.allies.filter(
    (ally) => ally.id !== id && (helper.always || ally.until !== 'fase'),
  );
  if (boon === 'acao' || boon === 'movimento' || boon === 'soma')
    character.allies.push({
      id,
      name,
      text: helper.text,
      gives: boon === 'soma' ? helper.gives : boon,
      amount,
      near: true,
      ...(boon === 'soma' ? !helper.always && { until: 'fase' } : { until: 'combate' }),
    });
}

/** Em uma linha, o que faz e o que cobra. */
export function helperSays({ boon, amount, gives, gift, cost, price, fee }: Helper): string {
  const does: Record<Boon, string> = {
    livre: '',
    acao: `+${amount} ${amount > 1 ? 'Ações' : 'Ação'} no próximo combate`,
    movimento: `+${amount} ${amount > 1 ? 'Movimentos' : 'Movimento'} no próximo combate`,
    vida: `Recupera ${amount} de Vida`,
    dor: `Recupera ${amount} de Dor`,
    soma: `+${amount} em ${ALLY_GIVES.find(([id]) => id === gives)?.[1] ?? 'nada'}`,
    item: `Dá ${amount > 1 ? `${amount}× ` : ''}${gift || 'um item'}`,
  };
  const stock = STOCKS.find(([id]) => id === cost)?.[1].toLowerCase();
  const costs =
    cost === ''
      ? ''
      : cost === 'item'
        ? `custa 1 ${fee || 'item'}`
        : stock
          ? `custa ${price} de ${stock}`
          : `custa ${price} réis${cost === 'caixa' ? ' do bando' : ''}`;
  return [does[boon], costs].filter(Boolean).join('; ');
}

/** O bônus escrito na ficha de um NPC ("+1 em Medicina…") vira a ajuda dele. */
export function boonOfAlly(ally: string): Partial<Helper> {
  const [, amount, where = ''] = /^\+(\d)\s+em\s+([^\s.,;]+)/i.exec(ally) ?? [];
  const gives = ALLY_GIVES.find(([, name]) => sameName(name, where))?.[0];
  return gives ? { boon: 'soma', gives, amount: Number(amount) } : { boon: 'livre' };
}

export const saveArsenal =
  (item: { id: string; name: string; amount: string }): Change =>
  (ship, actor) =>
    saveShipItem(ship, actor, item);
