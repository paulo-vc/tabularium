import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  type Material,
} from 'three';
import { TABLE_APOTHEM } from './throw';

/**
 * A mesinha: um hexágono de grafite com o friso na cor do sistema, cantoneiras de latão (as
 * marcas de registro do app) e, no feltro, o astrolábio do Tabularium gravado.
 */

type Point = readonly [number, number];

const COS = Math.cos(Math.PI / 6);
const BONE = '#a39b8d';
/** Altura da moldura sobre o feltro. */
const RIM = 1;

/** Canto `k` do hexágono com o apótema dado, e a altura. */
function corner(apothem: number, k: number, height: number): Vector3 {
  const angle = (Math.PI / 3) * k;
  const radius = apothem / COS;
  return new Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
}

/** Anel hexagonal a partir de um perfil [apótema, altura][]: cada trecho é uma faixa plana. */
function ring(profile: readonly Point[], repeat = 1): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, y0] = profile[i] as Point;
    const [r1, y1] = profile[i + 1] as Point;
    for (let k = 0; k < 6; k++) {
      const a = corner(r0, k, y0);
      const b = corner(r0, k + 1, y0);
      const c = corner(r1, k + 1, y1);
      const d = corner(r1, k, y1);
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const inner = (a.distanceTo(b) / 2) * repeat;
      const outer = (d.distanceTo(c) / 2) * repeat;
      const quad = [
        [a, -inner, 0],
        [b, inner, 0],
        [c, outer, 1],
        [a, -inner, 0],
        [c, outer, 1],
        [d, -outer, 1],
      ] as const;
      for (const [point, u, v] of quad) {
        positions.push(point.x, point.y, point.z);
        normals.push(normal.x, normal.y, normal.z);
        uvs.push(u, v);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return geometry;
}

function canvas(width: number, height = width): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element.getContext('2d') as CanvasRenderingContext2D;
}

function noise(context: CanvasRenderingContext2D, base: number, amount: number): void {
  const { width, height } = context.canvas;
  const image = context.createImageData(width, height);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = base + (Math.random() - 0.5) * amount;
    image.data.fill(value, i, i + 3);
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}

/** Hachura diagonal, como a dos títulos do app. */
function hatch(color: string, width: number): CanvasTexture {
  const context = canvas(256, 64);
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 256, 64);
  context.strokeStyle = color;
  context.lineWidth = width;
  for (let x = -64; x < 320; x += 16) {
    context.beginPath();
    context.moveTo(x, 64);
    context.lineTo(x + 64, 0);
    context.stroke();
  }
  const texture = new CanvasTexture(context.canvas);
  texture.wrapS = RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** O desenho do feltro: anéis do astrolábio, marcas de grau, pontos e o hexágono da marca. */
function engrave(
  context: CanvasRenderingContext2D,
  accent: string,
  bone: string,
  weight: number,
): void {
  const center = context.canvas.width / 2;
  const unit = (center * COS) / TABLE_APOTHEM;
  const turn = Math.PI * 2;
  const at = (angle: number, radius: number): Point => [
    center + Math.cos(angle) * radius * unit,
    center + Math.sin(angle) * radius * unit,
  ];
  const stroke = (color: string, width: number) => {
    context.strokeStyle = color;
    context.lineWidth = width * weight * unit;
    context.stroke();
  };
  const line = (from: Point, to: Point, color: string, width: number) => {
    context.beginPath();
    context.moveTo(...from);
    context.lineTo(...to);
    stroke(color, width);
  };
  const circle = (radius: number, width: number) => {
    context.beginPath();
    context.arc(center, center, radius * unit, 0, turn);
    stroke(bone, width);
  };
  const polygon = (sides: number, radius: number, start: number, color: string, width: number) => {
    context.beginPath();
    for (let i = 0; i < sides; i++) context.lineTo(...at(start + (turn * i) / sides, radius));
    context.closePath();
    stroke(color, width);
  };

  circle(3.75, 0.03);
  circle(3.52, 0.018);
  for (let i = 0; i < 120; i++) {
    const angle = (turn * i) / 120;
    const inner = i % 10 === 0 ? 3.2 : i % 5 === 0 ? 3.33 : 3.42;
    line(at(angle, inner), at(angle, 3.52), bone, i % 10 === 0 ? 0.035 : 0.018);
  }
  context.setLineDash([0.03 * unit, 0.15 * unit]);
  circle(2.75, 0.03);
  context.setLineDash([]);
  for (let i = 0; i < 12; i++) {
    const main = i % 3 === 0;
    context.fillStyle = main ? accent : bone;
    context.beginPath();
    context.arc(...at((turn * i) / 12 + turn / 24, 2.75), (main ? 0.11 : 0.07) * unit, 0, turn);
    context.fill();
  }
  circle(2.15, 0.018);
  polygon(6, 1.62, turn / 12, accent, 0.05);
  polygon(6, 1.42, turn / 12, accent, 0.02);
  polygon(3, 0.92, -turn / 4, accent, 0.05);
  for (let i = 0; i < 3; i++) {
    const angle = -turn / 4 + (turn * i) / 3;
    line(at(angle, 0.92), at(angle, 1.42), accent, 0.025);
  }
  // Moldura gravada perto da parede.
  polygon(6, (TABLE_APOTHEM - 0.42) / COS, 0, bone, 0.03);
  polygon(6, (TABLE_APOTHEM - 0.6) / COS, 0, bone, 0.015);
}

/** O hexágono do feltro, com o desenho inteiro cabendo na textura. */
function feltGeometry(): BufferGeometry {
  const radius = (TABLE_APOTHEM + 0.02) / COS;
  const hexagon = new Shape();
  for (let k = 0; k < 6; k++) {
    const angle = (Math.PI / 3) * k;
    const point = [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
    if (k === 0) hexagon.moveTo(...point);
    else hexagon.lineTo(...point);
  }
  const geometry = new ShapeGeometry(hexagon);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const span = (2 * TABLE_APOTHEM) / COS;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / span, 0.5 + position.getY(i) / span);
  }
  return geometry;
}

/** Riscos de metal escovado, para o relevo da moldura. */
function brushed(): CanvasTexture {
  const context = canvas(512, 128);
  noise(context, 150, 40);
  context.globalAlpha = 0.5;
  for (let i = 0; i < 300; i++) {
    context.fillStyle = Math.random() < 0.5 ? '#777' : '#bbb';
    context.fillRect(Math.random() * 512, Math.random() * 128, 60 + Math.random() * 200, 1);
  }
  const texture = new CanvasTexture(context.canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(0.25, 1);
  return texture;
}

export interface DiceTableModel {
  group: Group;
  /** Muda a cor do friso e dos detalhes gravados (a do sistema). */
  setAccent(color: string): void;
  dispose(): void;
}

/** @param size Lado da textura do feltro (menor nos celulares). */
export function createTableModel(accent: string, size = 1536): DiceTableModel {
  const group = new Group();
  const add = (geometry: BufferGeometry, material: Material, parent = group) => {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const fiber = canvas(512);
  noise(fiber, 128, 120);
  const drawing = canvas(size);
  const relief = canvas(size);
  const map = new CanvasTexture(drawing.canvas);
  const bumpMap = new CanvasTexture(relief.canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = bumpMap.anisotropy = 8;
  const felt = add(
    feltGeometry(),
    new MeshStandardMaterial({ map, bumpMap, bumpScale: 1.6, roughness: 0.94 }),
  );
  felt.rotation.x = -Math.PI / 2;
  felt.castShadow = false;

  const graphite = new MeshStandardMaterial({
    color: 0x37332f,
    roughness: 0.62,
    metalness: 0.35,
    envMapIntensity: 0.5,
    bumpMap: brushed(),
    bumpScale: 0.25,
  });
  const dark = new MeshStandardMaterial({ color: 0x1e1c1a, roughness: 0.75, metalness: 0.3 });
  const trim = new MeshStandardMaterial({
    emissiveIntensity: 0.3,
    roughness: 0.5,
    metalness: 0.2,
    envMapIntensity: 0.4,
  });
  const lines = hatch('#8a8580', 6);
  lines.colorSpace = SRGBColorSpace;
  const hatched = new MeshStandardMaterial({
    color: 0x332f2b,
    map: lines,
    bumpMap: hatch('#000', 7),
    bumpScale: 1.5,
    roughness: 0.66,
    metalness: 0.3,
    envMapIntensity: 0.5,
  });
  const brass = new MeshStandardMaterial({
    color: 0x8a8378,
    roughness: 0.45,
    metalness: 0.6,
    envMapIntensity: 0.7,
  });

  // A moldura, de dentro para fora: [distância da parede, altura].
  const frame: [Material, Point[], number?][] = [
    [dark, [[0, 0], [0, RIM - 0.14]]], // prettier-ignore
    [graphite, [[0, RIM - 0.14], [0.14, RIM], [0.26, RIM]]], // prettier-ignore
    [dark, [[0.26, RIM], [0.28, RIM - 0.07]]], // prettier-ignore
    [trim, [[0.28, RIM - 0.07], [0.36, RIM - 0.07]]], // prettier-ignore
    [dark, [[0.36, RIM - 0.07], [0.38, RIM]]], // prettier-ignore
    [graphite, [[0.38, RIM], [0.5, RIM]]], // prettier-ignore
    [hatched, [[0.5, RIM], [0.78, RIM]], 0.3], // prettier-ignore
    [graphite, [[0.78, RIM], [1, RIM], [1.16, RIM - 0.16], [1.2, -0.2]]], // prettier-ignore
  ];
  for (const [material, profile, repeat] of frame) {
    add(
      ring(
        profile.map(([out, height]) => [TABLE_APOTHEM + out, height]),
        repeat,
      ),
      material,
    );
  }

  const bar = new BoxGeometry(0.16, 0.09, 1.15);
  const bolt = new CylinderGeometry(0.17, 0.19, 0.16, 6);
  const slot = new BoxGeometry(0.3, 0.06, 1.3);
  const light = new BoxGeometry(0.07, 0.075, 1);
  for (let k = 0; k < 6; k++) {
    // Cantoneira com parafuso sextavado.
    const angle = (Math.PI / 3) * k;
    const bracket = new Group();
    for (const side of [-1, 1]) {
      const arm = add(bar, brass, bracket);
      arm.position.set(-0.42, 0, side * 0.56);
      arm.rotation.y = (-side * Math.PI) / 6;
    }
    const screw = add(bolt, brass, bracket);
    screw.position.set(-0.2, 0.06, 0);
    screw.rotation.y = Math.PI / 6;
    bracket.position.copy(corner(TABLE_APOTHEM + 1, k, RIM + 0.02));
    bracket.rotation.y = -angle;
    group.add(bracket);
    // Encaixe iluminado no meio do lado.
    const middle = angle + Math.PI / 6;
    const out = TABLE_APOTHEM + 0.64;
    for (const piece of [add(slot, dark), add(light, trim)]) {
      piece.castShadow = false;
      piece.position.set(Math.cos(middle) * out, RIM + 0.005, Math.sin(middle) * out);
      piece.rotation.y = -middle;
    }
  }

  relief.fillStyle = relief.createPattern(fiber.canvas, 'repeat') as CanvasPattern;
  relief.fillRect(0, 0, size, size);
  engrave(relief, '#000', '#000', 1.3);
  const setAccent = (color: string) => {
    const half = size / 2;
    const cover = (fill: string | CanvasGradient | CanvasPattern) => {
      drawing.fillStyle = fill;
      drawing.fillRect(0, 0, size, size);
    };
    cover('#201f1d');
    const glow = drawing.createRadialGradient(half, half, 0, half, half, half);
    glow.addColorStop(0, 'rgba(255,246,232,.07)');
    glow.addColorStop(1, 'rgba(0,0,0,.35)');
    cover(glow);
    drawing.globalCompositeOperation = 'overlay';
    drawing.globalAlpha = 0.5;
    cover(drawing.createPattern(fiber.canvas, 'repeat') as CanvasPattern);
    drawing.globalCompositeOperation = 'source-over';
    drawing.globalAlpha = 0.62;
    engrave(drawing, color, BONE, 1);
    drawing.globalAlpha = 1;
    map.needsUpdate = true;
    trim.color.set(color);
    trim.emissive.set(color);
  };
  setAccent(accent);

  return {
    group,
    setAccent,
    dispose() {
      group.traverse((item) => {
        if (!(item instanceof Mesh)) return;
        (item.geometry as BufferGeometry).dispose();
        const material = item.material as MeshStandardMaterial;
        material.map?.dispose();
        material.bumpMap?.dispose();
        material.dispose();
      });
    },
  };
}
