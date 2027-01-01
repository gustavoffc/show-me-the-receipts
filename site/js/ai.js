// The AI that comes with the browser (Gemini Nano in Chrome). It runs on this computer: no key, no server, no cost.
// https://developer.chrome.com/docs/ai/prompt-api

import { CATEGORIES, FIELDS } from "./receipt.js";
import { pointWithRules, possibleLines } from "./rules.js";

const LANGUAGES = { expectedInputs: [{ type: "text", languages: ["en", "es"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };

const JOB = `You help a small gym in Argentina to read its receipts: invoices, tickets, bills and chat messages, in Spanish or English.
Every line of the receipt has a number. For each thing, answer the number of the line that says it. Answer 0 when no line says it.

supplier: the name of who gets the money. Not the customer, who is the gym.
taxId: the CUIT of the supplier. Not the one of the customer.
number: the number of the receipt.
date: the day of the receipt. Not the day it is due.
total: the final amount to pay. Not a part of it, not a discount, not an old price, not the change.
category: what the money was for.
- cleaning: cleaning products, or somebody who cleans.
- repairs: fixing something or changing its parts, also when it is a machine of the gym.
- equipment: buying new things for the gym that last, like weights, mats or machines.
- utilities: only electricity, water, gas, phone or internet.
- rent: the rent of the place.
- advertising: flyers, signs, social media.
- other: anything else.`;

// Two receipts already solved. A small model learns more from these than from more instructions.
// They do not mention the CUIT, the number and the date, because the rules find them. When they did, with a 0 for
// what was not there, the AI went on writing zeros: also for a date and a total that were on the paper
const SOLVED = [
  ["1: FERRETERIA EL ÑANDU\n2: CUIT 30-10000001-9\n3: Ticket 0003-00001234\n4: 03/11/2026\n5: Cliente: Gimnasio\n6: Tornillos x 50 $ 4.000\n7: Subtotal $ 4.000\n8: Descuento $ 400\n9: TOTAL $ 3.600",
    { supplier: 1, total: 9, category: "repairs" }],
  ["1: Hola!\n2: las pesas salían 90 mil,\n3: pero llevando dos te quedan en 160 mil.\n4: Las llevo el viernes.\n5: Saludos, Marta de Casa Fuerte",
    { supplier: 5, total: 3, category: "equipment" }],
];

/** "available", "downloadable", "downloading" or "unavailable". */
export async function aiStatus() {
  try { return await LanguageModel.availability(LANGUAGES); } catch { return "unavailable"; }
}

/** Brings the AI to this computer. The browser only allows it after a click, and it is several GB, so the person has to ask for it. */
export async function downloadAi(onProgress) {
  const session = await LanguageModel.create({ ...LANGUAGES, monitor: download => download.addEventListener("downloadprogress", event => onProgress(event.loaded)) });
  session.destroy();
}

// A CUIT, a receipt number and a date have a form of their own, and the rules are good at that. Who gets the money, which
// amount is the final one and what it was for depend on the meaning, so those are always for the AI
const byForm = lines => Object.fromEntries(Object.entries(pointWithRules(lines)).filter(([id, line]) => ["taxId", "number", "date"].includes(id) && line > 0));

/**
 * What the AI is allowed to answer: the number of a line that can have each thing, and a category from our list.
 * There is no place where it could write an amount, and nothing is asked about what is already found or what no line has.
 */
export function answerShape(lines) {
  const found = byForm(lines), asked = Object.entries(possibleLines(lines)).filter(([id, possible]) => possible.length && !(id in found));
  const properties = { ...Object.fromEntries(asked.map(([id, possible]) => [id, { enum: [0, ...possible] }])), category: { enum: Object.keys(CATEGORIES) } };
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

/** For each thing the number of its line, or 0, and a category. */
export async function pointWithAi(lines, signal) {
  const initialPrompts = [{ role: "system", content: JOB }, ...SOLVED.flatMap(([paper, answer]) => [{ role: "user", content: paper }, { role: "assistant", content: JSON.stringify(answer) }])];
  const session = await LanguageModel.create({ ...LANGUAGES, initialPrompts, signal });
  try {
    const paper = lines.map((line, i) => `${i + 1}: ${line}`).join("\n");
    const nothing = Object.fromEntries(Object.keys(FIELDS).map(id => [id, 0]));
    return { ...nothing, ...JSON.parse(await session.prompt(paper, { responseConstraint: answerShape(lines), signal })), ...byForm(lines) };
  } finally {
    session.destroy();
  }
}
