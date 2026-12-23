import { expect, test } from "vitest";
import { avoid, overlaps, placeLabel } from "./place-label";

const picture = { width: 400, height: 300 };
const label = { width: 100, height: 20 };

test("a tag is centred on its point", () => {
  expect(placeLabel({ x: 0, y: 0 }, label, picture, "tag")).toEqual({
    x: 150,
    y: 140,
  });
});

test("a bubble sits above its point", () => {
  expect(placeLabel({ x: 0, y: 0 }, label, picture, "bubble")).toEqual({
    x: 150,
    y: 122,
  });
});

test("labels stay inside the picture and below the title", () => {
  expect(placeLabel({ x: -2, y: 2 }, label, picture, "tag")).toEqual({
    x: 8,
    y: 64,
  });
  expect(placeLabel({ x: 2, y: -2 }, label, picture, "bubble")).toEqual({
    x: 292,
    y: 272,
  });
});

test("in a very short picture the bottom edge wins over the title", () => {
  const short = { width: 400, height: 70 };
  expect(placeLabel({ x: 0, y: 0 }, label, short, "tag").y).toBe(42);
});

test("a bubble never covers a badge, wherever they are", () => {
  // The city on a 640px high phone, with the widest bubble there.
  const phone = { width: 360, height: 211 };
  const bubble = { width: 140, height: 62 };
  for (let x = 0; x <= 324; x += 9) {
    for (let y = 0; y <= 175; y += 7) {
      const badge = { x, y, width: 36, height: 36 };
      for (const pointX of [-1, 0, 0.3, 1]) {
        for (const pointY of [-1, 0, 1]) {
          const start = placeLabel({ x: pointX, y: pointY }, bubble, phone, "bubble");
          const end = { ...avoid({ ...start, ...bubble }, [badge], phone), ...bubble };
          expect(overlaps(end, badge)).toBe(false);
          expect(end.x).toBeGreaterThanOrEqual(8);
          expect(end.x + end.width).toBeLessThanOrEqual(352);
        }
      }
    }
  }
});

test("a bubble that covers nothing stays where it is", () => {
  const bubble = { x: 100, y: 100, width: 50, height: 20 };
  const badge = { x: 200, y: 100, width: 36, height: 36 };
  expect(avoid(bubble, [badge], { width: 400, height: 300 })).toBe(bubble);
});
