import { test } from "node:test";
import assert from "node:assert/strict";
import { pointWithRules } from "../site/js/rules.js";

const point = text => pointWithRules(text.split("\n"));

test("rules: a tidy receipt", () => {
  const pointed = point("FACTURA\nLIMPIEZA EL CARPINCHO SRL\nCUIT 30-12345678-1\nN° 0003-00001234\nFecha: 12/12/2026\nLavandina $ 45.000,00\nSubtotal $ 45.000,00\nIVA $ 9.450,00\nTOTAL $ 54.450,00");
  assert.deepEqual(pointed, { supplier: 2, taxId: 3, number: 4, date: 5, total: 9, category: "cleaning" });
});

test("rules: the customer is not the supplier", () => {
  const pointed = point("Cliente: GIMNASIO EL SALTO\nCUIT cliente: 30-14444444-9\nVendedor: PINTURERIA TRES BOCAS\nCUIT 20-80000001-8");
  assert.equal(pointed.supplier, 3);
  assert.equal(pointed.taxId, 4);
});

test("rules: the date of the receipt, not the day it has to be paid", () => {
  assert.equal(point("Inicio de actividades 01/03/2015\nVencimiento 22/12/2026\nEmitida el 12/12/2026").date, 3);
});

test("rules: of several totals, the biggest one", () => {
  assert.equal(point("TOTAL AHORRO $ 1.500\nTOTAL $ 15.500\nEFECTIVO $ 20.000").total, 2);
  assert.equal(point("TOTAL\n$ 45.000,00").total, 1);
});

test("rules: without the word total, they only point when there is one amount", () => {
  assert.equal(point("Hola! Son 85 mil\nsaludos").total, 1);
  assert.equal(point("la correa 20 mil\nel motor 60 mil\ncon todo queda en 95 mil").total, 0);
});

test("rules: what is not on the paper is 0", () => {
  assert.deepEqual(point("gracias"), { supplier: 0, taxId: 0, number: 0, date: 0, total: 0, category: "other" });
});
