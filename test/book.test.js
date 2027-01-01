import { test } from "node:test";
import assert from "node:assert/strict";
import { openBook, toCsv, totals } from "../site/js/book.js";

function fakeStorage(start = {}) {
  const data = { ...start };
  return { data, getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
}
const expense = (id, changes) => ({ id, supplier: "Brillo Total", taxId: "", number: "", date: "2026-12-12", total: 1000, category: "cleaning", ...changes });

test("book: what is saved is there after closing and opening it", () => {
  const storage = fakeStorage();
  openBook(storage).add(expense("a"));
  assert.deepEqual(openBook(storage).all(), [expense("a")]);
});

test("book: the newest expense goes first", () => {
  const book = openBook(fakeStorage());
  for (const [id, date] of [["a", "2026-12-01"], ["b", "2026-12-20"], ["c", "2026-11-30"]]) book.add(expense(id, { date }));
  assert.deepEqual(book.all().map(one => one.id), ["b", "a", "c"]);
});

test("book: remove takes one out and gives it back, so it can be undone", () => {
  const book = openBook(fakeStorage());
  book.add(expense("a")); book.add(expense("b"));
  const gone = book.remove("a");
  assert.deepEqual(book.all().map(one => one.id), ["b"]);
  book.add(gone);
  assert.equal(book.all().length, 2);
});

test("book: broken data opens as an empty book", () => {
  assert.deepEqual(openBook(fakeStorage({ "show-me-the-receipts": "{not json" })).all(), []);
  assert.deepEqual(openBook(fakeStorage({ "show-me-the-receipts": "{\"a\":1}" })).all(), []);
});

test("book: a browser that does not save throws, so the page can say it", () => {
  const full = { getItem: () => null, setItem: () => { throw new Error("full"); } };
  assert.throws(() => openBook(full).add(expense("a")));
  assert.deepEqual(openBook(null).all(), []);
  assert.throws(() => openBook(null).add(expense("a")));
});

test("totals: one sum for each category, the biggest first", () => {
  const list = [expense("a", { total: 0.1 }), expense("b", { total: 0.2 }), expense("c", { total: 500, category: "rent" })];
  assert.deepEqual(totals(list), [{ category: "rent", total: 500 }, { category: "cleaning", total: 0.3 }]);
});

test("toCsv: opens in an Excel from Argentina, and a name cannot become a formula", () => {
  const [head, first, second] = toCsv([expense("a", { supplier: "=HYPERLINK(1)", total: 1234.5 }), expense("b", { supplier: "Casa \"Rosa\"; anexo" })]).split("\r\n");
  assert.equal(head, "\uFEFFDate;Supplier;Tax ID;Receipt number;Category;Total");
  assert.equal(first, "2026-12-12;'=HYPERLINK(1);;;Cleaning;1234,50");
  assert.equal(second, "2026-12-12;\"Casa \"\"Rosa\"\"; anexo\";;;Cleaning;1000,00");
});
