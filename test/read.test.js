import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { aiStatus, answerShape, downloadAi } from "../site/js/ai.js";
import { readReceipt } from "../site/js/read.js";

// A stand-in for the AI of the browser. It checks that we call it well and what we do when it fails.
// How well the real one points is measured in eval/, not here.
function fakeAi({ status = "available", answer = "{}", create = () => {}, prompt } = {}) {
  const calls = [];
  globalThis.LanguageModel = {
    availability: async options => { calls.push(["availability", options]); return status; },
    create: async options => {
      calls.push(["create", options]);
      await create(options);
      return { prompt: prompt ?? (async (text, how) => { calls.push(["prompt", text, how]); return answer; }), destroy: () => calls.push(["destroy"]) };
    },
  };
  return calls;
}
afterEach(() => { delete globalThis.LanguageModel; });

const MESSAGE = "el arreglo salía 150 mil\npero te lo dejo en 130 mil\npasé el 9/12/2026\nSaludos, Nico Refrigeración";
const waitForever = (_, { signal }) => new Promise((_, fail) => signal.addEventListener("abort", () => fail(signal.reason)));

test("read: the AI points and the code copies", async () => {
  const calls = fakeAi({ answer: '{"supplier":4,"taxId":0,"number":0,"date":3,"total":2,"category":"repairs"}' });
  const { by, copied, lines } = await readReceipt(MESSAGE);
  assert.equal(by, "ai");
  assert.equal(lines.length, 4);
  assert.deepEqual(copied.total, { value: 130000, line: 2 });
  assert.equal(copied.supplier.value, "Nico Refrigeración");
  assert.equal(copied.date.value, "2026-12-09");
  assert.equal(copied.category, "repairs");
  const [, text, how] = calls.find(([name]) => name === "prompt");
  assert.match(text, /^1: el arreglo salía 150 mil\n2: pero te lo dejo/);
  assert.equal(how.responseConstraint.properties.total.maximum, 4);
  assert.equal(calls.at(-1)[0], "destroy");
});

test("read: the answer has no room for an amount, only for lines and a known category", () => {
  const { properties, required, additionalProperties } = answerShape(9);
  assert.deepEqual(required, ["supplier", "taxId", "number", "date", "total", "category"]);
  for (const field of required.slice(0, 5)) assert.deepEqual(properties[field], { type: "integer", minimum: 0, maximum: 9 });
  assert.ok(properties.category.enum.includes("other"));
  assert.equal(additionalProperties, false);
});

test("read: without AI the rules point", async () => {
  const { by, why, copied } = await readReceipt("EL CARPINCHO\nTOTAL $ 4.000");
  assert.deepEqual([by, why, copied.total.value], ["rules", "none", 4000]);
});

test("read: if the AI is not downloaded, reading does not start a download", async () => {
  const calls = fakeAi({ status: "downloadable" });
  assert.equal((await readReceipt(MESSAGE)).by, "rules");
  assert.ok(!calls.some(([name]) => name === "create"));
});

test("read: an AI that fails, or that answers anything, leaves the work to the rules", async () => {
  fakeAi({ create: () => { throw new Error("no memory"); } });
  assert.deepEqual([(await readReceipt(MESSAGE)).by, (await readReceipt(MESSAGE)).why], ["rules", "failed"]);
  fakeAi({ answer: "The total is $ 999" });
  assert.equal((await readReceipt(MESSAGE)).why, "failed");
  fakeAi({ prompt: async () => { throw new DOMException("too long", "QuotaExceededError"); } });
  assert.equal((await readReceipt(MESSAGE)).why, "long");
});

test("read: an AI that points outside the paper does not put anything in the copy", async () => {
  fakeAi({ answer: '{"supplier":50,"taxId":-3,"number":"2","date":1.5,"total":4,"category":"yacht"}' });
  const { copied } = await readReceipt(MESSAGE);
  for (const field of ["supplier", "taxId", "number", "date", "total"]) assert.equal(copied[field].value, "", field);
  assert.equal(copied.category, "other");
});

test("read: it does not wait forever, and the person can stop waiting", async () => {
  fakeAi({ prompt: waitForever });
  assert.equal((await readReceipt(MESSAGE, { patience: 20 })).why, "slow");
  const stop = new AbortController();
  const reading = readReceipt(MESSAGE, { signal: stop.signal });
  setTimeout(() => stop.abort(), 20);
  assert.deepEqual([(await reading).by, (await reading).why], ["rules", "stopped"]);
});

test("aiStatus: a browser without AI, or one that fails when asked, is the same: unavailable", async () => {
  assert.equal(await aiStatus(), "unavailable");
  globalThis.LanguageModel = { availability: async () => { throw new Error("blocked"); } };
  assert.equal(await aiStatus(), "unavailable");
});

test("downloadAi: tells how much is done", async () => {
  const seen = [];
  fakeAi({ create: ({ monitor }) => monitor({ addEventListener: (_, tell) => { tell({ loaded: 0.25 }); tell({ loaded: 1 }); } }) });
  await downloadAi(done => seen.push(done));
  assert.deepEqual(seen, [0.25, 1]);
});
