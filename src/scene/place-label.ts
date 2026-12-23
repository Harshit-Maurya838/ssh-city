export type Size = { width: number; height: number };

/** Space kept free at the sides, and at the top for the level buttons. */
const EDGE = 8;
const TOP = 64;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The top left corner of a label, in pixels. `point` is a projected 3D point,
 * from -1 to 1 on both axes. A tag sits on its point, a caption hangs below it
 * and a bubble sits above it.
 */
export function placeLabel(
  point: { x: number; y: number },
  label: Size,
  picture: Size,
  kind: "tag" | "caption" | "bubble",
) {
  const x = (point.x * 0.5 + 0.5) * picture.width - label.width / 2;
  const y =
    (-point.y * 0.5 + 0.5) * picture.height -
    { tag: label.height / 2, caption: -3, bubble: label.height + 8 }[kind];
  return {
    x: clamp(x, EDGE, picture.width - label.width - EDGE),
    y: clamp(y, TOP, picture.height - label.height - EDGE),
  };
}

/** Space between a moved bubble and what it moved away from. */
const GAP = 8;

type Point = { x: number; y: number };
export type Rect = Point & Size;

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

/**
 * Moves a bubble next to the badges it would cover, as short a way as it can.
 * It stays put only if the picture has no free place next to a badge.
 */
export function avoid(bubble: Rect, badges: Rect[], picture: Size): Point {
  if (!badges.some((badge) => overlaps(bubble, badge))) return bubble;
  const { x, y, width, height } = bubble;
  const distance = (spot: Point) => Math.hypot(spot.x - x, spot.y - y);
  const free = badges
    .flatMap((badge) => [
      { x: badge.x + badge.width + GAP, y },
      { x: badge.x - width - GAP, y },
      { x, y: badge.y + badge.height + GAP },
      { x, y: badge.y - height - GAP },
    ])
    .filter(
      (spot) =>
        spot.x >= EDGE &&
        spot.x + width <= picture.width - EDGE &&
        spot.y >= TOP &&
        spot.y + height <= picture.height - EDGE &&
        !badges.some((badge) => overlaps({ ...spot, width, height }, badge)),
    );
  return free.sort((a, b) => distance(a) - distance(b))[0] ?? bubble;
}
