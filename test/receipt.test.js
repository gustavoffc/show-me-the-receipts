import { test } from "node:test";
import assert from "node:assert/strict";
import { splitLines, copyFrom, whereItSays } from "../site/js/receipt.js";

test("splitLines: one printed line is one piece, without the empty ones", () => {
  assert.deepEqual(splitLines("FERRETERIA\r\n\r\n  CUIT 30-12345678-1  \nTOTAL $ 4.000,00\n"), ["FERRETERIA", "CUIT 30-12345678-1", "TOTAL $ 4.000,00"]);
  assert.deepEqual(splitLines("   \n \n"), []);
  assert.deepEqual(splitLines("Punto de Venta: 00003 Comp. Nro: 00001234"), ["Punto de Venta: 00003 Comp. Nro: 00001234"]);
  assert.deepEqual(splitLines("Issued: November 18, 2026"), ["Issued: November 18, 2026"]);
});

test("splitLines: a sentence with several amounts is cut, so each piece has one", () => {
  assert.deepEqual(splitLines("la correa 20 mil, el motor 60 mil, todo 85 mil"), ["la correa 20 mil,", "el motor 60 mil,", "todo 85 mil"]);
});

test("splitLines: a long message is cut where people breathe", () => {
  assert.deepEqual(splitLines("Hola Gus! Te paso lo de la cinta: cambié la correa y el motor, serían 85 lucas en total. Soy Raúl de Fit Service"), [
    "Hola Gus!", "Te paso lo de la cinta: cambié la correa y el motor,", "serían 85 lucas en total.", "Soy Raúl de Fit Service",
  ]);
});

test("splitLines: a copied chat keeps the date and the sender as pieces of their own", () => {
  assert.deepEqual(splitLines("[10:31, 12/12/2026] Raúl Service: Son 85 lucas"), ["10:31, 12/12/2026", "Raúl Service", "Son 85 lucas"]);
  assert.deepEqual(splitLines("12/12/2026, 09:15 - Inmobiliaria Sur: Buen día"), ["12/12/2026, 09:15", "Inmobiliaria Sur", "Buen día"]);
  assert.deepEqual(splitLines("Hora 11:05 caja: 3"), ["Hora 11:05 caja: 3"]);
});

const PAPER = ["LIMPIEZA EL CARPINCHO SRL", "CUIT 30-12345678-1", "Factura B 0003-00001234", "Fecha 12/12/2026", "Lavandina $ 30.000,00", "TOTAL", "$ 45.000,00"];

test("copyFrom: every value comes from the line that was pointed at", () => {
  const copied = copyFrom(PAPER, { supplier: 1, taxId: 2, number: 3, date: 4, total: 7, category: "cleaning" });
  assert.deepEqual(copied.supplier, { value: "LIMPIEZA EL CARPINCHO SRL", line: 1 });
  assert.deepEqual(copied.total, { value: 45000, line: 7 });
  assert.equal(copied.date.value, "2026-12-12");
  assert.equal(copied.category, "cleaning");
});

test("copyFrom: when the label and the value are on two lines, it reads the one below", () => {
  assert.deepEqual(copyFrom(PAPER, { total: 6 }).total, { value: 45000, line: 7 });
  assert.deepEqual(copyFrom(["Comp. Nro:", "00000087"], { number: 1 }).number, { value: "00000087", line: 2 });
});

test("copyFrom: a wrong finger gives an empty value, never a made up one", () => {
  const copied = copyFrom(PAPER, { supplier: 0, taxId: 5, number: 99, date: -1, total: "4", category: "a boat" });
  for (const field of ["supplier", "taxId", "number", "date"]) assert.deepEqual(copied[field], { value: "", line: 0 });
  assert.equal(copied.category, "other");
});

test("copyFrom: it says when the paper leaves a doubt", () => {
  assert.equal(copyFrom(["Total US$ 120"], { total: 1 }).total.doubt, "dollars");
  assert.equal(copyFrom(["pasé el 9 de diciembre"], { date: 1 }).date.doubt, "year");
});

test("whereItSays: a value typed by hand is looked for on the paper", () => {
  assert.equal(whereItSays("supplier", "el carpincho", PAPER), 1);
  assert.equal(whereItSays("taxId", "30123456781", PAPER), 2);
  assert.equal(whereItSays("date", "2026-12-12", PAPER), 4);
  assert.equal(whereItSays("total", 45000, PAPER), 7);
  assert.equal(whereItSays("total", 46000, PAPER), 0);
  assert.equal(whereItSays("total", "", PAPER), 0);
});

test("a very long paste does not freeze the page", () => {
  const start = performance.now();
  for (const piece of ["a", "1", "1.", "$ 1 ", "a: ", "12/", "soy ", "#", "# ", " "]) {
    const lines = splitLines(piece.repeat(50_000));
    copyFrom(lines, { supplier: 1, taxId: 1, number: 1, date: 1, total: 1 });
  }
  assert.ok(performance.now() - start < 3000, `${Math.round(performance.now() - start)} ms`);
});
