// Compares what a reader copied with the right answers.
import { copyFrom, FIELDS, splitLines } from "../site/js/receipt.js";
import { WRITTEN } from "./receipts.js";

const plain = value => String(value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** "right", "missed" (left empty what the paper says) or "wrong" (gave a value, and it is not the one). */
export function grade(given, right) {
  const answers = [right].flat().map(plain);
  return answers.includes(plain(given)) ? "right" : given === "" ? "missed" : "wrong";
}

/** Runs one reader over all the receipts. A reader gets the lines and says which ones to copy. */
export async function score(receipts, point) {
  const fields = [...Object.keys(FIELDS), "category"];
  const table = Object.fromEntries(fields.map(field => [field, { right: 0, missed: 0, wrong: 0 }]));
  const mistakes = [], times = [];
  for (const [i, { kind, text, answer }] of receipts.entries()) {
    const lines = splitLines(text), start = performance.now();
    const copied = copyFrom(lines, await point(lines, receipts[i]), WRITTEN);
    times.push(performance.now() - start);
    for (const field of fields) {
      const given = field === "category" ? copied.category : copied[field].value, result = grade(given, answer[field]);
      table[field][result] += 1;
      if (result !== "right") mistakes.push({ receipt: i + 1, kind, field, result, given, right: [answer[field]].flat()[0] });
    }
  }
  return { table, mistakes, times };
}

/** Points at the best line there is, because it knows the answers. It shows how far the code can get when the pointing is perfect. */
export function perfectReader(lines, { answer }) {
  const line = field => lines.findIndex((_, i) => {
    const copied = copyFrom(lines, { [field]: i + 1 }, WRITTEN)[field];
    return copied.line === i + 1 && grade(copied.value, answer[field]) === "right";
  }) + 1;
  return { ...Object.fromEntries(Object.keys(FIELDS).map(field => [field, line(field)])), category: [answer.category].flat()[0] };
}
