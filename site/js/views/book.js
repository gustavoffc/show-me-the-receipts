// The list of saved expenses and what they add up to.
import { pesos, shortDate } from "../format.js";
import { CATEGORIES } from "../receipt.js";
import { toCsv, totals } from "../book.js";
import { el } from "./dom.js";

export function drawBook(section, list) {
  const find = id => section.querySelector(`#${id}`);
  find("book-empty").hidden = list.length > 0;
  find("book-full").hidden = list.length === 0;

  find("saved").replaceChildren(...list.map(one => {
    const remove = el("button", { type: "button", value: one.id }, "Delete");
    remove.setAttribute("aria-label", `Delete ${one.supplier}, ${pesos(one.total)}`);
    return el("li", {}, el("b", {}, one.supplier), el("span", { className: "sum" }, pesos(one.total)), el("span", { className: "when" }, `${shortDate(one.date)}, ${CATEGORIES[one.category].toLowerCase()}`), remove);
  }));

  const sums = totals(list), all = sums.reduce((sum, one) => sum + one.total, 0);
  find("totals").replaceChildren(...[...sums.map(({ category, total }) => [CATEGORIES[category], total]), ["All together", all]]
    .map(([name, total]) => el("div", {}, el("dt", {}, name), el("dd", {}, pesos(total)))));

  const link = find("csv");
  URL.revokeObjectURL(link.href);
  link.href = URL.createObjectURL(new Blob([toCsv(list)], { type: "text/csv" }));
}
