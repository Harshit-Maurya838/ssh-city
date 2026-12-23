/**
 * The edges of the orthographic camera, chosen so the whole town fits. On phones
 * the archive needs more space, or the level buttons hide it.
 */
export function frame(
  width: number,
  height: number,
  intro: boolean,
  archive = false,
) {
  const aspect = width / height;
  const narrow = !intro && width < 560;
  // A phone held sideways, like the `sideways` variant in globals.css.
  const sideways = intro && aspect > 1 && height <= 500;

  let minHalfWidth = narrow ? 10.4 : 9.7;
  let minHalfHeight = narrow && archive ? 9.8 : 8.5;
  if (intro) {
    minHalfWidth = aspect > 1 ? 11.6 : aspect > 0.65 ? 11.9 : 9.6;
    minHalfHeight = aspect > 1 ? 8.4 : 8;
  }
  // Leaves 46% of the width for the home page text.
  if (sideways) minHalfWidth = 18.2;
  const halfHeight = Math.max(minHalfHeight, minHalfWidth / aspect);
  const halfWidth = halfHeight * aspect;

  // The home page text sits left on wide screens and at the bottom on tall ones.
  let shiftX = intro && aspect > 1 ? -0.12 * halfWidth : 0;
  // The town ends 10 units right of the centre. Put that at the right edge.
  if (sideways) shiftX = 10 - halfWidth;
  let shiftY = narrow ? (archive ? 1.9 : 0.07 * halfHeight) : 0;
  if (intro) shiftY = (aspect > 1 ? 0.03 : -0.34) * halfHeight;

  return {
    left: -halfWidth + shiftX,
    right: halfWidth + shiftX,
    top: halfHeight + shiftY,
    bottom: -halfHeight + shiftY,
  };
}
