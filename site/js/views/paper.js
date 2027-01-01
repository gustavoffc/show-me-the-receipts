// The receipt as numbered lines, with a hand on each line that was used.
import { FIELDS } from "../receipt.js";
import { el, hand } from "./dom.js";

export function drawLines(list, lines) {
  list.replaceChildren(...lines.map(line => el("li", {}, el("span", {}, line))));
  list.parentElement.style.setProperty("--count", lines.length);
}

/** Puts the hands. With `fresh` they come in one after the other; when a person corrects a line, the hand is just there. */
export function pointAt(list, expense, fresh) {
  list.querySelectorAll(".mark").forEach(mark => mark.remove());
  list.classList.toggle("fresh", Boolean(fresh));
  let turn = 0;
  for (const [id, { label }] of Object.entries(FIELDS)) {
    const line = list.children[expense[id].line - 1];
    if (!line) continue;
    let mark = line.querySelector(".mark");
    if (!mark) {
      mark = el("span", { className: "mark", lang: "en" }, hand());
      mark.style.setProperty("--turn", turn++);
      line.append(mark);
    }
    mark.append(el("b", {}, label));
  }
}
