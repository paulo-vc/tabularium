import {
  SHIP_POSTS,
  type FieldOf,
  type ListItem,
  type ListItemFieldDef,
  type ShipBuild,
} from '@tabula/domain';
import {
  CANNONS,
  MASTS,
  MODELS,
  PLATINGS,
  POSTS,
  RUDDERS,
  SAILS,
  SIZES,
  WOODS,
} from './ship-rules';

type Values = ListItem['values'];

const text = (id: string, label: string): ListItemFieldDef => ({
  id,
  key: id,
  label,
  type: 'text',
});
const number = (id: string, label: string): ListItemFieldDef => ({
  id,
  key: id,
  label,
  type: 'number',
  default: 0,
});
const select = (
  id: string,
  label: string,
  options: Record<string, string | { label: string }>,
  initial: string,
): ListItemFieldDef => ({
  id,
  key: id,
  label,
  type: 'select',
  default: initial,
  options: Object.entries(options).map(([value, option]) => ({
    value,
    label: typeof option === 'string' ? option : option.label,
  })),
});
const form = (itemFields: ListItemFieldDef[]): FieldOf<'list'> => ({
  id: 'navio',
  key: 'navio',
  label: 'Navio',
  type: 'list',
  itemFields,
});

const NAMING = [
  text('nome', 'Nome'),
  text('bando', 'Nome do bando'),
  select('tamanho', 'Tamanho', SIZES, 'medio'),
];

/** Um navio novo só pede o essencial: o resto vem do modelo do tamanho. */
export const NEW_SHIP_FIELD = form(NAMING);
export const BUILD_FIELD = form([
  ...NAMING,
  select('madeira', 'Madeira', WOODS, 'carvalho'),
  select('fortificacao', 'Fortificação', PLATINGS, 'nenhuma'),
  select('leme', 'Leme', RUDDERS, 'tora'),
  select(
    'mastro',
    'Tipo de mastro',
    { simples: 'Simples', composto: 'Composto', multiplo: 'Múltiplo' },
    'composto',
  ),
  select('vela', 'Velas', SAILS, 'linho'),
  select('canhao', 'Tipo de canhão', CANNONS, 'parrot'),
  number('mastros', 'Mastros'),
  number('canhoes', 'Canhões'),
  number('arpoes', 'Lançadores de arpão'),
  number('deques', 'Deques'),
  number('comodos', 'Espaço para cômodos'),
  number('nos', 'Velocidade em nós'),
  number('pv', 'Máximo de PV'),
]);
export const ITEM_FIELD = form([text('nome', 'Nome'), text('quantidade', 'Quantidade')]);
export const RECRUITS_FIELD = form([
  number('total', 'Total no navio'),
  ...SHIP_POSTS.map((post) => number(post, POSTS[post])),
]);

const modelValues = (model: Omit<ShipBuild, 'name' | 'crew' | 'size'>): Values => ({
  madeira: model.wood,
  fortificacao: model.plating,
  leme: model.rudder,
  mastro: model.mast,
  vela: model.sail,
  canhao: model.cannon,
  mastros: model.masts,
  canhoes: model.cannons,
  arpoes: model.harpoons,
  deques: model.decks,
  comodos: model.space,
  nos: model.speed,
  pv: model.hull,
});

export const fromBuild = (build: ShipBuild): Values => ({
  nome: build.name,
  bando: build.crew,
  tamanho: build.size,
  ...modelValues(build),
});

const pick = <T extends string>(options: Record<T, unknown>, value: unknown, initial: T): T =>
  typeof value === 'string' && Object.hasOwn(options, value) ? (value as T) : initial;
const sizeOf = (values: Values) => pick(SIZES, values.tamanho, 'medio');

/** O mesmo nome e bando, com o navio pronto do tamanho escolhido. */
export const withModel = (values: Values): Values => ({
  ...values,
  ...modelValues(MODELS[sizeOf(values)]),
});

export function toBuild(values: Values): ShipBuild {
  const size = sizeOf(values);
  const count = (id: string, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.trunc(Number(values[id]) || 0)));
  const label = (id: string) =>
    String(values[id] ?? '')
      .trim()
      .slice(0, 100);
  return {
    name: label('nome'),
    crew: label('bando'),
    size,
    wood: pick(WOODS, values.madeira, 'carvalho'),
    plating: pick(PLATINGS, values.fortificacao, 'nenhuma'),
    masts: count('mastros', 0, 20),
    mast: pick(MASTS, values.mastro, 'composto'),
    sail: pick(SAILS, values.vela, 'linho'),
    rudder: pick(RUDDERS, values.leme, 'tora'),
    decks: count('deques', 0, 20),
    cannon: pick(CANNONS, values.canhao, 'parrot'),
    cannons: count('canhoes', 0, 100),
    harpoons: count('arpoes', 0, 100),
    speed: Math.max(0, Math.min(1000, Number(values.nos) || 0)),
    hull: count('pv', 1, 1_000_000),
    space: count('comodos', 0, 1000),
  };
}
