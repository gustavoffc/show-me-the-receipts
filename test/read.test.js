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
  // Only the lines with an amount, and nothing about the date: the rules already found it
  assert.deepEqual(how.responseConstraint.properties.total.enum, [0, 1, 2]);
  assert.deepEqual(how.responseConstraint.required, ["supplier", "total", "category"]);
  assert.equal(calls.at(-1)[0], "destroy");
});

test("read: the answer has no room for an amount, only for lines and a known category", () => {
  const { properties, required, additionalProperties } = answerShape(["EL CARPINCHO", "Lavandina $ 3.000", "Bolsas $ 1.000", "TOTAL $ 4.000"]);
  assert.deepEqual(required, ["supplier", "total", "category"]);
  assert.deepEqual([properties.supplier, properties.total], [{ enum: [0, 1] }, { enum: [0, 2, 3, 4] }]);
  assert.ok(properties.category.enum.includes("other"));
  assert.equal(additionalProperties, false);
});

test("read: what the rules do not find is asked to the AI, and what no line has is not", () => {
  // The rules do not take a number that is alone in its line: it can be anything
  const { required } = answerShape(["EL CARPINCHO", "0000412", "TOTAL $ 4.000"]);
  assert.deepEqual(required, ["supplier", "number", "total", "category"]);
});

test("read: the solved receipts that the AI sees follow the same shape that we ask for", async () => {
  const calls = fakeAi();
  await readReceipt(MESSAGE);
  const { initialPrompts } = calls.find(([name, options]) => name === "create" && options.initialPrompts)[1];
  const solved = initialPrompts.filter(({ role }) => role !== "system");
  for (let i = 0; i < solved.length; i += 2) {
    const { properties } = answerShape(solved[i].content.split("\n").map(line => line.replace(/^\d+: /, ""))), answer = JSON.parse(solved[i + 1].content);
    assert.deepEqual(Object.keys(answer), Object.keys(properties));
    for (const [field, line] of Object.entries(answer)) assert.ok(properties[field].enum.includes(line), `${field}: ${line}`);
  }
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
  for (const field of ["supplier", "taxId", "number", "total"]) assert.equal(copied[field].value, "", field);
  assert.equal(copied.date.value, "2026-12-09");  // the rules found it, so it does not matter what the AI says about it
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
