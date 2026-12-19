import { describe, expect, it } from 'vitest';
import { fitView, freeSpot, toCanvas, zoomAt } from '@/lib/canvas-view';
import { applyMark } from './text-marks';

describe('vista do canvas', () => {
  it('amplia sem tirar do lugar o ponto do mouse, dentro dos limites', () => {
    const view = { x: 30, y: -10, zoom: 1 };
    const at = { x: 200, y: 120 };
    const closer = zoomAt(view, at, 1.5);
    expect(toCanvas(closer, at).x).toBeCloseTo(toCanvas(view, at).x);
    expect(toCanvas(closer, at).y).toBeCloseTo(toCanvas(view, at).y);
    expect(zoomAt(view, at, 100).zoom).toBe(2);
    expect(zoomAt(view, at, 0.001).zoom).toBe(0.25);
  });

  it('enquadra todos os cartões', () => {
    const spots = [
      { x: -900, y: -400 },
      { x: 1200, y: 700 },
    ];
    const view = fitView(spots, 800, 500);
    for (const spot of spots) {
      const x = spot.x * view.zoom + view.x;
      const y = spot.y * view.zoom + view.y;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(800);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(500);
    }
  });

  it('acha um lugar livre para o cartão novo', () => {
    const wanted = { x: 0, y: 0 };
    expect(freeSpot([], wanted)).toEqual(wanted);
    expect(freeSpot([wanted], wanted)).not.toEqual(wanted);
  });
});

describe('formatação do texto', () => {
  it('põe e tira negrito e itálico, sem confundir os dois', () => {
    const bold = applyMark('a casa', 2, 6, 'negrito');
    expect(bold).toEqual({ text: 'a **casa**', from: 4, to: 8 });
    expect(applyMark(bold.text, bold.from, bold.to, 'negrito').text).toBe('a casa');
    expect(applyMark(bold.text, bold.from, bold.to, 'italico').text).toBe('a ***casa***');
  });

  it('faz lista e título nas linhas tocadas pela seleção, e desfaz', () => {
    const list = applyMark('um\ndois\ntrês', 1, 5, 'lista');
    expect(list.text).toBe('- um\n- dois\ntrês');
    expect(applyMark(list.text, list.from, list.to, 'lista').text).toBe('um\ndois\ntrês');
    expect(applyMark('- um', 4, 4, 'titulo').text).toBe('## um');
  });
});
