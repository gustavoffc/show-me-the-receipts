// How much of the code of the page ran during the tests. Chrome counts it, this only adds the pages together.
import { readFileSync } from "node:fs";

const SITE = new URL("../../site/", import.meta.url), ran = new Map();

export async function addCoverage(page, home) {
  for (const { url, functions } of await page.coverage()) {
    if (!url.startsWith(home) || !url.endsWith(".js")) continue;
    const name = url.slice(home.length), code = readFileSync(new URL(name, SITE), "utf8");
    const now = new Uint8Array(code.length);
    // From the outside in: a function that never ran, inside a file that did, ends up marked as not run
    for (const { ranges } of functions) for (const { startOffset, endOffset, count } of ranges) now.fill(count ? 1 : 0, startOffset, endOffset);
    const before = ran.get(name) ?? { code, marks: new Uint8Array(code.length) };
    ran.set(name, { code, marks: before.marks.map((mark, i) => mark | now[i]) });
  }
}

/** For each file, the lines that ran completely, and the numbers of the ones that did not. */
export function coverageTable() {
  return [...ran].sort(([a], [b]) => a.localeCompare(b)).map(([file, { code, marks }]) => {
    let at = 0;
    const missing = [], lines = code.split("\n");
    lines.forEach((line, i) => {
      if ([...line].some((letter, j) => letter.trim() && !marks[at + j])) missing.push(i + 1);
      at += line.length + 1;
    });
    return { file, "% lines": Number((100 * (1 - missing.length / lines.length)).toFixed(1)), "not run": missing.join(" ") };
  });
}
