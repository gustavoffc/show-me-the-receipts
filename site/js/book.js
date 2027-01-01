// The saved expenses. They live in this browser and go nowhere else.

import { CATEGORIES } from "./receipt.js";

const KEY = "show-me-the-receipts";

/** The storage comes from outside: the page gives the one of the browser, and the tests give one that fails. */
export function openBook(storage) {
  const all = () => {
    try {
      const list = JSON.parse(storage.getItem(KEY));
      return Array.isArray(list) ? list.sort((a, b) => b.date.localeCompare(a.date)) : [];
    } catch { return []; }
  };
  // This one throws when the storage is full or blocked. Whoever calls it has to tell the person
  const write = list => storage.setItem(KEY, JSON.stringify(list));

  return {
    all,
    add: expense => write([...all(), expense]),
    remove(id) {
      const list = all(), gone = list.find(one => one.id === id);
      write(list.filter(one => one !== gone));
      return gone;
    },
  };
}

/** What was spent on each category, the biggest first. */
export function totals(list) {
  const cents = {};  // adding cents and not pesos, because 0.1 + 0.2 is not 0.3
  for (const { category, total } of list) cents[category] = (cents[category] ?? 0) + Math.round(total * 100);
  return Object.entries(cents).map(([category, sum]) => ({ category, total: sum / 100 })).sort((a, b) => b.total - a.total);
}

/** A file for the accountant. Semicolons and decimal commas, which is what an Excel from Argentina expects. */
export function toCsv(list) {
  const cell = text => {
    const safe = /^[=+\-@\t]/.test(text) ? `'${text}` : text;  // a name that starts with = would run as a formula
    return /[";\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  const rows = list.map(one => [one.date, one.supplier, one.taxId, one.number, CATEGORIES[one.category], one.total.toFixed(2).replace(".", ",")]);
  return "\uFEFF" + [["Date", "Supplier", "Tax ID", "Receipt number", "Category", "Total"], ...rows].map(row => row.map(cell).join(";")).join("\r\n");
}
