export interface Point {
  x: number;
  y: number;
}
/** O que se vê do canvas: o deslocamento, em pixels da tela, e a ampliação. */
export interface View extends Point {
  zoom: number;
}

export const CARD_WIDTH = 184;
/** Altura de referência, para enquadrar: a de verdade varia com o texto. */
const CARD_HEIGHT = 130;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2;

const clampZoom = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

/** De um ponto da tela (dentro da moldura do canvas) para um ponto do canvas. */
export const toCanvas = (view: View, point: Point): Point => ({
  x: (point.x - view.x) / view.zoom,
  y: (point.y - view.y) / view.zoom,
});

/** Amplia ou reduz sem tirar do lugar o ponto `at` da tela. */
export function zoomAt(view: View, at: Point, factor: number): View {
  const zoom = clampZoom(view.zoom * factor);
  const fixed = toCanvas(view, at);
  return { zoom, x: at.x - fixed.x * zoom, y: at.y - fixed.y * zoom };
}

/** Enquadra todos os cartões na moldura, sem ampliar além do tamanho normal. */
export function fitView(spots: readonly Point[], width: number, height: number): View {
  if (spots.length === 0) return { x: width / 2, y: height / 2, zoom: 1 };
  const left = Math.min(...spots.map((s) => s.x));
  const top = Math.min(...spots.map((s) => s.y));
  const right = Math.max(...spots.map((s) => s.x)) + CARD_WIDTH;
  const bottom = Math.max(...spots.map((s) => s.y)) + CARD_HEIGHT;
  const margin = 40;
  const zoom = clampZoom(
    Math.min(1, (width - margin * 2) / (right - left), (height - margin * 2) / (bottom - top)),
  );
  return {
    zoom,
    x: (width - (left + right) * zoom) / 2,
    y: (height - (top + bottom) * zoom) / 2,
  };
}

/** Um cartão no meio da moldura, no tamanho normal. */
export const centerView = (spot: Point, width: number, height: number): View => ({
  zoom: 1,
  x: width / 2 - spot.x - CARD_WIDTH / 2,
  y: height / 2 - spot.y - CARD_HEIGHT / 2,
});

/** Um lugar perto de `wanted` em que o cartão novo não cobre outro. */
export function freeSpot(spots: readonly Point[], wanted: Point): Point {
  const free = (spot: Point) =>
    !spots.some(
      (other) =>
        Math.abs(other.x - spot.x) < CARD_WIDTH && Math.abs(other.y - spot.y) < CARD_HEIGHT,
    );
  if (free(wanted)) return wanted;
  // Em volta do ponto pedido, cada vez mais longe.
  for (let ring = 1; ring <= 6; ring++) {
    for (let side = 0; side < 8; side++) {
      const angle = (side * Math.PI) / 4;
      const spot = {
        x: wanted.x + Math.round(Math.cos(angle)) * ring * (CARD_WIDTH + 30),
        y: wanted.y + Math.round(Math.sin(angle)) * ring * (CARD_HEIGHT + 40),
      };
      if (free(spot)) return spot;
    }
  }
  return wanted;
}

/** O fio, do alfinete de um cartão ao de outro, um pouco caído. */
export function threadPath(from: Point, to: Point): { path: string; middle: Point } {
  const a = { x: from.x + CARD_WIDTH / 2, y: from.y };
  const b = { x: to.x + CARD_WIDTH / 2, y: to.y };
  const sag = Math.min(40, Math.hypot(b.x - a.x, b.y - a.y) * 0.08);
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return {
    path: `M${a.x} ${a.y} Q${middle.x} ${middle.y + sag * 2} ${b.x} ${b.y}`,
    middle: { x: middle.x, y: middle.y + sag },
  };
}
