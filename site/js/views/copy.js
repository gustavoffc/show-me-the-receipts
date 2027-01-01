// The copy: what was read, where it came from, and what is left to look at before saving.
import { amount } from "../format.js";
import { CATEGORIES, FIELDS } from "../receipt.js";
import { el } from "./dom.js";

const NOWHERE = "0", BY_HAND = "hand";

export function startCopy(form) {
  form.elements.category.replaceChildren(...Object.entries(CATEGORIES).map(([id, name]) => new Option(name, id)));
  drawChoices(form, []);
}

/** The list of lines under each value. Choosing another one is how a person corrects a wrong finger. */
export function drawChoices(form, lines) {
  for (const id of Object.keys(FIELDS)) {
    const choices = form.elements[`${id}-line`];
    choices.replaceChildren(new Option("Not found on the paper", NOWHERE), ...lines.map((line, i) => new Option(`Line ${i + 1}: ${line}`, i + 1)));
    choices.disabled = lines.length === 0;
  }
}

export function drawCopy(form, expense, reasons, categoryFrom) {
  for (const id of Object.keys(FIELDS)) {
    const { value, line } = expense[id], input = form.elements[id], choices = form.elements[`${id}-line`];
    // While somebody types, the text under their fingers is theirs
    if (input !== document.activeElement) input.value = id === "total" ? amount(value) : value;

    const byHand = value !== "" && !line;
    choices.querySelector(`[value=${BY_HAND}]`)?.remove();
    if (byHand) choices.append(new Option(choices.disabled ? "Written by hand" : "Written by hand, not on the paper", BY_HAND));
    choices.value = byHand ? BY_HAND : line;
    input.classList.toggle("by-hand", byHand);
    input.parentElement.dataset.from = line ? "paper" : byHand ? "hand" : "nowhere";

    const why = reasons.filter(reason => reason.field === id);
    input.setAttribute("aria-invalid", why.some(reason => reason.stops));
    document.getElementById(`${id}-why`).replaceChildren(...why.map(({ text, stops }) => el("li", { className: stops ? "stops" : "" }, text)));
  }
  form.elements.category.value = expense.category;
  document.getElementById("category-from").textContent = categoryFrom;
}

export function verdict(reasons) {
  const stops = reasons.filter(reason => reason.stops).length, looks = reasons.length - stops;
  const things = count => `${count} ${count === 1 ? "thing" : "things"}`;
  if (stops) return `${things(stops)} to fix before saving.`;
  return looks ? `It can be saved, with ${things(looks)} to look at.` : "Ready to save.";
}
