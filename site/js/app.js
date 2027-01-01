// Connects the pieces: what the person does changes the state, and the views draw it again.
import { aiStatus, downloadAi } from "./ai.js";
import { openBook } from "./book.js";
import { check } from "./check.js";
import { examples } from "./examples.js";
import { bestMoney, taxId } from "./find.js";
import { pesos } from "./format.js";
import { readReceipt } from "./read.js";
import { CATEGORIES, copyFrom, FIELDS, splitLines, whereItSays } from "./receipt.js";
import { drawBook } from "./views/book.js";
import { drawChoices, drawCopy, startCopy, verdict } from "./views/copy.js";
import { drawLines, pointAt } from "./views/paper.js";
import { drawReader } from "./views/reader.js";

const $ = id => document.getElementById(id);
const paste = $("paste"), text = $("text"), paper = $("paper"), list = $("lines"), form = $("expense");

// A browser can block the storage, and then even looking at it throws
const book = openBook((() => { try { return localStorage; } catch { return null; } })());

const blank = () => ({ lines: [], expense: copyFrom([], {}), categoryFrom: "", checked: false });
let state = blank(), stop = null, deleted = null, ai = "unavailable";

const reasons = () => check(state.expense, { lines: state.lines, saved: book.all() });

function draw(fresh) {
  const found = state.checked ? reasons() : [];
  pointAt(list, state.expense, fresh);
  drawCopy(form, state.expense, found, state.categoryFrom);
  form.classList.toggle("fresh", Boolean(fresh));
  $("verdict").textContent = state.checked ? verdict(found) : "";
  $("verdict").classList.toggle("stops", found.some(reason => reason.stops));
}

/** Shows the box to paste, or the numbered lines. */
function show(what) {
  paste.hidden = what !== "paste";
  paper.hidden = what === "paste";
  paper.classList.toggle("reading", what === "reading");
  form.inert = what === "reading";  // what somebody writes now would be lost when the reading ends
  $("stop").hidden = what !== "reading";
  $("change").hidden = what === "reading";
}

const WHY = {
  none: "Read by simple rules.",
  stopped: "You did not wait for the AI, so simple rules read it.",
  slow: "The AI took too long, so simple rules read it.",
  long: "This is too long for the AI, so simple rules read it.",
  failed: "The AI failed, so simple rules read it.",
};

async function read() {
  const lines = splitLines(text.value);
  // The browser shows this message next to the box, and takes the person there
  text.setCustomValidity(lines.length ? "" : "There is nothing to read yet. Paste a receipt, or try one of the examples.");
  if (!text.reportValidity()) return;

  state = blank();
  drawLines(list, lines);
  drawChoices(form, []);
  draw();
  show("reading");
  $("stop").focus();
  $("copy-says").textContent = ai === "available" ? "The AI is reading. The first time it takes longer." : "Reading.";

  stop = new AbortController();
  const { by, why, copied, seconds } = await readReceipt(text.value, { signal: stop.signal });
  const found = Object.keys(FIELDS).filter(id => copied[id].line).length;
  state = { lines, expense: copied, checked: true, categoryFrom: by === "ai" ? "Chosen by the AI" : "Chosen by simple rules" };
  drawChoices(form, lines);
  show("lines");
  draw(true);
  $("copy-says").textContent = `${by === "ai" ? `Read by the AI in ${seconds.toFixed(1)} seconds.` : WHY[why]} ${found} of 5 values found on the paper. ${verdict(reasons())}`;
  $("copy-title").focus();
}

paste.addEventListener("submit", event => { event.preventDefault(); read(); });
$("stop").addEventListener("click", () => stop.abort());
$("change").addEventListener("click", () => { show("paste"); text.focus(); });
// The buttons are in index.html. If this added them, the page would jump when it starts
$("examples").addEventListener("click", ({ target }) => {
  const receipt = examples()[target.textContent];
  if (receipt) { text.value = receipt; read(); }
});

// A value typed by hand is looked for on the paper: if a line says it, the hand goes there
form.addEventListener("input", ({ target }) => {
  if (target.id === "category") Object.assign(state, { expense: { ...state.expense, category: target.value }, categoryFrom: "Chosen by you" });
  else if (target.id in FIELDS) {
    const value = target.id === "total" ? bestMoney(target.value)?.value ?? "" : target.value;
    state.expense = { ...state.expense, [target.id]: { value, line: whereItSays(target.id, value, state.lines) } };
  } else {
    // Here the line stays where the person put it, even if it says nothing: with the arrows, they may be going to another one
    const id = target.id.replace("-line", ""), line = Number(target.value);
    const found = line ? FIELDS[id].read(state.lines[line - 1]) : { value: "" };
    state.expense = { ...state.expense, [id]: { ...found, line } };
  }
  draw();
});

// On leaving the field, the value is written the tidy way
form.addEventListener("focusout", ({ target }) => {
  if (target.id === "taxId" && taxId(target.value)) state.expense.taxId.value = taxId(target.value);
  setTimeout(draw);
});

form.addEventListener("submit", event => {
  event.preventDefault();
  state.checked = true;
  draw();
  const first = reasons().find(reason => reason.stops);
  if (first) return form.elements[first.field].focus();

  const { supplier, taxId: tax, number, date, total, category } = state.expense;
  const expense = { id: crypto.randomUUID(), supplier: supplier.value.trim(), taxId: tax.value, number: number.value.trim(), date: date.value, total: total.value, category };
  try { book.add(expense); } catch {
    $("copy-says").textContent = "The browser did not let the page save it. It may be full, or this is a private window. The expense is still here.";
    return $("copy-title").focus();
  }
  state = blank();
  text.value = "";
  drawLines(list, []);
  drawChoices(form, []);
  draw();
  show("paste");
  drawBook(document.querySelector(".book"), book.all());
  $("undo").hidden = true;
  $("copy-says").textContent = `Saved: ${expense.supplier}, ${pesos(expense.total)}. Ready for the next one.`;
  text.focus();
});

$("saved").addEventListener("click", ({ target }) => {
  if (target.type !== "button") return;
  deleted = book.remove(target.value);
  drawBook(document.querySelector(".book"), book.all());
  $("book-says").textContent = `Deleted: ${deleted.supplier}, ${pesos(deleted.total)}.`;
  $("undo").hidden = false;
  $("undo").focus();
});
$("undo").addEventListener("click", () => {
  book.add(deleted);
  drawBook(document.querySelector(".book"), book.all());
  $("book-says").textContent = `${deleted.supplier} is back.`;
  $("undo").hidden = true;
  $("book-title").focus();
});

$("download").addEventListener("click", async () => {
  const section = document.querySelector(".reader");
  drawReader(section, "downloading", 0);
  try {
    await downloadAi(done => drawReader(section, "downloading", done));
    ai = await aiStatus();
    drawReader(section, ai);
  } catch {
    drawReader(section, "failed");
  }
});

// The same list open in another tab
addEventListener("storage", () => drawBook(document.querySelector(".book"), book.all()));

startCopy(form);
draw();
drawBook(document.querySelector(".book"), book.all());
ai = await aiStatus();
drawReader(document.querySelector(".reader"), ai);
