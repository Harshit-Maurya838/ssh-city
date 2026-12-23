import { expect, test } from "vitest";
import { frame } from "./frame";

const shapes = [
  ["small phone", 360, 275],
  ["tall phone", 390, 844],
  ["tablet", 768, 1024],
  ["laptop", 970, 800],
  ["wide screen", 1920, 1080],
] as const;

for (const [name, width, height] of shapes) {
  test(`${name}: nothing is stretched and the town fits`, () => {
    for (const intro of [false, true]) {
      const { left, right, top, bottom } = frame(width, height, intro);
      expect((right - left) / (top - bottom)).toBeCloseTo(width / height);
      expect(right - left).toBeGreaterThanOrEqual(19.2 - 1e-9);
      expect(top - bottom).toBeGreaterThanOrEqual(16 - 1e-9);
    }
  });
}

test("a level is centred on a laptop", () => {
  const { left, right, top, bottom } = frame(1000, 1000, false);
  expect([left, right, top, bottom]).toEqual([-9.7, 9.7, 9.7, -9.7]);
});

test("a level on a phone gets a little more room on top", () => {
  const { left, right, top, bottom } = frame(400, 400, false);
  expect([left, right]).toEqual([-10.4, 10.4]);
  expect(top).toBeCloseTo(10.4 * 1.07);
  expect(bottom).toBeCloseTo(-10.4 * 0.93);
});

test("the home page moves the town away from its text", () => {
  const wide = frame(1600, 800, true);
  expect(wide.left).toBeCloseTo(-16.8 * 1.12);
  expect(wide.top).toBeCloseTo(8.4 * 1.03);

  const tall = frame(400, 800, true);
  expect(tall.left).toBeCloseTo(-9.6);
  expect(tall.top).toBeCloseTo(19.2 * 0.66);
});

test("sideways phones keep the left 46% of the home page free", () => {
  for (const [width, height] of [
    [844, 390],
    [932, 430],
    [568, 320],
  ]) {
    const { left, right } = frame(width, height, true);
    expect(right).toBeCloseTo(10);
    // The laptop island and its ripples start 9.4 units left of the centre.
    expect((-9.4 - left) / (right - left)).toBeGreaterThan(0.46);
  }
});

test("a low laptop window is not a sideways phone", () => {
  const { left, right } = frame(1280, 600, true);
  expect(left + right).toBeCloseTo(-0.12 * (right - left));
});

test("on a phone the archive gets more space, on a laptop nothing changes", () => {
  const phone = frame(360, 211, false, true);
  expect(phone.top).toBeGreaterThan(frame(360, 211, false).top);
  expect(phone.bottom).toBeCloseTo(frame(360, 211, false).bottom, 1);
  expect(frame(845, 720, false, true)).toEqual(frame(845, 720, false));
});
