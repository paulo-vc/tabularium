import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { dieModel, dieText, readDie, restingRotation, SIDES, swapTo } from './model';
import { simulateThrow, TABLE_APOTHEM, type ThrownDie } from './throw';
import type { DieShape } from '@tabula/domain';

const SHAPES = Object.keys(SIDES) as DieShape[];
const jitter = (amount: number) => (Math.random() - 0.5) * 2 * amount;

function thrown(shapes: readonly DieShape[]): ThrownDie[] {
  return shapes.map((shape, i) => ({
    shape,
    scale: 0.88,
    position: new Vector3(-3 + (i % 3) * 1.6, 3, -2 + Math.floor(i / 3) * 1.6),
    rotation: new Quaternion(jitter(1), jitter(1), jitter(1), jitter(1)).normalize(),
    velocity: new Vector3(18 + jitter(4), -2, 8 + jitter(4)),
    spin: new Vector3(jitter(14), jitter(9), jitter(14)),
  }));
}

describe('modelos dos dados', () => {
  it.each(SHAPES)('%s: uma face para cada número, e as opostas somam n + 1', (shape) => {
    const { marks } = dieModel(shape);
    const sides = SIDES[shape];
    expect(marks.map((mark) => mark.value).sort((a, b) => a - b)).toEqual(
      Array.from({ length: sides }, (_, i) => i + 1),
    );
    if (shape === 'd4') return;
    for (const mark of marks) {
      const opposite = marks.find((other) => other.normal.dot(mark.normal) < -0.999);
      expect(mark.value + (opposite?.value ?? NaN)).toBe(sides + 1);
    }
  });

  it.each(SHAPES)('%s: cada número pode ficar para cima, reto', (shape) => {
    for (let value = 1; value <= SIDES[shape]; value++) {
      const { mark, upright } = readDie(shape, restingRotation(shape, value, 0.4));
      expect(mark.value).toBe(value);
      expect(upright).toBeCloseTo(1, 5);
    }
  });

  it.each(SHAPES)('%s: a troca põe o número sorteado em cima sem mudar o formato', (shape) => {
    const { marks, vertices } = dieModel(shape);
    for (const landed of marks) {
      const rest = restingRotation(shape, landed.value);
      for (let value = 1; value <= SIDES[shape]; value++) {
        const swap = swapTo(shape, landed, value);
        expect(readDie(shape, rest.clone().multiply(swap)).mark.value).toBe(value);
        // Cada vértice cai exatamente no lugar de outro.
        for (const vertex of vertices) {
          const moved = vertex.clone().applyQuaternion(swap);
          expect(Math.min(...vertices.map((v) => v.distanceTo(moved)))).toBeLessThan(1e-3);
        }
      }
    }
  });

  it('o que vai gravado: o rótulo do sistema, as dezenas do d100 ou o número', () => {
    expect(dieText({ shape: 'd6', labels: ['−', '−', '0', '0', '+', '+'] }, 5)).toBe('+');
    expect(dieText({ shape: 'd10', tens: true }, 10)).toBe('00');
    expect(dieText({ shape: 'd10' }, 10)).toBe('0');
    expect(dieText({ shape: 'd20' }, 20)).toBe('20');
  });
});

describe('arremesso', () => {
  it.each([
    ['um d20', ['d20']],
    ['um de cada', SHAPES],
    ['doze d6', Array.from({ length: 12 }, () => 'd6' as const)],
  ] as const)('%s: todos param retos, no feltro, sem se sobrepor', (_, shapes) => {
    const { dice, settled } = simulateThrow(thrown(shapes));
    expect(settled).toBe(true);
    const ends = dice.map(({ frames, mark }, i) => {
      const [x, y, z, ...q] = frames.at(-1) as (typeof frames)[number];
      const shape = shapes[i] as DieShape;
      const read = readDie(shape, new Quaternion(...q));
      expect(read.mark).toBe(mark);
      expect(read.upright).toBeCloseTo(1, 4);
      expect(y).toBeCloseTo(dieModel(shape).inner * 0.88, 0);
      expect(Math.hypot(x, z)).toBeLessThan(TABLE_APOTHEM / Math.cos(Math.PI / 6));
      return { x, z, reach: dieModel(shape).inner * 0.88 };
    });
    ends.forEach((a, i) =>
      ends.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.reach + b.reach);
      }),
    );
  });
});
