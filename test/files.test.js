// Small things that break without anybody noticing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { check } from "../site/js/check.js";
import { examples } from "../site/js/examples.js";
import { copyFrom, splitLines } from "../site/js/receipt.js";
import { pointWithRules } from "../site/js/rules.js";

const html = readFileSync("site/index.html", "utf8");

test("files: everything the page asks for exists", () => {
  for (const [, path] of html.matchAll(/(?:href|src)="((?!https?:|#)[^"]+)"/g)) assert.ok(existsSync(`site/${path}`), path);
  for (const [, path] of readFileSync("site/css/style.css", "utf8").matchAll(/url\(\.\.\/(.+?)\)/g)) assert.ok(existsSync(`site/${path}`), path);
  assert.ok(existsSync(`site/${/og:image" content="https:\/\/gustavoffc\.github\.io\/show-me-the-receipts\/([^"]+)/.exec(html)[1]}`), "the picture for when somebody shares the link");
});

test("files: no part of the page has an empty language, because WAVE counts it as an error", () => {
  assert.doesNotMatch(html, /\slang=""/);
});

test("files: each button of the examples has its receipt", () => {
  const buttons = [.../id="examples">([^]+?)<\/p>/.exec(html)[1].matchAll(/<button type="button">(.+?)</g)].map(found => found[1]);
  assert.deepEqual(buttons, Object.keys(examples()));
});

test("files: each example shows what it is there for", () => {
  const today = new Date(2027, 0, 1), read = name => { const lines = splitLines(examples(today)[name]); return copyFrom(lines, pointWithRules(lines), today); };
  const values = copied => ["supplier", "taxId", "number", "date", "total"].map(id => copied[id].value);
  assert.deepEqual(values(read("An invoice")), ["CAPYBARA CLEANING SUPPLIES", "30-12345678-1", "0003-00001234", "2026-12-29", 54450]);
  // Two prices: this is the one that needs the AI
  assert.deepEqual(values(read("A message")), ["Motors and Belts", "", "", "2026-12-30", ""]);
  assert.deepEqual(check(read("One with problems"), { today }).map(reason => reason.field), ["taxId", "date", "total"]);
});

test("files: the page is not allowed to send anything out", () => {
  const rules = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.match(rules, /default-src 'none'/);
  // Its own address is there so that WAVE, which opens a copy of the page somewhere else, can show it with its styles
  assert.match(rules, /style-src 'self' https:\/\/gustavoffc\.github\.io\/show-me-the-receipts\//);
  assert.doesNotMatch(rules.replaceAll("https://gustavoffc.github.io/show-me-the-receipts/", ""), /connect-src|https?:|\*|unsafe/);
});
