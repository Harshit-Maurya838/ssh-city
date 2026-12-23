import { expect, test } from "vitest";
import { ringSize, SLABS, slabHeight } from "./motion";

const slabs = Array.from({ length: SLABS }, (_, index) => index);
const rings = [...slabs, SLABS];

test("both directions start and end in the same place", () => {
  for (const forward of [true, false]) {
    for (const index of slabs) {
      expect(slabHeight(index, 0, forward)).toBeCloseTo(-2.2);
      expect(slabHeight(index, 1, forward)).toBeCloseTo(0);
    }
    for (const index of rings) {
      expect(ringSize(index, 0, forward)).toBeCloseTo(0);
      expect(ringSize(index, 1, forward)).toBeCloseTo(1);
    }
  }
});

test("slabs rise from the laptop and sink from the tower", () => {
  const last = SLABS - 1;
  expect(slabHeight(0, 0.2, true)).toBeGreaterThan(slabHeight(last, 0.2, true));
  expect(slabHeight(last, 0.8, false)).toBeLessThan(slabHeight(0, 0.8, false));
  expect(slabHeight(0, 0.99, false)).toBeCloseTo(0);
});

test("rings grow one after another and shrink together", () => {
  expect(ringSize(0, 0.3, true)).toBeGreaterThan(ringSize(SLABS, 0.3, true));
  expect(ringSize(0, 0.3, false)).toBe(ringSize(SLABS, 0.3, false));
});
