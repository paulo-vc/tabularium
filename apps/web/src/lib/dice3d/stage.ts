import type { VisualDie } from '@tabula/domain';
import {
  DirectionalLight,
  Mesh,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Plane,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DICE_FONT, DiceMaterials, type DiceLook } from './look';
import { dieModel, restingRotation, SIDES, swapTo } from './model';
import { createTableModel } from './table';
import {
  FRAMES_PER_SECOND,
  insideTable,
  simulateThrow,
  TABLE_APOTHEM,
  type Frame,
  type ThrownDie,
} from './throw';

/** O quanto a mão se mexia ao soltar os dados (unidades da mesa por segundo). */
export interface HandSpeed {
  x: number;
  z: number;
}

export interface DiceStageOptions {
  accent: string;
  /** A pessoa pode pegar os dados que estão na mesa? */
  canGrab: () => boolean;
  onGrab: () => void;
  /** Foi só um toque, sem jogar: os dados voltam para a mesa. */
  onDrop: () => void;
  /** Jogou: os dados ficam no ar até o resultado chegar, em `play`. */
  onThrow: (speed: HandSpeed) => void;
}

export interface PlayOptions {
  /** A jogada com a mão; sem ela, os dados entram sozinhos por uma beirada. */
  speed?: HandSpeed | null;
  /** Sem animação: aparecem já parados. */
  still?: boolean;
  /** Ritmo da animação (1 = normal). */
  pace?: number;
}

export interface DiceStage {
  /** Deixa os dados parados no feltro (os que já estão lá continuam no lugar). */
  lay(dice: readonly VisualDie[], look: DiceLook): void;
  /** Põe os dados na mão, acompanhando o ponteiro, até a pessoa jogar. */
  hold(dice: readonly VisualDie[], look: DiceLook): void;
  /** Joga os dados, que param no resultado de cada um. Termina quando eles param. */
  play(dice: readonly VisualDie[], look: DiceLook, options?: PlayOptions): Promise<void>;
  setAccent(color: string): void;
  dispose(): void;
}

interface Piece {
  die: VisualDie;
  mesh: Mesh;
  scale: number;
  /** Entrada na mesa, de 0 a 1. */
  entry: number;
  /** Na mão: o lugar dele no punhado, a velocidade e o giro. */
  place: Vector3;
  velocity: Vector3;
  axis: Vector3;
  spin: number;
  /** A jogada gravada e o giro que põe o número sorteado em cima. */
  frames: Frame[];
  swap: Quaternion;
}

/** Altura da mão sobre o feltro. */
const HAND_HEIGHT = 2.9;
/** Velocidade mínima e máxima de uma jogada. */
const SPEED = { min: 9, max: 34 };
/** Até aqui (px), foi um toque, não uma jogada. */
const TAP_PX = 8;
/** Uma jogada que demore mais que isto (muitos dados) passa mais depressa (s). */
const LONGEST = 2.6;
/** Ângulo entre um dado e o próximo, no punhado (espiral). */
const SPIRAL = 2.4;

const jitter = (amount: number) => (Math.random() - 0.5) * 2 * amount;
const anyRotation = () => new Quaternion(jitter(1), jitter(1), jitter(1), jitter(1)).normalize();

/** Com muitos dados, eles encolhem para caber. */
const scaleFor = (count: number) => (count <= 5 ? 1 : count <= 8 ? 0.88 : 0.76);

/** Velocidade da mão nos últimos 90 ms; se ela parou antes de soltar, os dados só caem. */
function speedOf(trail: readonly (readonly [number, number, number])[], now: number): HandSpeed {
  const end = trail.at(-1);
  const start = end && trail.find(([at]) => end[0] - at < 90);
  const seconds = start && end ? (end[0] - start[0]) / 1000 : 0;
  if (!start || !end || seconds <= 0 || now - end[0] > 120) return { x: 0, z: 0 };
  return { x: ((end[1] - start[1]) / seconds) * 0.8, z: ((end[2] - start[2]) / seconds) * 0.8 };
}

/**
 * A mesa de dados em 3D, num `<canvas>` transparente. Só desenha enquanto algo se mexe.
 * @returns `null` se o aparelho não tiver WebGL.
 */
export async function createDiceStage(
  canvas: HTMLCanvasElement,
  options: DiceStageOptions,
): Promise<DiceStage | null> {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return null;
  }
  // Os números são pintados na textura uma vez só: a fonte precisa já estar carregada.
  await document.fonts?.load(DICE_FONT).catch(() => undefined);

  const small = window.matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = reflection;
  scene.environmentIntensity = 0.42;
  const lamp = new DirectionalLight(0xfff6ea, 2.7);
  lamp.position.set(-8, 13, -6.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(small ? 1024 : 2048);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.03;
  Object.assign(lamp.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
  const fill = new DirectionalLight(0xe8dfd0, 0.55);
  fill.position.set(8, 6, 7);
  const table = createTableModel(options.accent, small ? 1024 : 1536);
  scene.add(lamp, fill, table.group);
  const camera = new PerspectiveCamera(26, 1, 1, 100);

  const materials = new DiceMaterials();
  let pieces: Piece[] = [];
  let look: DiceLook = { color: '#ffffff', finish: 'liso' };
  let hand: {
    target: Vector3;
    /** Posições recentes do ponteiro: [ms, x, z]. */
    trail: [number, number, number][];
    /** Pedida pela ficha: os dados seguem o mouse sem clicar e ficam na mão depois de um toque. */
    asked: boolean;
    released: boolean;
  } | null = null;
  let playing: { start: number; rate: number; done: () => void } | null = null;
  let frame = 0;
  let before = 0;

  const restHeight = ({ die, scale }: Piece) => dieModel(die.shape).inner * scale;
  const render = () => renderer.render(scene, camera);

  const fit = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    // Janela escondida: enquadra quando ela voltar.
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(7.85 / (slope * camera.aspect), 7.15 / slope);
    const tilt = 0.2;
    camera.position.set(0, Math.cos(tilt) * distance, Math.sin(tilt) * distance);
    camera.lookAt(0, 0, 0.12);
    camera.updateProjectionMatrix();
    render();
  };

  const finishPlay = () => {
    const done = playing?.done;
    playing = null;
    done?.();
  };

  /** Os dados na mão seguem o ponteiro como numa mola e giram com o movimento. */
  const carry = (target: Vector3, elapsed: number) => {
    const room = Math.min(1.9, 0.9 + 0.25 * pieces.length);
    const middle = insideTable(target.clone(), room);
    const turn = new Quaternion();
    for (const piece of pieces) {
      const { mesh, velocity, axis } = piece;
      const pull = insideTable(middle.clone().add(piece.place), 1.1).sub(mesh.position);
      pull.multiplyScalar(190).addScaledVector(velocity, -21);
      velocity.addScaledVector(pull, elapsed);
      mesh.position.addScaledVector(velocity, elapsed);
      const speed = Math.hypot(velocity.x, velocity.z);
      const spin = Math.min(16, 0.7 + speed * 0.9);
      piece.spin += (spin - piece.spin) * Math.min(1, elapsed * 8);
      if (speed > 1) {
        const roll = new Vector3(velocity.z, jitter(1), -velocity.x).normalize();
        axis.lerp(roll, elapsed * 6).normalize();
      }
      mesh.quaternion.premultiply(turn.setFromAxisAngle(axis, piece.spin * elapsed));
    }
  };

  const from = new Quaternion();
  const to = new Quaternion();
  /** Passa a jogada gravada. Devolve se ainda há o que mostrar. */
  const replay = ({ start, rate }: { start: number; rate: number }, now: number): boolean => {
    const time = (Math.max(0, now - start) / 1000) * FRAMES_PER_SECOND * rate;
    const last = (pieces[0]?.frames.length ?? 1) - 1;
    const index = Math.min(last, Math.floor(time));
    const part = Math.min(1, time - index);
    for (const { mesh, frames, swap } of pieces) {
      const a = frames[index];
      const b = frames[Math.min(last, index + 1)];
      if (!a || !b) continue;
      const mix = (i: 0 | 1 | 2) => a[i] + (b[i] - a[i]) * part;
      mesh.position.set(mix(0), mix(1), mix(2));
      from.set(a[3], a[4], a[5], a[6]);
      to.set(b[3], b[4], b[5], b[6]);
      mesh.quaternion.copy(from.slerp(to, part)).multiply(swap);
    }
    if (index < last) return true;
    // Parou: os descartados (ex.: o menor, na vantagem) ficam apagados.
    for (const { die, mesh } of pieces) {
      if (!die.dropped) continue;
      mesh.material = materials.get(die, look, true);
      mesh.castShadow = false;
    }
    finishPlay();
    return false;
  };

  const tick = (now: number) => {
    const elapsed = Math.min(40, Math.max(0, now - before)) / 1000;
    before = now;
    let moving = false;
    if (hand) {
      carry(hand.target, elapsed);
      moving = true;
    } else if (playing) moving = replay(playing, now);
    for (const piece of pieces) {
      if (piece.entry >= 1) continue;
      piece.entry = Math.min(1, piece.entry + elapsed * 5);
      const eased = 1 - (1 - piece.entry) ** 3;
      piece.mesh.scale.setScalar(piece.scale * (0.4 + 0.6 * eased));
      if (!hand && !playing) piece.mesh.position.y = restHeight(piece) + (1 - eased) * 2.2;
      moving = true;
    }
    render();
    frame = moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };

  /** Um lugar livre no feltro, longe dos dados que já estão lá. */
  const freeSpot = (taken: readonly Piece[]): Vector3 => {
    let best = new Vector3();
    let score = -Infinity;
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * 3.9;
      const spot = new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      insideTable(spot, 1.3);
      const distances = taken.map(({ mesh }) =>
        Math.hypot(mesh.position.x - spot.x, mesh.position.z - spot.z),
      );
      const value = Math.min(9, ...distances) - radius * 0.12;
      if (value > score) {
        score = value;
        best = spot;
      }
    }
    return best;
  };

  const create = (die: VisualDie): Piece => {
    const mesh = new Mesh(dieModel(die.shape).geometry);
    mesh.receiveShadow = true;
    mesh.quaternion.copy(restingRotation(die.shape, SIDES[die.shape], jitter(0.5)));
    scene.add(mesh);
    return {
      die,
      mesh,
      scale: 1,
      entry: 0,
      place: new Vector3(),
      velocity: new Vector3(),
      axis: new Vector3(0, 1, 0),
      spin: 0,
      frames: [],
      swap: new Quaternion(),
    };
  };

  /** Deixa na mesa estes dados: os de mesma forma são reaproveitados, os que sobram saem. */
  const arrange = (dice: readonly VisualDie[], nextLook: DiceLook) => {
    look = nextLook;
    const old = [...pieces];
    const reused = dice.map((die) => {
      const index = old.findIndex((piece) => piece.die.shape === die.shape);
      return index < 0 ? undefined : old.splice(index, 1)[0];
    });
    for (const { mesh } of old) scene.remove(mesh);
    const taken = reused.filter((piece) => piece !== undefined);
    pieces = dice.map((die, i) => {
      const piece = reused[i] ?? create(die);
      if (!reused[i]) {
        piece.mesh.position.copy(freeSpot(taken));
        taken.push(piece);
      }
      piece.die = die;
      piece.scale = scaleFor(dice.length);
      piece.mesh.scale.setScalar(piece.scale);
      piece.mesh.material = materials.get(die, look);
      piece.mesh.castShadow = true;
      return piece;
    });
    materials.trim(new Set(pieces.map(({ mesh }) => mesh.material)));
  };

  const takeInHand = (x: number, z: number, asked: boolean) => {
    finishPlay();
    hand = { target: new Vector3(x, HAND_HEIGHT, z), trail: [], asked, released: false };
    pieces.forEach((piece, i) => {
      const radius = pieces.length === 1 ? 0 : 0.95 * Math.sqrt(i + 0.6) * piece.scale;
      const angle = i * SPIRAL;
      piece.place.set(Math.cos(angle) * radius, (i % 3) * 0.35, Math.sin(angle) * radius);
      piece.axis.set(jitter(1), jitter(1), jitter(1)).normalize();
      piece.spin = 1.5;
      piece.velocity.set(0, 0, 0);
    });
    wake();
  };

  /** Sem a mão: todos entram juntos por uma beirada, em direção ao meio. */
  const enterFromEdge = (): HandSpeed => {
    const angle = Math.PI * (0.15 + Math.random() * 0.7);
    const x = Math.cos(angle) * 3.2;
    const z = Math.sin(angle) * 3.2;
    pieces.forEach(({ mesh, scale }, i) => {
      const radius = 0.9 * Math.sqrt(i) * scale;
      mesh.position.set(
        x + Math.cos(i * SPIRAL) * radius,
        HAND_HEIGHT + (i % 3) * 0.9,
        z + Math.sin(i * SPIRAL) * radius,
      );
      mesh.quaternion.copy(anyRotation());
    });
    const speed = 21 + Math.random() * 8;
    const direction = Math.atan2(-z, -x) + jitter(0.45);
    return { x: Math.cos(direction) * speed, z: Math.sin(direction) * speed };
  };

  /** De onde os dados estão, com a força da mão (ou a mínima, se ela estava parada). */
  const launch = ({ x, z }: HandSpeed): ThrownDie[] => {
    const push = new Vector3(x, 0, z);
    if (push.length() < 1) {
      const angle = Math.random() * Math.PI * 2;
      push.set(Math.cos(angle), 0, Math.sin(angle));
    }
    push.clampLength(SPEED.min, SPEED.max);
    return pieces.map(({ die, mesh, scale }) => {
      // Entrou agora (ex.: o dano crítico tem mais dados que os da mão): sai da mão também.
      if (mesh.position.y < 1) mesh.position.y = HAND_HEIGHT;
      const strength = () => 0.85 + Math.random() * 0.3;
      return {
        shape: die.shape,
        scale,
        position: insideTable(mesh.position.clone(), 1.15 * scale),
        rotation: mesh.quaternion.clone(),
        velocity: new Vector3(
          push.x * strength() + jitter(2),
          jitter(2) - 2,
          push.z * strength() + jitter(2),
        ),
        spin: new Vector3(push.z * 0.9 + jitter(9), jitter(9), -push.x * 0.9 + jitter(9)),
      };
    });
  };

  // --- A mão (mouse ou dedo).
  const raycaster = new Raycaster();
  const palm = new Plane(new Vector3(0, 1, 0), -HAND_HEIGHT * 0.6);
  let pointer: { id: number; x: number; y: number; moved: boolean } | null = null;

  const pointOnTable = (event: PointerEvent): Vector3 | null => {
    const box = canvas.getBoundingClientRect();
    const onScreen = new Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    raycaster.setFromCamera(onScreen, camera);
    return raycaster.ray.intersectPlane(palm, new Vector3());
  };
  const follow = (event: PointerEvent, point: Vector3) => {
    if (!hand) return;
    hand.target.set(point.x, HAND_HEIGHT, point.z);
    hand.trail.push([event.timeStamp, point.x, point.z]);
    if (hand.trail.length > 12) hand.trail.shift();
  };
  const onPointerDown = (event: PointerEvent) => {
    if (pointer || event.button > 0 || playing || hand?.released || pieces.length === 0) return;
    const point = pointOnTable(event);
    if (!point || Math.hypot(point.x, point.z) > TABLE_APOTHEM + 1.6) return;
    if (!hand) {
      if (!options.canGrab()) return;
      takeInHand(point.x, point.z, false);
      options.onGrab();
    }
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
    follow(event, point);
    event.preventDefault();
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!hand || hand.released) return;
    if (pointer ? pointer.id !== event.pointerId : !hand.asked) return;
    if (pointer && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > TAP_PX) {
      pointer.moved = true;
    }
    const point = pointOnTable(event);
    if (point) follow(event, point);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (pointer?.id !== event.pointerId) return;
    const thrown = pointer.moved && event.type === 'pointerup';
    pointer = null;
    if (!hand || hand.released) return;
    if (thrown) {
      hand.released = true;
      options.onThrow(speedOf(hand.trail, event.timeStamp));
    } else if (!hand.asked) options.onDrop();
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  fit();

  return {
    lay(dice, nextLook) {
      finishPlay();
      hand = null;
      arrange(dice, nextLook);
      for (const piece of pieces) {
        const { mesh, die } = piece;
        // Estava no ar, na mão: volta reto para o feltro.
        if (mesh.position.y > restHeight(piece) + 0.3) {
          mesh.quaternion.copy(restingRotation(die.shape, SIDES[die.shape], jitter(0.5)));
          insideTable(mesh.position, 1.3);
        }
        mesh.position.y = restHeight(piece);
      }
      wake();
    },
    hold(dice, nextLook) {
      arrange(dice, nextLook);
      takeInHand(0, 1.2, true);
    },
    play(dice, nextLook, { speed = null, still = false, pace = 1 } = {}) {
      finishPlay();
      hand = null;
      arrange(dice, nextLook);
      wake();
      if (pieces.length === 0) return Promise.resolve();
      const path = simulateThrow(launch(speed ?? enterFromEdge()));
      path.dice.forEach(({ frames, mark }, i) => {
        const piece = pieces[i] as Piece;
        piece.frames = frames;
        piece.swap = swapTo(piece.die.shape, mark, piece.die.face);
        piece.entry = 1;
      });
      return new Promise((resolve) => {
        const start = still ? -Infinity : performance.now();
        const seconds = (pieces[0]?.frames.length ?? 0) / FRAMES_PER_SECOND;
        playing = { start, rate: pace * Math.max(1, seconds / LONGEST), done: resolve };
      });
    },
    setAccent(color) {
      table.setAccent(color);
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      finishPlay();
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      table.dispose();
      materials.dispose();
      reflection.dispose();
      renderer.dispose();
    },
  };
}
