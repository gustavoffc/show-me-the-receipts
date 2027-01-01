// Small things that break without anybody noticing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { examples } from "../site/js/examples.js";

const html = readFileSync("site/index.html", "utf8");

test("files: everything the page asks for exists", () => {
  for (const [, path] of html.matchAll(/(?:href|src)="((?!https?:|#)[^"]+)"/g)) assert.ok(existsSync(`site/${path}`), path);
  for (const [, path] of readFileSync("site/css/style.css", "utf8").matchAll(/url\(\.\.\/(.+?)\)/g)) assert.ok(existsSync(`site/${path}`), path);
  assert.ok(existsSync(`site/${/og:image" content="https:\/\/gustavoffc\.github\.io\/papelito-canta\/([^"]+)/.exec(html)[1]}`), "the picture for when somebody shares the link");
});

test("files: each button of the examples has its receipt", () => {
  const buttons = [.../id="examples">([^]+?)<\/p>/.exec(html)[1].matchAll(/<button type="button">(.+?)</g)].map(found => found[1]);
  assert.deepEqual(buttons, Object.keys(examples()));
});

test("files: the page is not allowed to send anything out", () => {
  const rules = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1];
  assert.match(rules, /default-src 'none'/);
  assert.doesNotMatch(rules, /connect-src|https?:|\*|unsafe/);
});
