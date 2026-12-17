import type { DiceFinish, VisualDie } from '@tabula/domain';
import {
  CanvasTexture,
  Color,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  type Texture,
  type Vector3,
} from 'three';
import { FINISHES, paintFinish } from './finish';
import { dieModel, dieText, FACE_IN_CELL, type DieFace } from './model';

/** Cor e acabamento de quem rola. */
export interface DiceLook {
  color: string;
  finish: DiceFinish;
}

/** A fonte dos números, a mesma dos títulos do app. */
export const DICE_FONT = "600 80px 'Barlow Condensed'";

const SIZE = 1024;
/** Quantos materiais ficam guardados para as próximas rolagens. */
const KEPT = 16;
/** Tamanho do número em relação à face. */
const TEXT_SCALE = { d6: 1.36, d8: 1.36, d10: 1.13, d12: 1.34, d20: 1.49 } as const;

/** Número escuro ou claro, conforme a cor do dado (escurecida pela textura, em `shade`). */
function inkFor(color: string, shade: number): string {
  const { r, g, b } = new Color(color);
  return (0.3 * r + 0.59 * g + 0.11 * b) * shade > 0.42 ? '#1b1a18' : '#f3ead7';
}

function canvas(): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = element.height = SIZE;
  return element.getContext('2d') as CanvasRenderingContext2D;
}

/** Manchas largas, um pouco mais claras e mais escuras que a cor: resina, não plástico. */
function marble(context: CanvasRenderingContext2D): void {
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * SIZE;
    const y = Math.random() * SIZE;
    const radius = 40 + Math.random() * 150;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    const tone = Math.random() < 0.5 ? '255,255,255' : '0,0,0';
    gradient.addColorStop(0, `rgba(${tone},${0.05 + Math.random() * 0.07})`);
    gradient.addColorStop(1, `rgba(${tone},0)`);
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

function write(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  turn = 0,
): void {
  context.save();
  context.translate(x, y);
  context.rotate(turn);
  context.font = `600 ${size}px 'Barlow Condensed', sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillText(text, 0, size * 0.35);
  // 6 e 9 levam um traço embaixo, como nos dados de verdade.
  if (text === '6' || text === '9') {
    context.fillRect(-size * 0.19, size * 0.45, size * 0.38, size * 0.08);
  }
  context.restore();
}

function textureOf(context: CanvasRenderingContext2D, color: boolean): Texture {
  const texture = new CanvasTexture(context.canvas);
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Do espaço do dado para o lugar da face na textura, puxado para o centro por `pull`. */
function onCell(
  face: DieFace,
  point: Vector3,
  pull: number,
  center: readonly [number, number],
  scale: number,
): [number, number] {
  const ray = point.clone().sub(face.center).multiplyScalar(pull);
  return [center[0] + ray.dot(face.right) * scale, center[1] - ray.dot(face.up) * scale];
}

/** Pinta a textura do dado (cor, acabamento e números) e o relevo dos números gravados. */
function paint(die: VisualDie, { color, finish }: DiceLook): MeshPhysicalMaterial {
  const { faces, grid, shape, vertices } = dieModel(die.shape);
  const look = FINISHES[finish];
  const cell = SIZE / grid;
  const ink = inkFor(color, look.shade);
  const base = canvas();
  const relief = canvas();
  base.fillStyle = color;
  base.fillRect(0, 0, SIZE, SIZE);
  const grain = paintFinish(finish);
  if (grain) {
    base.globalCompositeOperation = 'multiply';
    // Os veios da madeira, inteiros, disputariam com os números.
    base.globalAlpha = finish === 'madeira' ? 0.5 : 1;
    base.fillStyle = base.createPattern(grain, 'repeat') as CanvasPattern;
    base.fillRect(0, 0, SIZE, SIZE);
    base.globalCompositeOperation = 'source-over';
    base.globalAlpha = 1;
  } else {
    marble(base);
  }
  relief.fillStyle = '#fff';
  relief.fillRect(0, 0, SIZE, SIZE);

  faces.forEach((face, index) => {
    const center = [
      ((index % grid) + 0.5) * cell,
      (Math.floor(index / grid) + 0.5) * cell,
    ] as const;
    const scale = (FACE_IN_CELL * cell) / face.radius;
    const place = (corner: number, pull: number) =>
      onCell(face, vertices[corner] as Vector3, pull, center, scale);
    // Filete acompanhando a borda da face.
    base.strokeStyle = ink;
    base.globalAlpha = 0.38;
    base.lineWidth = cell * 0.011;
    base.beginPath();
    for (const corner of face.corners) base.lineTo(...place(corner, 0.79));
    base.closePath();
    base.stroke();
    base.globalAlpha = 1;

    base.fillStyle = ink;
    relief.fillStyle = '#000';
    for (const context of [base, relief]) {
      if (shape === 'd4') {
        // Cada ponta leva o seu número nas três faces que a tocam.
        for (const corner of face.corners) {
          const [x, y] = place(corner, 0.46);
          const text = dieText(die, corner + 1);
          const size = cell * (text.length > 1 ? 0.19 : 0.24);
          write(context, text, x, y, size, Math.atan2(x - center[0], center[1] - y));
        }
        continue;
      }
      const text = dieText(die, face.value);
      const fit = text.length > 2 ? 0.68 : text.length > 1 ? 0.88 : 1;
      const size = face.inner * scale * TEXT_SCALE[shape] * fit;
      write(context, text, center[0], center[1] + (shape === 'd10' ? cell * 0.02 : 0), size);
    }
  });

  const smooth = finish === 'liso';
  return new MeshPhysicalMaterial({
    map: textureOf(base, true),
    bumpMap: textureOf(relief, false),
    bumpScale: 2.2,
    roughness: smooth ? 0.5 : look.roughness,
    metalness: smooth ? 0 : look.metalness,
    clearcoat: smooth || finish === 'marmore' ? 0.35 : 0,
    clearcoatRoughness: 0.28,
    envMapIntensity: look.metalness > 0.5 ? 1.6 : 0.55,
    specularIntensity: 0.6,
  });
}

/** Materiais dos dados, reaproveitados entre as rolagens. */
export class DiceMaterials {
  readonly #kept = new Map<string, MeshPhysicalMaterial>();

  /** @param faded Dado descartado: meio transparente. */
  get(die: VisualDie, look: DiceLook, faded = false): MeshPhysicalMaterial {
    // Dado do sistema com cor fixa (ex.: Esperança e Medo) usa a dele.
    const own = { ...look, color: die.color ?? look.color };
    const key = JSON.stringify([die.shape, die.tens, die.labels, own.color, own.finish]);
    const solid = this.#reuse(key, () => paint(die, own));
    if (!faded) return solid;
    return this.#reuse(`${key}:descartado`, () => {
      const copy = solid.clone();
      copy.transparent = true;
      copy.opacity = 0.3;
      return copy;
    });
  }

  #reuse(key: string, create: () => MeshPhysicalMaterial): MeshPhysicalMaterial {
    const material = this.#kept.get(key) ?? create();
    // Volta para o fim da fila: o primeiro é sempre o que está há mais tempo sem uso.
    this.#kept.delete(key);
    this.#kept.set(key, material);
    return material;
  }

  /** Solta os mais antigos, menos os que estão na mesa. */
  trim(inUse: ReadonlySet<unknown>): void {
    for (const [key, material] of this.#kept) {
      if (this.#kept.size <= KEPT) return;
      if (!inUse.has(material)) this.#release(key, material);
    }
  }

  dispose(): void {
    for (const [key, material] of this.#kept) this.#release(key, material);
  }

  /** A cópia apagada divide as texturas com a original: só somem quando ninguém as usa. */
  #release(key: string, material: MeshPhysicalMaterial): void {
    this.#kept.delete(key);
    const shared = [...this.#kept.values()].some((other) => other.map === material.map);
    if (!shared) {
      material.map?.dispose();
      material.bumpMap?.dispose();
    }
    material.dispose();
  }
}
