import {
  KEY,
  NOTE,
  NOTE_AT_DOOR,
  PADLOCK,
  PADLOCK_AT_DOOR,
  SAVED_BADGE,
  TOWER_BADGE,
} from "./places";

type Point = { x: number; y: number; z: number };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Goes a little too far and comes back. */
export const back = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/** Starts and ends slowly. */
export const smooth = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

/** Starts fast and ends slowly. */
export const settle = (t: number) => 1 - (1 - t) ** 3;

export const mix = (from: number, to: number, t: number) =>
  from + (to - from) * t;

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

/** A point on the way between two places. `rise` is the height of the curve. */
const fly = (from: Point, to: Point, flight: number, rise = 0) => ({
  x: mix(from.x, to.x, flight),
  y: mix(from.y, to.y, flight) + Math.sin(flight * Math.PI) * rise,
  z: mix(from.z, to.z, flight),
});

/** The saved badge flies from the tower (0) to the laptop (1). */
export const savedBadgeAt = (flight: number) =>
  fly(TOWER_BADGE, SAVED_BADGE, flight, 1.6);

/** The padlock and the note fly from the laptop (0) to the door (1). */
export const padlockAt = (flight: number) =>
  fly(PADLOCK, PADLOCK_AT_DOOR, flight, 1.2);
export const noteAt = (flight: number) => fly(NOTE, NOTE_AT_DOOR, flight);

/** The key only ever moves up and down. */
export const keyAt = (dip: number) => ({ ...KEY, y: mix(KEY.y, 3.7, dip) });
