/** The edges of the orthographic camera, chosen so the whole town fits. */
export function frame(width: number, height: number, intro: boolean) {
  const aspect = width / height;
  const narrow = !intro && width < 560;

  let minHalfWidth = narrow ? 10.4 : 9.7;
  let minHalfHeight = 8.5;
  if (intro) {
    minHalfWidth = aspect > 1 ? 11.6 : aspect > 0.65 ? 11.9 : 9.6;
    minHalfHeight = aspect > 1 ? 8.4 : 8;
  }
  const halfHeight = Math.max(minHalfHeight, minHalfWidth / aspect);
  const halfWidth = halfHeight * aspect;

  // The home page text sits left on wide screens and at the bottom on tall ones.
  const shiftX = intro && aspect > 1 ? -0.12 * halfWidth : 0;
  let shiftY = narrow ? 0.07 * halfHeight : 0;
  if (intro) shiftY = (aspect > 1 ? 0.03 : -0.34) * halfHeight;

  return {
    left: -halfWidth + shiftX,
    right: halfWidth + shiftX,
    top: halfHeight + shiftY,
    bottom: -halfHeight + shiftY,
  };
}
