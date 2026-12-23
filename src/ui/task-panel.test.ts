import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { RichText } from "./task-panel";

const html = (text: string) =>
  renderToStaticMarkup(createElement(RichText, { text })).replace(/ class="[^"]*"/g, "");

test("code and bold words are marked", () => {
  expect(html("`ssh` is **safe** to use")).toBe(
    "<code>ssh</code> is <b>safe</b> to use",
  );
});

test("HTML stays plain text, also inside marked words", () => {
  expect(html("<i>a</i> `<img>` **<b>**")).toBe(
    "&lt;i&gt;a&lt;/i&gt; <code>&lt;img&gt;</code> <b>&lt;b&gt;</b>",
  );
});

test("a mark without its pair is shown as typed", () => {
  expect(html("2 ** 3 and `")).toBe("2 ** 3 and `");
});
