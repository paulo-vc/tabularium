import type { StoryGraph } from '@tabula/domain';
import type { Point, View } from '@/lib/canvas-view';

/** Onde cada nota do grafo está e para onde vai. */
export type Layout = ReadonlyMap<string, Point & { vx: number; vy: number }>;

const SPRING = 120;
const REPULSION = 9000;
const GRAVITY = 0.035;

/** As notas novas entram numa espiral; as que já estavam continuam no lugar. */
export function seedLayout(graph: StoryGraph, previous?: Layout): Layout {
  return new Map(
    graph.nodes.map((node, index) => {
      const radius = 26 * Math.sqrt(index + 0.5);
      const angle = index * 2.39996;
      return [
        node.id,
        previous?.get(node.id) ?? {
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius,
          vx: 0,
          vy: 0,
        },
      ];
    }),
  );
}

/**
 * Um passo da arrumação: as notas se afastam, as ligadas se puxam e tudo tende ao centro.
 * `heat` (de 1 a 0) diminui o quanto elas andam.
 */
export function stepLayout(
  layout: Layout,
  graph: StoryGraph,
  heat: number,
  held?: { id: string; at: Point } | null,
): Layout {
  const bodies = graph.nodes.map((node) => {
    const body = layout.get(node.id) ?? { x: 0, y: 0, vx: 0, vy: 0 };
    return { id: node.id, ...body, fx: -body.x * GRAVITY, fy: -body.y * GRAVITY };
  });
  for (const [index, a] of bodies.entries()) {
    for (const b of bodies.slice(index + 1)) {
      // Duas no mesmo ponto se afastam para lados fixos.
      const dx = a.x - b.x || 0.5;
      const dy = a.y - b.y || 0.5;
      const push = REPULSION / Math.max(200, dx * dx + dy * dy);
      const distance = Math.hypot(dx, dy);
      a.fx += (dx / distance) * push;
      a.fy += (dy / distance) * push;
      b.fx -= (dx / distance) * push;
      b.fy -= (dy / distance) * push;
    }
  }
  const byId = new Map(bodies.map((body) => [body.id, body]));
  for (const { from, to } of graph.edges) {
    const a = byId.get(from);
    const b = byId.get(to);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy) || 1;
    const pull = (distance - SPRING) * 0.06;
    a.fx += (dx / distance) * pull;
    a.fy += (dy / distance) * pull;
    b.fx -= (dx / distance) * pull;
    b.fy -= (dy / distance) * pull;
  }
  return new Map(
    bodies.map(({ id, x, y, vx, vy, fx, fy }) => {
      if (held?.id === id) return [id, { ...held.at, vx: 0, vy: 0 }];
      const next = { vx: (vx + fx * heat) * 0.6, vy: (vy + fy * heat) * 0.6 };
      return [id, { x: x + next.vx, y: y + next.vy, ...next }];
    }),
  );
}

/** Arruma de uma vez, antes de mostrar. Quanto mais notas, menos passos. */
export function settleLayout(graph: StoryGraph, previous?: Layout): Layout {
  const steps = Math.max(20, Math.min(220, Math.round(2e6 / (graph.nodes.length ** 2 + 1))));
  let layout = seedLayout(graph, previous);
  for (let step = 0; step < steps; step++) layout = stepLayout(layout, graph, 1 - step / steps);
  return layout;
}

/** Enquadra tudo, com folga para os nomes. */
export function fitLayout(layout: Layout, width: number, height: number): View {
  const points = [...layout.values()];
  if (points.length === 0) return { x: width / 2, y: height / 2, zoom: 1 };
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const zoom = Math.max(
    0.25,
    Math.min(1.6, (width - 160) / (right - left || 1), (height - 110) / (bottom - top || 1)),
  );
  return {
    zoom,
    x: width / 2 - ((left + right) / 2) * zoom,
    y: height / 2 - ((top + bottom) / 2) * zoom,
  };
}
