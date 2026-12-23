import { expect, test } from "vitest";
import { placeLabel } from "./place-label";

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
