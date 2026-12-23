import { expect, test } from "vitest";
import { words } from "./words";

test("every slug is unique and safe in a URL", () => {
  const slugs = words.map((word) => word.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("every level teaches some words", () => {
  expect(new Set(words.map((word) => word.level))).toEqual(new Set([1, 2, 3, 4]));
});

test.each(words)("related words of $slug exist", ({ slug, related }) => {
  expect(related.length).toBeGreaterThan(0);
  expect(new Set(related).size).toBe(related.length);
  expect(related).not.toContain(slug);
  expect(words.map((word) => word.slug)).toEqual(
    expect.arrayContaining(related),
  );
});
