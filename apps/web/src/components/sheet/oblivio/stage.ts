import {
  noPalco,
  type CenaNoPalco,
  type Criado,
  type DaMesa,
  type Figurante,
  type Jogada,
  type Mesa,
} from '@tabula/oblivio';
import {
  BACKDROP_PICTURE,
  WOUND_LABELS,
  woundCondition,
  type Stage,
  type StageAction,
  type StageFigure,
  type WoundCondition,
} from '@tabula/domain';

/** Imagem maior que isto não vai para a mesa. */
const PICTURE_MAX = 300_000;
/** O retrato de cada figura vai à parte da imagem de corpo inteiro. */
const FACE = '_r';

const meter = ({ v, m }: { v: number; m: number }) => ({
  value: Math.min(999, v),
  max: Math.min(999, m),
});

/**
 * A cena de Quem Narra como a mesa a vê: os números das Personas e, do outro lado, só o estado de
 * cada um. `null` enquanto ela não é mostrada.
 */
export function stageOf(
  table: Mesa,
  sheets: readonly DaMesa[],
  made: Criado['am'],
  seats: readonly { sheetId: string }[],
): { stage: Stage; pictures: Map<string, string> } | null {
  // Vazia também vai: é por ela que quem joga entra.
  if (!table.vis) return null;
  const scene = noPalco(table, sheets, made);
  const pictures = new Map<string, string>();
  const keep = (id: string, src: string | undefined) => {
    if (src && src.length <= PICTURE_MAX) pictures.set(id, src);
  };
  const custom = scene.fundo.startsWith('data:');
  if (custom) keep(BACKDROP_PICTURE, scene.fundo);
  const figures = scene.quem.map((one): StageFigure => {
    const seated = seats.some(({ sheetId }) => sheetId === one.ficha);
    keep(one.id, one.corpo);
    if (!one.corpo) keep(one.id + FACE, one.foto);
    return {
      id: one.id,
      name: (one.n.trim() || 'Sem nome').slice(0, 80),
      side: one.lado,
      icon: one.ic.slice(0, 40),
      color: one.cor,
      marks: one.maz.slice(0, 20).map((mark) => mark.slice(0, 40)),
      open: one.aberto,
      down: one.caiu,
      ...(one.lugar ? { place: one.lugar } : {}),
      ...(one.vira ? { flipped: true } : {}),
      ...(one.esc ? { scale: one.esc } : {}),
      ...(one.alt ? { lift: one.alt } : {}),
      ...(seated && one.ficha ? { sheetId: one.ficha } : {}),
      ...(one.pe && one.prot && one.pa && (seated || one.lado === 0)
        ? { stress: meter(one.pe), armor: meter(one.prot), points: meter(one.pa) }
        : one.pe
          ? { condition: woundCondition(one.pe.m - one.pe.v, one.pe.m) }
          : {}),
    };
  });
  const { lance } = scene;
  // Só o de quem joga: os outros, Quem Narra resolve.
  const pending = (scene.noAr ?? [])
    .filter(({ para }) => figures.some(({ id, sheetId }) => id === para && sheetId))
    .slice(-40)
    .map(({ id, de, g, para, pe, maz }) => ({
      id,
      to: para,
      from: de.slice(0, 80),
      move: g.slice(0, 60),
      damage: Math.min(999, pe),
      marks: maz,
    }));
  return {
    pictures,
    stage: {
      round: scene.rod,
      activeId: scene.vez,
      backdrop: custom ? '' : scene.fundo.slice(0, 40),
      figures,
      ...(scene.mao ? { manual: true } : {}),
      ...(pending.length ? { pending } : {}),
      ...(lance
        ? {
            beat: {
              n: lance.n,
              ...(lance.de ? { from: lance.de } : {}),
              ...(lance.para ? { to: lance.para } : {}),
              text: lance.x.slice(0, 60),
              ...(lance.g ? { move: lance.g.slice(0, 60) } : {}),
              kind: lance.t,
            },
          }
        : {}),
    },
  };
}

const PART: Record<WoundCondition, number> = {
  ilesa: 0,
  ferida: 0.35,
  'muito-ferida': 0.7,
  caida: 1,
};

/** O palco que chegou, para a folha mostrar. */
export function sceneOf(stage: Stage, pictures: ReadonlyMap<string, string>): CenaNoPalco {
  const { beat } = stage;
  return {
    rod: stage.round,
    vez: stage.activeId,
    fundo: pictures.get(BACKDROP_PICTURE) ?? stage.backdrop,
    lance: beat && {
      n: beat.n,
      de: beat.from,
      para: beat.to,
      x: beat.text,
      t: beat.kind,
      g: beat.move,
    },
    mao: stage.manual,
    noAr: stage.pending?.map(({ id, to, from, move, damage, marks }) => ({
      id,
      para: to,
      de: from,
      g: move,
      pe: damage,
      maz: marks,
    })),
    quem: stage.figures.map((one): Figurante => {
      const measure = (meter: StageFigure['stress']) => meter && { v: meter.value, m: meter.max };
      return {
        id: one.id,
        n: one.name,
        lado: one.side,
        lugar: one.place ?? 0,
        ic: one.icon,
        cor: one.color,
        corpo: pictures.get(one.id),
        foto: pictures.get(one.id + FACE),
        vira: one.flipped,
        esc: one.scale,
        alt: one.lift,
        ficha: one.sheetId,
        pe: measure(one.stress),
        prot: measure(one.armor),
        pa: measure(one.points),
        estado: one.condition && { x: WOUND_LABELS[one.condition], parte: PART[one.condition] },
        aberto: one.open ?? false,
        caiu: one.down ?? false,
        maz: one.marks,
      };
    }),
  };
}

export function actionOf(play: Jogada): StageAction {
  switch (play.t) {
    case 'entrar':
    case 'sair':
      return { kind: play.t };
    case 'receber':
      return { kind: 'receber', hit: play.golpe };
    case 'mover':
      return { kind: 'mover', place: play.lugar };
    case 'ferir':
      return {
        kind: 'ferir',
        to: play.para,
        armor: Math.min(999, play.prot),
        damage: Math.min(999, play.pe),
        ...(play.g ? { move: play.g.slice(0, 60) } : {}),
        ...(play.direto ? { direct: true } : {}),
        ...(play.ariete ? { ram: true } : {}),
      };
    case 'curar':
      return {
        kind: 'curar',
        to: play.para,
        amount: Math.min(999, play.pe),
        move: play.g.slice(0, 60),
      };
    case 'marcar':
      return {
        kind: 'marcar',
        to: play.para,
        mark: play.k,
        on: play.poe,
        move: play.g.slice(0, 60),
      };
    case 'proteger':
      return {
        kind: 'proteger',
        to: play.para,
        armor: Math.min(999, play.prot),
        move: play.g.slice(0, 60),
      };
    case 'apoiar':
      return {
        kind: 'apoiar',
        to: play.para,
        text: play.x.slice(0, 60),
        move: play.g.slice(0, 60),
      };
  }
}
export function playOf(action: StageAction): Jogada {
  switch (action.kind) {
    case 'entrar':
    case 'sair':
      return { t: action.kind };
    case 'receber':
      return { t: 'receber', golpe: action.hit };
    case 'mover':
      return { t: 'mover', lugar: action.place };
    case 'ferir':
      return {
        t: 'ferir',
        para: action.to,
        prot: action.armor,
        pe: action.damage,
        ...(action.move ? { g: action.move } : {}),
        ...(action.direct ? { direto: true } : {}),
        ...(action.ram ? { ariete: true } : {}),
      };
    case 'curar':
      return { t: 'curar', para: action.to, pe: action.amount, g: action.move };
    case 'marcar':
      return { t: 'marcar', para: action.to, k: action.mark, poe: action.on, g: action.move };
    case 'proteger':
      return { t: 'proteger', para: action.to, prot: action.armor, g: action.move };
    case 'apoiar':
      return { t: 'apoiar', para: action.to, x: action.text, g: action.move };
  }
}
