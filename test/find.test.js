import { test } from "node:test";
import assert from "node:assert/strict";
import { money, bestMoney, taxId, checkDigit, date, receiptNumber, supplierName } from "../site/js/find.js";

const values = line => money(line).map(m => m.value);

test("money: the way it is written in Argentina and in English", () => {
  assert.deepEqual(values("TOTAL $ 45.000,00"), [45000]);
  assert.deepEqual(values("Total: $45000"), [45000]);
  assert.deepEqual(values("TOTAL $ 1.234.567,89"), [1234567.89]);
  assert.deepEqual(values("Total $ 1520.50"), [1520.5]);
  assert.deepEqual(values("Total due: $1,234.50"), [1234.5]);
  assert.deepEqual(values("Total ARS 45,000"), [45000]);
  assert.deepEqual(values("$ 7.500.-"), [7500]);
  assert.deepEqual(values("$ 7.500,-"), [7500]);
});

test("money: the way people say it", () => {
  assert.deepEqual(values("Serían 85 mil"), [85000]);
  assert.deepEqual(values("son 85 lucas y listo"), [85000]);
  assert.deepEqual(values("te sale 85k"), [85000]);
  assert.deepEqual(values("son 85 mil 500"), [85500]);
  assert.deepEqual(values("sale 1,5 palos"), [1500000]);
  assert.deepEqual(values("2 millones"), [2000000]);
  assert.deepEqual(values("I can do 150 thousand"), [150000]);
  assert.deepEqual(values("1.5 million"), [1500000]);
});

test("money: numbers that are something else", () => {
  assert.deepEqual(values("CUIT 30-71123456-8"), []);
  assert.deepEqual(values("Fecha: 12/12/2026 10:31"), []);
  assert.deepEqual(values("Factura B 0002-00004567"), []);
  assert.deepEqual(values("CAE 75123456789012"), []);
  assert.deepEqual(values("Tel. 362 412-3456"), []);
  assert.deepEqual(values("IVA 21% $ 9.450,00"), [9450]);
});

test("money: dollars are marked, because they cannot be added to pesos", () => {
  assert.equal(money("Total US$ 120")[0].currency, "USD");
  assert.equal(money("Total u$s 120,50")[0].currency, "USD");
  assert.equal(money("son 120 dólares")[0].currency, "USD");
  assert.equal(money("Total $ 120")[0].currency, "ARS");
});

test("bestMoney: an amount with a sign wins, and then the last one of the line", () => {
  assert.equal(bestMoney("Lavandina 5 L x 2 $ 3.000 $ 6.000").value, 6000);
  assert.equal(bestMoney("Total 3 productos $ 9.000").value, 9000);
  assert.equal(bestMoney("Total $ 9.000 (3 productos)").value, 9000);
  assert.equal(bestMoney("TOTAL 45000").value, 45000);
  assert.equal(bestMoney("Gracias por su compra"), null);
});

test("taxId: finds it with and without dashes", () => {
  assert.equal(taxId("CUIT: 30-71123456-6"), "30-71123456-6");
  assert.equal(taxId("cuit 30711234566 IVA Responsable Inscripto"), "30-71123456-6");
  assert.equal(taxId("CAE 75123456789012"), "");
  assert.equal(taxId("sin datos"), "");
});

test("checkDigit: the last digit comes from the other ten", () => {
  assert.equal(checkDigit("30-71123456-8"), 6);
  assert.equal(checkDigit("20-12345678-6"), 6);
  assert.equal(checkDigit("20-00000001-?"), null);
});

test("date: numbers, words, and the day first", () => {
  assert.equal(date("Fecha: 12/12/2026").iso, "2026-12-12");
  assert.equal(date("Fecha 5-3-26").iso, "2026-03-05");
  assert.equal(date("2026-12-09 issued").iso, "2026-12-09");
  assert.equal(date("Resistencia, 9 de diciembre de 2026").iso, "2026-12-09");
  assert.equal(date("December 9, 2026").iso, "2026-12-09");
  assert.equal(date("12/25/2026").iso, "2026-12-25");
});

test("date: what is not a date", () => {
  assert.equal(date("31/02/2026"), null);
  assert.equal(date("quedan 5 marcos"), null);
  assert.equal(date("CUIT 30-71123456-6"), null);
  assert.equal(date("lo arreglé ayer"), null);
});

test("date: without a year it takes the last one that already passed, and says so", () => {
  const today = new Date(2026, 11, 31);
  assert.deepEqual(date("el 9 de diciembre", today), { iso: "2026-12-09", yearMissing: true });
  assert.deepEqual(date("5 de enero", new Date(2026, 0, 2)), { iso: "2025-01-05", yearMissing: true });
  assert.deepEqual(date("I came by on December 9", today), { iso: "2026-12-09", yearMissing: true });
  assert.deepEqual(date("Dec 9th in the morning", today), { iso: "2026-12-09", yearMissing: true });
  assert.equal(date("Rent for January 2027", today), null);
  assert.equal(date("un set 3 mancuernas", today), null);  // "set" is also September in Spanish
});

test("receiptNumber: the official one, the split one and the simple one", () => {
  assert.equal(receiptNumber("FACTURA B N° 0002-00004567"), "0002-00004567");
  assert.equal(receiptNumber("Punto de Venta: 00003 Comp. Nro: 00001234"), "00003-00001234");
  assert.equal(receiptNumber("Invoice #INV-1042"), "INV-1042");
  assert.equal(receiptNumber("Recibo Nro. 158"), "158");
  assert.equal(receiptNumber("Invoice number: FG-2231"), "FG-2231");
  assert.equal(receiptNumber("Receipt No 158"), "158");
  assert.equal(receiptNumber("Account number: 55443322"), "");
  assert.equal(receiptNumber("00000087"), "00000087");
  assert.equal(receiptNumber("TOTAL $ 45.000,00"), "");
  assert.equal(receiptNumber("CAE N°: 75123456789012"), "");
  assert.equal(receiptNumber("CUIT Nro: 30-12345678-1"), "");
});

test("supplierName: takes away the label and the numbers around the name", () => {
  assert.equal(supplierName("Razón social: Limpieza El Delfín SRL"), "Limpieza El Delfín SRL");
  assert.equal(supplierName("LIMPIEZA EL DELFIN SRL - CUIT 30-71123456-6"), "LIMPIEZA EL DELFIN SRL");
  assert.equal(supplierName("12/12/2026 10:31 Raúl Service"), "Raúl Service");
  assert.equal(supplierName("Razón Social: EL CARPINCHO SRL Fecha de Emisión: 12/12/2026"), "EL CARPINCHO SRL");
  assert.equal(supplierName("$ 45.000"), "");
});

test("supplierName: how people sign a message", () => {
  assert.equal(supplierName("Soy Mónica de Brillo Total."), "Brillo Total");
  assert.equal(supplierName("Hola, soy Tati la de las redes."), "Tati la de las redes");
  assert.equal(supplierName("Saludos, Nico Refrigeración"), "Nico Refrigeración");
  assert.equal(supplierName("This is Dana from Northwind Mats"), "Northwind Mats");
  assert.equal(supplierName("Thanks, Nick from Motors and Belts"), "Motors and Belts");
  assert.equal(supplierName("Cheers, Martha"), "Martha");
  assert.equal(supplierName("Herrería Los Hermanos S.A."), "Herrería Los Hermanos S.A.");
});

test("money: the day and the year of a date written with words are not money", () => {
  for (const line of ["I came by on December 30, in the morning", "pasé el 9 de diciembre a la mañana", "Resistencia, 9 de diciembre de 2026", "December 9, 2026"]) assert.deepEqual(money(line), [], line);
  assert.equal(bestMoney("Rent of December 12.500,00").value, 12500);
  assert.equal(date("Rent of December 12.500,00"), null);
});
