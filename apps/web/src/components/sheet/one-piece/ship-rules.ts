import {
  SHIP_ROOMS,
  shipMates,
  type Ship,
  type ShipBuild,
  type ShipPost,
  type ShipRoom,
} from '@tabula/domain';

type Size = ShipBuild['size'];
type Crewed = 'navegacao' | 'limpeza' | 'vigilancia';

/** Por tamanho: quantas pessoas o navio leva e, em cada posto, o mínimo e o necessário. */
export const SIZES: Record<
  Size,
  { label: string; people: number; posts: Record<Crewed, readonly [number, number]> }
> = {
  pequeno: {
    label: 'Pequeno',
    people: 20,
    posts: { navegacao: [1, 2], limpeza: [1, 2], vigilancia: [2, 4] },
  },
  medio: {
    label: 'Médio',
    people: 50,
    posts: { navegacao: [2, 3], limpeza: [2, 3], vigilancia: [2, 4] },
  },
  grande: {
    label: 'Grande',
    people: 130,
    posts: { navegacao: [3, 5], limpeza: [4, 6], vigilancia: [5, 7] },
  },
  enorme: {
    label: 'Enorme',
    people: 240,
    posts: { navegacao: [7, 10], limpeza: [15, 20], vigilancia: [5, 7] },
  },
  colossal: {
    label: 'Colossal',
    people: 450,
    posts: { navegacao: [12, 15], limpeza: [30, 50], vigilancia: [7, 10] },
  },
};

export type ShipModel = Omit<ShipBuild, 'name' | 'crew' | 'size'>;

const BIG = {
  wood: 'cerejeira',
  plating: 'nenhuma',
  mast: 'multiplo',
  sail: 'linho',
  rudder: 'circular',
  cannon: 'parrot',
} as const;

/** O navio pronto de cada tamanho: o ponto de partida, que o grupo muda como quiser. */
export const MODELS: Record<Size, ShipModel> = {
  pequeno: {
    wood: 'cedro',
    plating: 'nenhuma',
    masts: 2,
    mast: 'simples',
    sail: 'lona',
    rudder: 'tora',
    decks: 1,
    cannon: 'horn',
    cannons: 1,
    harpoons: 0,
    speed: 2,
    hull: 150,
    space: 4,
  },
  medio: {
    wood: 'carvalho',
    plating: 'nenhuma',
    masts: 2,
    mast: 'composto',
    sail: 'linho',
    rudder: 'tora',
    decks: 2,
    cannon: 'parrot',
    cannons: 5,
    harpoons: 0,
    speed: 5,
    hull: 300,
    space: 10,
  },
  grande: { ...BIG, masts: 2, decks: 3, cannons: 7, harpoons: 1, speed: 10, hull: 500, space: 26 },
  enorme: { ...BIG, masts: 3, decks: 4, cannons: 17, harpoons: 2, speed: 20, hull: 750, space: 48 },
  colossal: {
    ...BIG,
    sail: 'seda',
    masts: 4,
    decks: 5,
    cannons: 25,
    harpoons: 3,
    speed: 38,
    hull: 1000,
    space: 90,
  },
};

/** Resistência (CR) e quanto a madeira tira de cada dano. */
export const WOODS = {
  cedro: { label: 'Cedro', armor: 12, absorbs: 5 },
  carvalho: { label: 'Carvalho', armor: 16, absorbs: 10 },
  cerejeira: { label: 'Cerejeira', armor: 18, absorbs: 15 },
  adam: { label: 'Adam', armor: 22, absorbs: 30 },
} as const;
export const PLATINGS = {
  nenhuma: { label: 'Nenhuma', armor: 0 },
  aco: { label: 'Aço', armor: 2 },
  'aco-temperado': { label: 'Aço temperado', armor: 3 },
} as const;
export const MASTS = {
  simples: ['simples', 'simples'],
  composto: ['composto', 'compostos'],
  multiplo: ['múltiplo', 'múltiplos'],
} as const;
export const SAILS = { lona: 'Lona', linho: 'Linho', seda: 'Seda' } as const;
export const RUDDERS = { tora: 'Tora', circular: 'Circular' } as const;
export const CANNONS = {
  horn: { label: 'Horn', range: 90, bonus: 3, powder: 1 },
  parrot: { label: 'Parrot', range: 150, bonus: 4, powder: 2 },
  morteiro: { label: 'Morteiro', range: 210, bonus: 6, powder: 3 },
} as const;
export const HARPOON = { range: 120, bonus: 5, damage: '4d10' } as const;
/** Quem cuida da artilharia soma isto no acerto dos canhões. */
export const GUNNER_BONUS = 2;

export const armorOf = (build: ShipBuild): number =>
  WOODS[build.wood].armor + PLATINGS[build.plating].armor;
/** Metros por turno: 3 para cada nó. */
export const metersOf = (build: ShipBuild): number => build.speed * 3;

// ---------- Cômodos ----------

export const ROOMS: Record<ShipRoom, { label: string; benefit: string }> = {
  'aposento-do-capitao': {
    label: 'Aposento do Capitão',
    benefit: 'Aqui dentro, o capitão tem vantagem em testes e resistências de Espírito.',
  },
  biblioteca: {
    label: 'Biblioteca',
    benefit:
      'Cartas e mapas ficam prontos na metade do tempo. Arqueólogos, caçadores de recompensas e navegadores que pesquisam aqui ganham vantagem em perícias de Sabedoria.',
  },
  cela: {
    label: 'Cela',
    benefit: 'Prende até 5 criaturas médias, sem guarda. Fugir pede Furtividade, CD 25.',
  },
  cozinha: {
    label: 'Cozinha',
    benefit: 'O navio leva mais 5 pessoas. Sem cozinha, ninguém prepara a comida a bordo.',
  },
  dispensa: { label: 'Dispensa', benefit: 'A comida guardada aqui dura o dobro.' },
  dormitorio: {
    label: 'Dormitório',
    benefit: 'Tem lugar para 5. Dormindo aqui, o descanso longo leva 2 horas a menos.',
  },
  enfermaria: {
    label: 'Enfermaria',
    benefit:
      'O médico trata feridas com vantagem, e o paciente resiste com vantagem em Constituição.',
  },
  laboratorio: {
    label: 'Laboratório',
    benefit: 'Médicos e cientistas usam perícias de Sabedoria com vantagem.',
  },
  refeitorio: { label: 'Refeitório', benefit: 'A cozinha alimenta mais 20 pessoas.' },
  'sala-das-maquinas': {
    label: 'Sala das Máquinas',
    benefit: 'Sem ela, o navio não pode ter motor a carvão nem de combustão.',
  },
  'sala-de-ferramentas': {
    label: 'Sala de Ferramentas',
    benefit: 'Carpinteiros e cientistas usam perícias de Sabedoria e Destreza com vantagem.',
  },
  'sala-de-treinamento': {
    label: 'Sala de Treinamento',
    benefit:
      'Ocupa 3 espaços. Um dia de treino aqui vale 2, para uma pessoa por vez, e a tripulação sobe 1 no nível de desafio.',
  },
  'sala-do-tesouro': {
    label: 'Sala do Tesouro',
    benefit: 'Só abre com duas chaves, em geral a do capitão e a do imediato.',
  },
};

export const roomSpace = (room: ShipRoom): number => (room === 'sala-de-treinamento' ? 3 : 1);
export const roomCount = (ship: Ship, room: ShipRoom): number => ship.rooms?.built[room] ?? 0;
export const usedSpace = (ship: Ship): number =>
  SHIP_ROOMS.reduce((total, room) => total + roomCount(ship, room) * roomSpace(room), 0);

// ---------- Tripulação ----------

export const aboardOf = (ship: Ship): number =>
  shipMates(ship).length + (ship.recruits?.total ?? 0);
export const capacityOf = (ship: Ship, build: ShipBuild): number =>
  SIZES[build.size].people + (roomCount(ship, 'cozinha') > 0 ? 5 : 0);

export const POSTS: Record<ShipPost, string> = {
  navegacao: 'Navegação',
  limpeza: 'Limpeza',
  vigilancia: 'Vigilância',
  artilharia: 'Artilharia',
  alimentacao: 'Alimentação',
};

/** O que acontece abaixo do mínimo e entre o mínimo e o necessário. */
const SHORT: Record<Crewed, readonly [string, string]> = {
  navegacao: ['Não navega', 'Testes de navegação com desvantagem'],
  limpeza: ['Risco de doença a cada 4 dias', 'Andar no navio custa o dobro'],
  vigilancia: ['Roubos e ataques surpresa', 'Ataque surpresa se falhar em Percepção CD 18'],
};

/** Quantas pessoas um posto tem e precisa ter, e o que a falta delas causa (`null`: completo). */
export function postStatus(
  ship: Ship,
  build: ShipBuild,
  post: ShipPost,
): { people: number; needed: number; effect: string | null } {
  const people =
    shipMates(ship).filter((mate) => mate.posts.includes(post)).length +
    (ship.recruits?.posts[post] ?? 0);
  if (post === 'artilharia') {
    // Em cada canhão, quem mira e quem cuida da pólvora.
    const { cannons } = build;
    const effect =
      people === 0
        ? 'Nenhum canhão atira'
        : people < cannons
          ? `Só ${people} dos ${cannons} canhões ${people === 1 ? 'atira' : 'atiram'}`
          : people < cannons * 2
            ? 'Canhões atiram com desvantagem'
            : null;
    return { people, needed: cannons * 2, effect };
  }
  if (post === 'alimentacao') {
    // O cozinheiro alimenta 50 pessoas, e cada ajudante, mais 25.
    const fed = 50 + (roomCount(ship, 'refeitorio') > 0 ? 20 : 0);
    const needed = 1 + Math.ceil(Math.max(0, aboardOf(ship) - fed) / 25);
    const effect =
      people === 0
        ? 'A tripulação passa fome'
        : roomCount(ship, 'cozinha') === 0
          ? 'Falta a cozinha'
          : people < needed
            ? 'A comida não chega para todos'
            : null;
    return { people, needed, effect };
  }
  const [minimum, needed] = SIZES[build.size].posts[post];
  const [none, few] = SHORT[post];
  return { people, needed, effect: people < minimum ? none : people < needed ? few : null };
}
