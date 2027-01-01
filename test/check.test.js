import { test } from "node:test";
import assert from "node:assert/strict";
import { check } from "../site/js/check.js";

const TODAY = new Date(2026, 11, 31);
const GOOD = {
  supplier: { value: "Limpieza El Carpincho", line: 1 }, taxId: { value: "30-12345678-1", line: 2 }, number: { value: "0003-00001234", line: 3 },
  date: { value: "2026-12-12", line: 4 }, total: { value: 45000, line: 9 }, category: "cleaning",
};
const reasons = (changes, saved = [], lines = []) => check({ ...GOOD, ...changes }, { lines, saved, today: TODAY });
const about = list => list.map(({ field, stops }) => `${field} ${stops ? "stops" : "warns"}`);

test("check: a good receipt has no reasons", () => {
  assert.deepEqual(reasons({}), []);
});

test("check: who, when and how much cannot be empty", () => {
  const nothing = { value: "", line: 0 };
  assert.deepEqual(about(reasons({ supplier: nothing, date: nothing, total: nothing })), ["supplier stops", "date stops", "total stops"]);
  assert.deepEqual(about(reasons({ total: { value: 0, line: 2 } })), ["total stops"]);
});

test("check: a message has no tax ID and that is fine", () => {
  assert.deepEqual(reasons({ taxId: { value: "", line: 0 }, number: { value: "", line: 0 } }), []);
});

test("check: a tax ID that cannot exist says which digit it should have", () => {
  const [reason] = reasons({ taxId: { value: "30-71123456-8", line: 2 } });
  assert.equal(reason.field, "taxId");
  assert.ok(reason.stops);
  assert.match(reason.text, /ends in 8.*should end in 6/);
  assert.match(reasons({ taxId: { value: "30-7112", line: 0 } })[0].text, /11 digits/);
  assert.match(reasons({ taxId: { value: "20-00000001-1", line: 0 } })[0].text, /cannot exist/);
});

test("check: a date that has not arrived stops, an old one warns", () => {
  assert.deepEqual(about(reasons({ date: { value: "2027-01-01", line: 4 } })), ["date stops"]);
  assert.deepEqual(about(reasons({ date: { value: "2026-12-31", line: 4 } })), []);
  assert.deepEqual(about(reasons({ date: { value: "2025-12-12", line: 4 } })), ["date warns"]);
  assert.deepEqual(about(reasons({ date: { value: "2026-12-09", line: 4, doubt: "year" } })), ["date warns"]);
});

test("check: dollars cannot be added to pesos", () => {
  assert.deepEqual(about(reasons({ total: { value: 1595.5, line: 9, doubt: "dollars" } })), ["total stops"]);
});

test("check: a tiny total may be missing the word mil", () => {
  const [reason] = reasons({ total: { value: 310, line: 9 } });
  assert.equal(reason.stops, false);
  assert.match(reason.text, /310\.000/);
});

test("check: the same receipt twice", () => {
  const saved = [{ supplier: "LIMPIEZA EL CARPINCHO", taxId: "30-12345678-1", number: "0003-00001234", date: "2026-12-12", total: 45000 }];
  assert.deepEqual(about(reasons({}, saved)), ["supplier warns"]);
  assert.deepEqual(reasons({ number: { value: "0003-00001235", line: 3 } }, saved), []);
  const message = { taxId: { value: "", line: 0 }, number: { value: "", line: 0 } };
  assert.deepEqual(about(reasons(message, [{ ...saved[0], taxId: "", number: "" }])), ["supplier warns"]);
  assert.deepEqual(reasons({ ...message, total: { value: 46000, line: 9 } }, [{ ...saved[0], taxId: "", number: "" }]), []);
});

test("check: a quote is not a payment", () => {
  assert.deepEqual(about(reasons({}, [], ["PRESUPUESTO", "Son $ 465.000"])), ["total warns"]);
});
