import { faceLabel, type DieShape, type VisualDie } from '@tabula/domain';
import {
  BoxGeometry,
  BufferGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  OctahedronGeometry,
  Quaternion,
  TetrahedronGeometry,
  Vector3,
} from 'three';

/**
 * Modelos dos dados: poliedros com as quinas arredondadas, cada face com um lugar próprio na
 * textura (onde o número é gravado, ver `look.ts`).
 */
export const SIDES: Record<DieShape, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 };

/** Raio de cada forma: lado a lado na mesa, todos parecem do mesmo jogo de dados. */
const RADIUS: Record<DieShape, number> = {
  d4: 1.12,
  d6: 1.1,
  d8: 1.06,
  d10: 1.08,
  d12: 1.04,
  d20: 1.12,
};
/** Quanto da face vira quina arredondada. */
const BEVEL: Record<DieShape, number> = {
  d4: 0.13,
  d6: 0.13,
  d8: 0.12,
  d10: 0.12,
  d12: 0.11,
  d20: 0.1,
};
/** De quantas em quantas faces pula a numeração, para os números altos não ficarem juntos. */
const STRIDE: Record<DieShape, number> = { d4: 1, d6: 1, d8: 3, d10: 3, d12: 5, d20: 7 };

/** Raio da face dentro da célula dela na textura (a célula tem lado 1). */
export const FACE_IN_CELL = 0.47;

export interface DieFace {
  value: number;
  normal: Vector3;
  center: Vector3;
  /** Direção "para cima" do número, sobre a face, e a direção à direita dela. */
  up: Vector3;
  right: Vector3;
  /** Índices dos vértices, em ordem anti-horária. */
  corners: number[];
  /** Do centro ao vértice mais longe, e à aresta mais perto. */
  radius: number;
  inner: number;
}

/** Uma posição de descanso: o número que vale quando esta direção fica para cima. */
export interface DieMark {
  value: number;
  normal: Vector3;
  up: Vector3;
}

export interface DieModel {
  shape: DieShape;
  vertices: Vector3[];
  faces: DieFace[];
  marks: DieMark[];
  geometry: BufferGeometry;
  /** Células por linha na textura. */
  grid: number;
  /** Do centro à face e ao vértice. */
  inner: number;
  outer: number;
}

const at = <T>(list: readonly T[], index: number): T => list[index] as T;

/**
 * d10: trapezoedro pentagonal. Os anéis ficam a ±e e as pontas a ±h; h sai da condição de
 * cada pipa ser plana (ponta, dois vértices de cima e um de baixo no mesmo plano).
 */
function d10Vertices(): Vector3[] {
  const c = Math.cos(Math.PI / 5);
  const e = 0.11;
  const h = (e * (1 + c)) / (1 - c);
  const points = [new Vector3(0, h, 0), new Vector3(0, -h, 0)];
  for (let k = 0; k < 5; k++) {
    const a = (2 * Math.PI * k) / 5;
    const b = a + Math.PI / 5;
    points.push(new Vector3(Math.cos(a), e, Math.sin(a)));
    points.push(new Vector3(Math.cos(b), -e, Math.sin(b)));
  }
  return points;
}

function verticesOf(shape: DieShape): Vector3[] {
  if (shape === 'd10') return d10Vertices();
  const geometry = {
    d4: () => new TetrahedronGeometry(1),
    d6: () => new BoxGeometry(1, 1, 1),
    d8: () => new OctahedronGeometry(1),
    d12: () => new DodecahedronGeometry(1),
    d20: () => new IcosahedronGeometry(1),
  }[shape]();
  const position = geometry.getAttribute('position');
  const points: Vector3[] = [];
  for (let i = 0; i < position.count; i++) {
    const point = new Vector3().fromBufferAttribute(position, i);
    if (!points.some((other) => other.distanceTo(point) < 1e-3)) points.push(point);
  }
  geometry.dispose();
  return points;
}

type Plane = Pick<DieFace, 'normal' | 'center' | 'corners'>;

/** Faces do casco convexo: cada plano que deixa todos os vértices de um lado só. */
function planesOf(vertices: readonly Vector3[]): Plane[] {
  const planes: Plane[] = [];
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      for (let k = j + 1; k < vertices.length; k++) {
        const a = at(vertices, i);
        const normal = at(vertices, j).clone().sub(a).cross(at(vertices, k).clone().sub(a));
        if (normal.length() < 1e-6) continue;
        normal.normalize();
        let distance = normal.dot(a);
        if (distance < 0) {
          normal.negate();
          distance = -distance;
        }
        if (vertices.some((v) => normal.dot(v) > distance + 1e-3)) continue;
        if (planes.some((plane) => plane.normal.dot(normal) > 0.9999)) continue;
        const corners = vertices.flatMap((v, index) =>
          Math.abs(normal.dot(v) - distance) < 1e-3 ? [index] : [],
        );
        const center = corners
          .reduce((sum, index) => sum.add(at(vertices, index)), new Vector3())
          .divideScalar(corners.length);
        const x = at(vertices, at(corners, 0)).clone().sub(center).normalize();
        const y = normal.clone().cross(x);
        const angle = (index: number) => {
          const ray = at(vertices, index).clone().sub(center);
          return Math.atan2(ray.dot(y), ray.dot(x));
        };
        corners.sort((p, q) => angle(p) - angle(q));
        planes.push({ normal, center, corners });
      }
    }
  }
  return planes;
}

/** Numera as faces (opostas somam n + 1; o d4 não tem opostas) e orienta o número de cada uma. */
function facesOf(shape: DieShape, vertices: readonly Vector3[]): DieFace[] {
  const planes = planesOf(vertices);
  const sides = SIDES[shape];
  if (planes.length !== sides) throw new Error(`O ${shape} saiu com ${planes.length} faces.`);

  const values = new Map<Plane, number>();
  if (shape === 'd4') planes.forEach((plane, i) => values.set(plane, i + 1));
  else {
    const pairs: [Plane, Plane][] = [];
    for (const plane of planes) {
      if (pairs.some((pair) => pair.includes(plane))) continue;
      const opposite = planes.find((other) => other.normal.dot(plane.normal) < -0.999);
      if (!opposite) throw new Error(`O ${shape} tem uma face sem oposta.`);
      pairs.push([plane, opposite]);
    }
    pairs.forEach(([a, b], i) => {
      const low = ((i * STRIDE[shape]) % pairs.length) + 1;
      const [first, second] = i % 2 === 0 ? [a, b] : [b, a];
      values.set(first, low);
      values.set(second, sides + 1 - low);
    });
  }

  return planes.map((plane) => {
    const { normal, center, corners } = plane;
    const points = corners.map((index) => at(vertices, index));
    // O número aponta para o vértice mais distante do centro (a ponta, no d10).
    const far = points.reduce((best, p) =>
      p.distanceTo(center) > best.distanceTo(center) + 1e-4 ? p : best,
    );
    const up = far.clone().sub(center).normalize();
    // Na face quadrada (d6), aponta para uma aresta, não para um canto.
    if (shape === 'd6') up.applyAxisAngle(normal, Math.PI / 4);
    const middles = points.map((p, i) =>
      p
        .clone()
        .add(at(points, (i + 1) % points.length))
        .multiplyScalar(0.5),
    );
    return {
      value: values.get(plane) as number,
      normal,
      center,
      corners,
      up,
      right: up.clone().cross(normal).normalize(),
      radius: Math.max(...points.map((p) => p.distanceTo(center))),
      inner: Math.min(...middles.map((p) => p.distanceTo(center))),
    };
  });
}

type Corner = { point: Vector3; normal: Vector3; uv: [number, number] };

/** Faces recuadas, com faixas nas arestas e nos cantos: a luz corre pela quina arredondada. */
function beveled(
  shape: DieShape,
  vertices: readonly Vector3[],
  faces: readonly DieFace[],
  grid: number,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const inset = faces.map(
    (face) =>
      new Map(
        face.corners.map((index) => [
          index,
          at(vertices, index).clone().lerp(face.center, BEVEL[shape]),
        ]),
      ),
  );
  const insetAt = (face: number, vertex: number) => at(inset, face).get(vertex) as Vector3;
  const uvOf = (index: number, point: Vector3): [number, number] => {
    const face = at(faces, index);
    const ray = point.clone().sub(face.center).divideScalar(face.radius);
    return [
      ((index % grid) + 0.5 + ray.dot(face.right) * FACE_IN_CELL) / grid,
      1 - (Math.floor(index / grid) + 0.5 - ray.dot(face.up) * FACE_IN_CELL) / grid,
    ];
  };
  const triangle = (a: Corner, b: Corner, c: Corner) => {
    const side = b.point.clone().sub(a.point).cross(c.point.clone().sub(a.point));
    // Todos os triângulos olham para fora do dado.
    const outward = side.dot(a.point.clone().add(b.point).add(c.point)) >= 0;
    for (const { point, normal, uv } of outward ? [a, b, c] : [a, c, b]) {
      positions.push(point.x, point.y, point.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(...uv);
    }
  };
  const flat = (face: number, vertex: number): Corner => {
    const point = insetAt(face, vertex);
    return { point, normal: at(faces, face).normal, uv: uvOf(face, point) };
  };
  /** O meio da quina entre duas faces, no vértice dado. */
  const middle = (i: number, j: number, vertex: number) => {
    const normal = at(faces, i).normal.clone().add(at(faces, j).normal).normalize();
    const base = insetAt(i, vertex).clone().add(insetAt(j, vertex)).multiplyScalar(0.5);
    const lift = at(vertices, vertex).distanceTo(base) * 0.22;
    return { point: base.addScaledVector(normal, lift), normal };
  };

  faces.forEach((face, i) => {
    const corners = face.corners.map((vertex) => flat(i, vertex));
    for (let k = 1; k < corners.length - 1; k++) {
      triangle(at(corners, 0), at(corners, k), at(corners, k + 1));
    }
  });
  for (let i = 0; i < faces.length; i++) {
    for (let j = i + 1; j < faces.length; j++) {
      const shared = at(faces, i).corners.filter((v) => at(faces, j).corners.includes(v));
      if (shared.length !== 2) continue;
      const [a, b] = shared as [number, number];
      const middleA = middle(i, j, a);
      const middleB = middle(i, j, b);
      for (const face of [i, j]) {
        const ma = { ...middleA, uv: uvOf(face, insetAt(face, a)) };
        const mb = { ...middleB, uv: uvOf(face, insetAt(face, b)) };
        triangle(flat(face, a), flat(face, b), mb);
        triangle(flat(face, a), mb, ma);
      }
    }
  }
  vertices.forEach((vertex, index) => {
    const around = faces.flatMap((face, i) => (face.corners.includes(index) ? [i] : []));
    const axis = vertex.clone().normalize();
    const first = at(faces, at(around, 0)).normal;
    const x = first.clone().addScaledVector(axis, -first.dot(axis)).normalize();
    const y = axis.clone().cross(x);
    const angle = (i: number) => Math.atan2(at(faces, i).normal.dot(y), at(faces, i).normal.dot(x));
    around.sort((p, q) => angle(p) - angle(q));
    const center = around
      .reduce((sum, i) => sum.add(insetAt(i, index)), new Vector3())
      .divideScalar(around.length);
    const tip = center.addScaledVector(axis, vertex.distanceTo(center) * 0.35);
    around.forEach((i, k) => {
      const j = at(around, (k + 1) % around.length);
      const { uv } = flat(i, index);
      const edge = { ...middle(i, j, index), uv };
      const top = { point: tip, normal: axis, uv };
      triangle(flat(i, index), edge, top);
      triangle(edge, { ...flat(j, index), uv }, top);
    });
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}

/** No d4 não há face para cima: vale a ponta de cima, e cada face leva os números das pontas. */
function marksOf(shape: DieShape, vertices: readonly Vector3[], faces: readonly DieFace[]) {
  if (shape !== 'd4') return faces.map(({ value, normal, up }) => ({ value, normal, up }));
  return vertices.map((vertex, i) => {
    const normal = vertex.clone().normalize();
    const other = at(vertices, (i + 1) % vertices.length).clone();
    return {
      value: i + 1,
      normal,
      up: other.addScaledVector(normal, -other.dot(normal)).normalize(),
    };
  });
}

const cache = new Map<DieShape, DieModel>();

export function dieModel(shape: DieShape): DieModel {
  let model = cache.get(shape);
  if (!model) {
    const raw = verticesOf(shape);
    const largest = Math.max(...raw.map((v) => v.length()));
    const vertices = raw.map((v) => v.multiplyScalar(RADIUS[shape] / largest));
    const faces = facesOf(shape, vertices);
    const grid = Math.ceil(Math.sqrt(faces.length));
    model = {
      shape,
      vertices,
      faces,
      marks: marksOf(shape, vertices, faces),
      geometry: beveled(shape, vertices, faces, grid),
      grid,
      inner: at(faces, 0).normal.dot(at(faces, 0).center),
      outer: RADIUS[shape],
    };
    cache.set(shape, model);
  }
  return model;
}

/** O que vai gravado no número `value` deste dado: o rótulo do sistema, ou o número. */
export function dieText(die: Pick<VisualDie, 'shape' | 'labels' | 'tens'>, value: number): string {
  return die.labels?.[value - 1] ?? faceLabel(die.shape, value, die.tens);
}

/** O número para cima nesta rotação, e o quanto o dado está reto (1 = apoiado na face). */
export function readDie(shape: DieShape, rotation: Quaternion): { mark: DieMark; upright: number } {
  let best: { mark: DieMark; upright: number } | null = null;
  for (const mark of dieModel(shape).marks) {
    const upright = mark.normal.clone().applyQuaternion(rotation).y;
    if (!best || upright > best.upright) best = { mark, upright };
  }
  return best as { mark: DieMark; upright: number };
}

const frame = (normal: Vector3, up: Vector3) =>
  new Matrix4().makeBasis(up.clone().cross(normal).normalize(), up.clone(), normal);

/**
 * Giro de simetria do dado que põe o número `value` onde está `mark`. O formato continua
 * ocupando o mesmo lugar no espaço: só muda qual número está em cada face.
 */
export function swapTo(shape: DieShape, mark: DieMark, value: number): Quaternion {
  const wanted = dieModel(shape).marks.find((m) => m.value === value);
  if (!wanted) throw new Error(`O ${shape} não tem o número ${value}.`);
  const from = frame(wanted.normal, wanted.up).transpose();
  return new Quaternion().setFromRotationMatrix(frame(mark.normal, mark.up).multiply(from));
}

/** Rotação que deixa o número `value` para cima e de pé para quem olha, girado em `turn`. */
export function restingRotation(shape: DieShape, value: number, turn = 0): Quaternion {
  const mark = dieModel(shape).marks.find((m) => m.value === value);
  if (!mark) throw new Error(`O ${shape} não tem o número ${value}.`);
  const top = new Vector3(0, 1, 0);
  const lying = new Quaternion().setFromUnitVectors(mark.normal, top);
  const up = mark.up.clone().applyQuaternion(lying);
  // De pé: o alto do número aponta para longe de quem olha (−Z).
  const angle = Math.atan2(-up.x, -up.z);
  return new Quaternion().setFromAxisAngle(top, -angle + turn).multiply(lying);
}
