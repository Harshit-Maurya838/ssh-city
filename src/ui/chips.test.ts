import { expect, test } from "vitest";
import { addWord } from "./chips";

const tap = (value: string, ...words: string[]) =>
  words.reduce((text, word) => addWord(text, { text: word }), value);

test("tapping the words in order writes a correct command", () => {
  expect(tap("", "ssh", "asha", "@", "tower.ssh.site")).toBe(
    "ssh asha@tower.ssh.site",
  );
});

test.each([
  ["ssh ", "asha", "ssh asha"],
  ["ssh asha ", "@", "ssh asha@"],
  ["ssh asha@ ", "tower", "ssh asha@tower"],
  ["  ", "ssh", "ssh"],
])("'%s' and '%s' become '%s'", (value, word, result) => {
  expect(tap(value, word)).toBe(result);
});

test("a replace chip takes the place of the typed text", () => {
  expect(addWord("man", { text: "mango-42", replace: true })).toBe("mango-42");
});
