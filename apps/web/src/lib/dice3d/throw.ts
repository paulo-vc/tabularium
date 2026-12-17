import type { DieShape } from '@tabula/domain';
import {
  Body,
  ContactMaterial,
  ConvexPolyhedron,
  Material,
  Plane,
  SAPBroadphase,
  Vec3,
  World,
} from 'cannon-es';
import { Quaternion, Vector3 } from 'three';
import { dieModel, readDie, type DieMark } from './model';

/**
 * O arremesso inteiro é simulado antes de aparecer. Assim se sabe onde cada dado para, e o
 * número sorteado é posto em cima dele (`swapTo`): o resultado vem sempre do sorteio, nunca
 * do jeito de jogar.
 */

/** Do centro da mesa à parede. */
export const TABLE_APOTHEM = 5.35;
/** Quadros guardados por segundo. */
export const FRAMES_PER_SECOND = 60;

const STEP = 1 / 120;
const MAX_STEPS = 900;
/** Passos seguidos sem movimento para valer como parado. */
const QUIET_STEPS = 14;
const ATTEMPTS = 10;
const TABLE = 1;
const DIE = 2;

export interface ThrownDie {
  shape: DieShape;
  scale: number;
  position: Vector3;
  rotation: Quaternion;
  velocity: Vector3;
  spin: Vector3;
}

/** Posição (x, y, z) e rotação (x, y, z, w) num quadro. */
export type Frame = [number, number, number, number, number, number, number];

export interface Landing {
  frames: Frame[];
  /** O número que a simulação deixou para cima. */
  mark: DieMark;
}

export interface ThrowPath {
  dice: Landing[];
  /** Todos pararam retos, no feltro e dentro da mesa. */
  settled: boolean;
}

const wallNormal = (k: number) => {
  const angle = (Math.PI / 3) * k + Math.PI / 6;
  return [Math.cos(angle), Math.sin(angle)] as const;
};

/** Traz o ponto para dentro da mesa, a `margin` das paredes. */
export function insideTable(point: Vector3, margin: number): Vector3 {
  for (let k = 0; k < 6; k++) {
    const [x, z] = wallNormal(k);
    const over = point.x * x + point.z * z - (TABLE_APOTHEM - margin);
    if (over > 0) {
      point.x -= x * over;
      point.z -= z * over;
    }
  }
  return point;
}

function createWorld(): { world: World; dieMaterial: Material } {
  const world = new World({ gravity: new Vec3(0, -62, 0) });
  world.broadphase = new SAPBroadphase(world);
  (world.solver as unknown as { iterations: number }).iterations = 14;
  const floor = new Material('feltro');
  const wall = new Material('parede');
  const die = new Material('dado');
  world.addContactMaterial(
    new ContactMaterial(floor, die, {
      friction: 0.16,
      restitution: 0.38,
      contactEquationStiffness: 1e8,
    }),
  );
  world.addContactMaterial(new ContactMaterial(wall, die, { friction: 0.02, restitution: 0.6 }));
  const addPlane = (material: Material, position: Vec3, normal: Vec3) => {
    const shape = new Plane();
    const body = new Body({
      mass: 0,
      material,
      shape,
      position,
      collisionFilterGroup: TABLE,
      collisionFilterMask: DIE,
    });
    body.quaternion.setFromVectors(new Vec3(0, 0, 1), normal);
    world.addBody(body);
  };
  addPlane(floor, new Vec3(0, 0, 0), new Vec3(0, 1, 0));
  for (let k = 0; k < 6; k++) {
    const [x, z] = wallNormal(k);
    addPlane(wall, new Vec3(x * TABLE_APOTHEM, 0, z * TABLE_APOTHEM), new Vec3(-x, 0, -z));
  }
  return { world, dieMaterial: die };
}

function createBody(die: ThrownDie, material: Material): Body {
  const model = dieModel(die.shape);
  const body = new Body({
    mass: 1,
    material,
    linearDamping: 0.12,
    angularDamping: 0.16,
    collisionFilterGroup: DIE,
    // O choque entre os dados é à parte (`bump`).
    collisionFilterMask: TABLE,
  });
  body.addShape(
    new ConvexPolyhedron({
      vertices: model.vertices.map(
        (v) => new Vec3(v.x * die.scale, v.y * die.scale, v.z * die.scale),
      ),
      faces: model.faces.map((face) => [...face.corners]),
    }),
  );
  // A inércia de uma bola cheia: gira igual para todo lado, como um dado de verdade.
  const inertia = 0.4 * (model.outer * 0.86 * die.scale) ** 2;
  body.updateMassProperties = () => {};
  body.inertia.set(inertia, inertia, inertia);
  body.invInertia.set(1 / inertia, 1 / inertia, 1 / inertia);
  body.updateInertiaWorld(true);
  body.position.set(die.position.x, die.position.y, die.position.z);
  body.quaternion.set(die.rotation.x, die.rotation.y, die.rotation.z, die.rotation.w);
  body.velocity.set(die.velocity.x, die.velocity.y, die.velocity.z);
  body.angularVelocity.set(die.spin.x, die.spin.y, die.spin.z);
  return body;
}

/**
 * Choque entre os dados, como bolas que só se empurram para os lados: assim nenhum para
 * apoiado em cima de outro. Devolve se algum par ainda está se separando.
 */
function bump(bodies: readonly Body[], radii: readonly number[]): boolean {
  let separating = false;
  bodies.forEach((a, i) => {
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j] as Body;
      const reach = (radii[i] as number) + (radii[j] as number);
      const dx = a.position.x - b.position.x;
      const dz = a.position.z - b.position.z;
      const overlap = reach - Math.hypot(dx, a.position.y - b.position.y, dz);
      if (overlap <= 0) continue;
      if (overlap > reach * 0.03) separating = true;
      // Um bem em cima do outro sai para um lado qualquer.
      const angle = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dz, dx) : Math.random() * Math.PI * 2;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      const closing = (b.velocity.x - a.velocity.x) * x + (b.velocity.z - a.velocity.z) * z;
      const kick = Math.max(0, closing) * 0.72;
      const push = overlap * 0.12;
      a.velocity.x += x * kick;
      a.velocity.z += z * kick;
      b.velocity.x -= x * kick;
      b.velocity.z -= z * kick;
      a.position.x += x * push;
      a.position.z += z * push;
      b.position.x -= x * push;
      b.position.z -= z * push;
    }
  });
  return separating;
}

const limit = (vector: Vec3, max: number) => {
  const length = vector.length();
  if (length > max) vector.scale(max / length, vector);
};
const rotationOf = (body: Body) =>
  new Quaternion(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);

/** Parou de quina (encostado na parede): leva um empurrãozinho e cai. */
function nudge(body: Body): void {
  const { x, z } = body.position;
  const angle =
    Math.hypot(x, z) > 3
      ? Math.atan2(-z, -x) + (Math.random() - 0.5) * 2
      : Math.random() * Math.PI * 2;
  body.velocity.set(Math.cos(angle) * 7, 5, Math.sin(angle) * 7);
  body.angularVelocity.set(Math.sin(angle) * 9, 0, -Math.cos(angle) * 9);
  body.angularDamping = body.linearDamping = 0.3;
}

function simulate(dice: readonly ThrownDie[]): { frames: Frame[][]; stopped: boolean } {
  const { world, dieMaterial } = createWorld();
  const bodies = dice.map((die) => createBody(die, dieMaterial));
  for (const body of bodies) world.addBody(body);
  const radii = dice.map(({ shape, scale }) => {
    const { inner, outer } = dieModel(shape);
    return ((inner + outer) / 2) * 1.04 * scale;
  });
  const frames: Frame[][] = dice.map(() => []);
  let quiet = 0;
  for (let step = 0; step < MAX_STEPS && quiet < QUIET_STEPS; step++) {
    if (step % 2 === 0) {
      bodies.forEach(({ position: p, quaternion: q }, i) =>
        frames[i]?.push([p.x, p.y, p.z, q.x, q.y, q.z, q.w]),
      );
    }
    const separating = bump(bodies, radii);
    world.step(STEP);
    for (const body of bodies) {
      limit(body.angularVelocity, 38);
      limit(body.velocity, 46);
    }
    // Depois de 1,2 s o feltro segura mais, para nenhum dado ficar rolando sem fim.
    if (step > 144) {
      const damping = Math.min(0.8, 0.16 + (step - 144) / 220);
      for (const body of bodies) {
        body.angularDamping = damping;
        body.linearDamping = damping * 0.8;
      }
    }
    if (quiet >= 8 && step < 760) {
      bodies.forEach((body, i) => {
        const die = dice[i] as ThrownDie;
        const flat = readDie(die.shape, rotationOf(body)).upright > 0.99;
        if (flat && body.position.y < dieModel(die.shape).inner * die.scale + 0.1) return;
        nudge(body);
        quiet = 0;
      });
    }
    const still = bodies.every(
      (body) => body.velocity.lengthSquared() < 0.02 && body.angularVelocity.lengthSquared() < 0.03,
    );
    quiet = still && !separating ? quiet + 1 : 0;
  }
  return { frames, stopped: quiet >= QUIET_STEPS };
}

/** Nos últimos quadros, o dado assenta com a face perfeitamente reta. */
function flatten(frames: Frame[], mark: DieMark): void {
  const last = frames.at(-1);
  if (!last) return;
  const end = new Quaternion(last[3], last[4], last[5], last[6]);
  const flat = new Quaternion()
    .setFromUnitVectors(mark.normal.clone().applyQuaternion(end), new Vector3(0, 1, 0))
    .multiply(end);
  const count = Math.min(12, frames.length);
  for (let k = 0; k < count; k++) {
    const frame = frames[frames.length - count + k] as Frame;
    const q = new Quaternion(frame[3], frame[4], frame[5], frame[6]).slerp(flat, (k + 1) / count);
    [frame[3], frame[4], frame[5], frame[6]] = [q.x, q.y, q.z, q.w];
  }
}

const jitter = (amount: number) => (Math.random() - 0.5) * amount;

/** Simula o arremesso até todos pararem bem; se um ficar torto, tenta outra vez quase igual. */
export function simulateThrow(thrown: readonly ThrownDie[]): ThrowPath {
  const dice = thrown.map((die) => ({
    ...die,
    velocity: die.velocity.clone(),
    spin: die.spin.clone(),
  }));
  let path: ThrowPath = { dice: [], settled: false };
  for (let attempt = 0; attempt < ATTEMPTS && !path.settled; attempt++) {
    const { frames, stopped } = simulate(dice);
    let settled = stopped;
    const landings = dice.map((die, i): Landing => {
      const track = frames[i] as Frame[];
      const [x, y, z, ...q] = track.at(-1) as Frame;
      const { mark, upright } = readDie(die.shape, new Quaternion(...q));
      const lift = y - dieModel(die.shape).inner * die.scale;
      const inside = [0, 1, 2, 3, 4, 5].every((k) => {
        const [nx, nz] = wallNormal(k);
        return x * nx + z * nz < TABLE_APOTHEM;
      });
      // No d4 o que fica para cima é a ponta: também vale 1 quando ele está apoiado.
      if (upright < 0.995 || Math.abs(lift) > 0.08 || !inside) settled = false;
      return { frames: track, mark };
    });
    path = { dice: landings, settled };
    for (const die of dice) {
      die.spin.x += jitter(8);
      die.spin.z += jitter(8);
      die.velocity.x += jitter(3);
      die.velocity.z += jitter(3);
    }
  }
  for (const { frames, mark } of path.dice) flatten(frames, mark);
  return path;
}
