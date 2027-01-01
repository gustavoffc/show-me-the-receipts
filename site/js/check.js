// Decides if an expense can be saved. The AI has no say here: these are rules, and each one gives its reason.

import { checkDigit } from "./find.js";
import { longDate, pesos } from "./format.js";

const YEAR = 365 * 24 * 60 * 60 * 1000;
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Every reason to look again: { field, text, stops }. With "stops" it cannot be saved. An empty list means it is ready. */
export function check(expense, { lines = [], saved = [], today = new Date() } = {}) {
  const { supplier, taxId, number, date, total } = expense, reasons = [];
  const stop = (field, text) => reasons.push({ field, text, stops: true });
  const warn = (field, text) => reasons.push({ field, text, stops: false });

  if (!supplier.value.trim()) stop("supplier", "Write who got the money.");

  if (taxId.value) {
    const digits = taxId.value.replace(/\D/g, ""), right = checkDigit(digits);
    if (digits.length !== 11) stop("taxId", "A tax ID has 11 digits. Correct it, or leave it empty.");
    else if (right === null) stop("taxId", "This tax ID cannot exist. Look at the paper again, or leave it empty.");
    else if (right !== Number(digits[10])) stop("taxId", `This tax ID cannot exist: it ends in ${digits[10]} and it should end in ${right}. Look at the paper again, or leave it empty.`);
  }

  if (!date.value) stop("date", "Write the day of the expense.");
  else {
    const day = new Date(`${date.value}T00:00`);
    if (day > today) stop("date", "This day has not arrived yet.");
    else if (today - day > YEAR) warn("date", "This was more than a year ago. Is the year right?");
    else if (date.doubt === "year") warn("date", `The paper does not say the year. This is the last time that day passed: ${longDate(date.value)}.`);
  }

  if (!(total.value > 0)) stop("total", "Write the total. Without it there is nothing to add.");
  else if (total.doubt === "dollars") stop("total", "This total is in dollars. Write it in pesos, so it can be added to the rest.");
  else if (total.value < 1000) warn("total", `That is very little. People often leave out the word "mil": did they mean ${pesos(total.value * 1000)}?`);

  if (lines.some(line => /\b(?:presupuesto|cotizaci[oó]n|remito|quote|estimate)\b/i.test(line))) warn("total", "The paper says it is a quote or a delivery note. Was this paid?");

  const twin = saved.find(old => (number.value
    ? old.number === number.value && (taxId.value ? old.taxId === taxId.value : same(old.supplier, supplier.value))
    : same(old.supplier, supplier.value) && old.date === date.value && old.total === total.value));
  if (twin) warn("supplier", `You already saved this one: ${twin.supplier}, ${longDate(twin.date)}, ${pesos(twin.total)}.`);

  return reasons;
}
