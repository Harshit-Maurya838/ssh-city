const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Goes a little too far and comes back. */
const back = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

export const SLABS = 8;
/** Low enough for the sea to hide the railings too. */
const LOWERED = -2.2;

/**
 * Height of one slab. `raised` goes from 0 to 1 for the whole bridge. Slabs rise
 * one after another from the laptop, and sink one after another from the tower.
 */
export function slabHeight(index: number, raised: number, rising: boolean) {
  const time = rising ? raised : 1 - raised;
  const turn = rising ? index : SLABS - 1 - index;
  const own = clamp(time * (1 + 0.09 * SLABS) - turn * 0.09);
  return LOWERED * (rising ? 1 - back(own) : own);
}

/** Size of one tunnel ring. They grow one after another and shrink together. */
export function ringSize(index: number, sealed: number, sealing: boolean) {
  return sealing ? back(clamp(sealed * 1.8 - index * 0.1)) : sealed;
}
