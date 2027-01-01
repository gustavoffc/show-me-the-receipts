// Gives each reader the same receipts and counts the right answers.
//   npm run eval              no browser needed
//   npm run eval <folder>     also the AI of Chrome. The folder is for a Chrome profile of its own, where the AI is downloaded
import { writeFileSync } from "node:fs";
import { pointWithRules } from "../site/js/rules.js";
import { openChrome } from "../test/browser/chrome.js";
import { serve } from "../tools/serve.js";
import { EXAM, PRACTICE } from "./receipts.js";
import { perfectReader, score } from "./score.js";

const SETS = { practice: PRACTICE, exam: EXAM };
const profile = process.argv[2];
const readers = { "a perfect finger": perfectReader, "simple rules": pointWithRules };
let chrome, server;

if (profile) {
  server = await serve(0);
  // With a window: Chrome only brings its AI when it runs the normal way
  chrome = await openChrome({ profile, flags: ["--window-size=900,700"] });
  const page = await chrome.open(`http://localhost:${server.address().port}/`);
  await page.run(async () => {
    const { aiStatus, downloadAi } = await import("/js/ai.js");
    globalThis.status = await aiStatus();
    if (status !== "available" && status !== "unavailable") downloadAi(done => { globalThis.done = done; }).then(() => { globalThis.status = "available"; }, error => { globalThis.status = `failed: ${error.message}`; });
  });
  for (let status, last; status !== "available";) {
    let done;
    ({ status, done } = await page.run(() => ({ status: globalThis.status, done: Math.round((globalThis.done ?? 0) * 100) })));
    if (/^(failed|unavailable)/.test(status)) throw new Error(`The AI is not ready: ${status}`);
    if (done !== last) console.log(`downloading the AI: ${last = done}%`);
    await new Promise(next => setTimeout(next, 5000));
  }
  const ai = lines => page.run(async lines => (await import("/js/ai.js")).pointWithAi(lines), lines);
  for (const time of ["first", "second", "third"]) readers[`the AI, ${time} time`] = ai;  // it does not always answer the same
}

const report = { date: new Date().toISOString().slice(0, 10), sets: {} };
for (const [set, receipts] of Object.entries(SETS)) {
  for (const [reader, point] of Object.entries(readers)) {
    const { table, mistakes, times } = await score(receipts, point);
    const middle = times.toSorted((a, b) => a - b)[Math.floor(times.length / 2)];
    const sum = result => Object.values(table).reduce((total, row) => total + row[result], 0);
    console.log(`\n${set}, ${reader}: ${sum("right")} right, ${sum("missed")} left empty, ${sum("wrong")} wrong. Half of the receipts took less than ${middle < 100 ? `${Math.ceil(middle)} ms` : `${(middle / 1000).toFixed(1)} s`}`);
    console.table(table);
    (report.sets[set] ??= {})[reader] = { table, mistakes, seconds: Number((middle / 1000).toFixed(2)) };
  }
}
if (profile) writeFileSync(new URL("results.json", import.meta.url), `${JSON.stringify(report, null, 2)}\n`);
await chrome?.close();
server?.close();
