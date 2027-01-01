// A receipt is a list of numbered lines and a few things worth copying from them.

import { bestMoney, date, money, receiptNumber, supplierName, taxId } from "./find.js";

const plain = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const has = (line, value) => plain(line).includes(plain(value));

// For each thing: how to read it in a line, and how to know if a line says a value that somebody typed
export const FIELDS = {
  supplier: { label: "Supplier", read: line => ({ value: supplierName(line) }), says: has },
  taxId: { label: "Tax ID", read: line => ({ value: taxId(line) }), says: (line, value) => taxId(line).replace(/\D/g, "") === value.replace(/\D/g, "") },
  number: { label: "Number", read: line => ({ value: receiptNumber(line) }), says: has },
  date: {
    label: "Date",
    read: (line, today) => { const found = date(line, today); return { value: found?.iso ?? "", doubt: found?.yearMissing ? "year" : "" }; },
    says: (line, value) => date(line)?.iso === value,
  },
  total: {
    label: "Total",
    read: line => { const found = bestMoney(line); return { value: found?.value ?? "", doubt: found?.currency === "USD" ? "dollars" : "" }; },
    says: (line, value) => money(line).some(one => one.value === value && one.currency === "ARS"),
  },
};

export const CATEGORIES = {
  cleaning: "Cleaning", repairs: "Repairs", equipment: "Equipment", utilities: "Power, water, internet", rent: "Rent", advertising: "Advertising", other: "Other",
};

// A message copied from WhatsApp: "[10:31, 12/12/2026] Name: text", or "12/12/2026, 10:31 - Name: text"
const CHAT = /^\[?((?=[^\]]*\d:\d)(?=[^\]]*\d\/\d)[\d/:,. apm]+?)(?:\]| -) ([^:]{2,40}): /i;

/** Cuts a receipt into the numbered pieces somebody can point at. A printed line says one thing; a sentence can say three. */
export function splitLines(text) {
  return text.split(/\r?\n/)
    .flatMap(line => line.replace(CHAT, "$1\n$2\n").split("\n"))
    .flatMap(line => (line.length > 60 || money(line).filter(amount => amount.sure > 1).length > 1 ? line.split(/(?<=[.,;!?]) +/) : line))
    .map(line => line.trim())
    .filter(Boolean);
}

/**
 * Copies the values from the lines that were pointed at. This is the only way a value can get in, whoever points:
 * if the line does not have that kind of value, the field stays empty.
 */
export function copyFrom(lines, pointed, today = new Date()) {
  const copied = { category: pointed.category in CATEGORIES ? pointed.category : "other" };
  for (const [id, { read }] of Object.entries(FIELDS)) {
    let line = pointed[id], found = { value: "" };
    if (line >= 1 && line <= lines.length) {
      found = read(lines[line - 1], today);
      // "TOTAL" can be on one line and its amount on the next one
      if (found.value === "" && line < lines.length) found = read(`${lines[line - 1]} ${lines[line++]}`, today);
    }
    copied[id] = found.value === "" ? { value: "", line: 0 } : { value: found.value, line, ...(found.doubt && { doubt: found.doubt }) };
  }
  return copied;
}

/** The line where the paper says a value, or 0. This is what tells a copied value from one that was written by hand. */
export function whereItSays(id, value, lines) {
  return value === "" ? 0 : lines.findIndex(line => FIELDS[id].says(line, value)) + 1;
}
