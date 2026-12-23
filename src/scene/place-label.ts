export type Size = { width: number; height: number };

/** Space kept free at the sides, and at the top for the level title. */
const EDGE = 8;
const TOP = 64;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The top left corner of a label, in pixels. `point` is a projected 3D point,
 * from -1 to 1 on both axes. A tag sits on its point, a bubble sits above it.
 */
export function placeLabel(
  point: { x: number; y: number },
  label: Size,
  picture: Size,
  kind: "tag" | "bubble",
) {
  const x = (point.x * 0.5 + 0.5) * picture.width - label.width / 2;
  const y =
    (-point.y * 0.5 + 0.5) * picture.height -
    (kind === "bubble" ? label.height + 8 : label.height / 2);
  return {
    x: clamp(x, EDGE, picture.width - label.width - EDGE),
    y: clamp(y, TOP, picture.height - label.height - EDGE),
  };
}
