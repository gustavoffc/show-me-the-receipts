// The whole trip, in a real browser. The AI here is a stand-in: it proves the page works, not that the AI is right (that is in eval/).
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { serve } from "../../tools/serve.js";
import { chromePath, openChrome } from "./chrome.js";
import { addCoverage, coverageTable } from "./coverage.js";

// On GitHub they are never skipped: there, a green result has to mean that somebody looked
const skip = chromePath || process.env.CI ? false : "there is no Chrome on this computer (CHROME_PATH says where it is)";
let chrome, server, home, page;

// PAGE is the address of a published page. Without it, the tests use the code of this folder
before(async () => {
  if (skip) return;
  chrome = await openChrome();
  if (!process.env.PAGE) server = await serve(0);
  home = process.env.PAGE ?? `http://localhost:${server.address().port}/`;
});
after(async () => {
  if (skip) return;
  await chrome?.close();
  server?.close();
  console.table(coverageTable());
});
afterEach(async () => {
  if (!page) return;
  const { errors, requests } = page;
  await addCoverage(page, home);
  await page.close();
  page = null;
  assert.deepEqual(errors, [], "the page had errors");
  assert.deepEqual(requests.filter(url => !url.startsWith(home) && !/^(data|blob|about):/.test(url)), [], "the page called somebody outside");
});

// A few days ago, because a receipt from more than a year ago gets a warning. Sweden writes the days like the code: 2026-12-26
const day = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), ON_PAPER = day.toLocaleDateString("es-AR"), IN_CODE = day.toLocaleDateString("sv-SE");
const INVOICE = `LIMPIEZA EL CARPINCHO SRL\nCUIT 30-12345678-1\nFactura B 0003-00001234\nFecha ${ON_PAPER}\nLavandina $ 30.000,00\nEnvío $ 5.000,00\nTOTAL $ 35.000,00`;
const MESSAGE = `el arreglo salía 150 mil\npero te lo dejo en 130 mil\npasé el ${ON_PAPER}\nSaludos, Nico Refrigeración`;

// What a person sees, in one object
const look = () => {
  const $ = id => document.getElementById(id);
  return {
    says: $("copy-says").textContent, verdict: $("verdict").textContent, focus: document.activeElement.id || document.activeElement.textContent,
    values: Object.fromEntries(["supplier", "taxId", "number", "date", "total", "category"].map(id => [id, $(id).value])),
    from: Object.fromEntries(["supplier", "taxId", "number", "date", "total"].map(id => [id, $(`${id}-line`).selectedOptions[0].textContent])),
    hands: [...document.querySelectorAll("#lines .mark")].map(mark => `${[...mark.closest("ol").children].indexOf(mark.parentElement) + 1} ${mark.textContent}`),
    why: [...document.querySelectorAll(".why li")].map(li => li.textContent),
    saved: [...document.querySelectorAll("#saved b")].map(b => b.textContent), reading: $("paper").classList.contains("reading"), pasting: !$("paste").hidden,
  };
};
const fill = (id, value) => {
  const field = document.getElementById(id);
  field.focus();
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.blur();
};
const click = text => [...document.querySelectorAll("button, a")].find(one => one.textContent === text && one.checkVisibility()).click();
const readIt = async text => {
  await page.run(fill, "text", text);
  await page.run(click, "Read it");
  await page.until(() => document.activeElement.id === "copy-title");
  return page.run(look);
};

// The Chrome of this computer may have its own AI, or start to download it. The tests take it away, and put the one they need
const noAi = () => { delete globalThis.LanguageModel; };
const open = ({ before = [], ...options } = {}) => chrome.open(home, { before: [noAi, ...before], ...options });
const goodAi = () => {
  globalThis.asked = [];
  globalThis.LanguageModel = {
    availability: async () => "available",
    create: async options => ({
      prompt: async paper => { asked.push({ paper, options }); await new Promise(done => setTimeout(done, 150)); return '{"supplier":4,"taxId":0,"number":0,"date":3,"total":2,"category":"repairs"}'; },
      destroy() {},
    }),
  };
};
const silentAi = () => {
  globalThis.LanguageModel = {
    availability: async () => "available",
    create: async () => ({ prompt: (_, { signal }) => new Promise((_, fail) => signal.addEventListener("abort", () => fail(signal.reason))), destroy() {} }),
  };
};
const farAi = () => {
  let here = false;
  globalThis.created = 0;
  globalThis.LanguageModel = {
    availability: async () => (here ? "available" : "downloadable"),
    create: async ({ monitor }) => {
      created++;
      let tell;
      monitor?.({ addEventListener: (_, listener) => { tell = listener; } });
      for (const loaded of [0, .5, 1]) { tell?.({ loaded }); await new Promise(done => setTimeout(done, 80)); }
      here = true;
      return { prompt: async () => "{}", destroy() {} };
    },
  };
};

test("with the keyboard alone: paste, read, save, and it is still there tomorrow", { skip }, async () => {
  page = await open();
  await page.press("Tab");
  assert.equal((await page.run(look)).focus, "text");
  await page.write(INVOICE);
  await page.press("Tab");
  assert.equal((await page.run(look)).focus, "Read it");
  await page.press("Enter");
  await page.until(() => document.activeElement.id === "copy-title");
  const read = await page.run(look);
  assert.deepEqual(read.values, { supplier: "LIMPIEZA EL CARPINCHO SRL", taxId: "30-12345678-1", number: "0003-00001234", date: IN_CODE, total: "35.000,00", category: "cleaning" });
  assert.deepEqual(read.hands, ["1 Supplier", "2 Tax ID", "3 Number", "4 Date", "7 Total"]);
  assert.match(read.says, /5 of 5 values found on the paper. Ready to save/);

  // Going forward with Tab reaches the button that saves
  for (let i = 0; (await page.run(look)).focus !== "Save expense"; i++) { assert.ok(i < 20, "Tab never got to the button"); await page.press("Tab"); }
  await page.press("Enter");
  const saved = await page.run(look);
  assert.deepEqual(saved.saved, ["LIMPIEZA EL CARPINCHO SRL"]);
  assert.match(saved.says, /^Saved: LIMPIEZA EL CARPINCHO SRL/);
  assert.equal(saved.focus, "text");
  assert.equal(saved.values.total, "");

  await page.go(home);
  assert.deepEqual((await page.run(look)).saved, ["LIMPIEZA EL CARPINCHO SRL"]);
});

test("who points says the same before and after the code starts", { skip }, async () => {
  page = await open();
  const html = await (await fetch(home)).text();
  assert.ok(html.replace("&nbsp;", "\u00a0").includes(await page.run(() => document.getElementById("reader-says").outerHTML.replace("&nbsp;", "\u00a0"))));
});

test("the AI points at the right price where the rules see two", { skip }, async () => {
  page = await open({ before: [goodAi] });
  await page.until(() => document.getElementById("reader-says").textContent.startsWith("The AI of this browser does the pointing"));
  await page.run(fill, "text", MESSAGE);
  await page.run(click, "Read it");
  const waiting = await page.run(look);
  assert.ok(waiting.reading);
  assert.equal(waiting.focus, "stop");
  assert.match(waiting.says, /^The AI is reading/);
  // Nobody can say yet that something is not on the paper, and what is written now would be lost
  assert.deepEqual(await page.run(() => [document.getElementById("expense").inert, document.getElementById("total-line").checkVisibility({ visibilityProperty: true })]), [true, false]);
  await page.until(() => document.activeElement.id === "copy-title");
  const read = await page.run(look);
  assert.match(read.says, /^Read by the AI in \d/);
  assert.deepEqual(read.values, { supplier: "Nico Refrigeración", taxId: "", number: "", date: IN_CODE, total: "130.000,00", category: "repairs" });
  assert.deepEqual(read.hands, ["2 Total", "3 Date", "4 Supplier"]);
  assert.equal(read.from.taxId, "Not found on the paper");
  assert.match((await page.run(() => asked))[0].paper, /^1: el arreglo salía 150 mil\n2: /);
});

test("who does not want to wait for the AI gets the rules", { skip }, async () => {
  page = await open({ before: [silentAi] });
  await page.run(fill, "text", INVOICE);
  await page.run(click, "Read it");
  await page.press("Enter");  // the focus is already on "Do not wait for the AI"
  await page.until(() => document.activeElement.id === "copy-title");
  const read = await page.run(look);
  assert.match(read.says, /^You did not wait for the AI, so simple rules read it/);
  assert.equal(read.values.total, "35.000,00");
});

test("the AI is only downloaded when somebody asks for it", { skip }, async () => {
  page = await open({ before: [farAi] });
  await page.until(() => document.getElementById("download").checkVisibility());
  await readIt(INVOICE);
  assert.equal(await page.run(() => created), 0);
  await page.run(click, "Download the AI");
  await page.until(() => document.getElementById("percent").textContent === "50%" && document.getElementById("progress").value === .5);
  await page.until(() => document.getElementById("reader-says").textContent.startsWith("The AI of this browser does the pointing"));
  assert.equal(await page.run(() => document.getElementById("progress").checkVisibility() || document.getElementById("download").checkVisibility()), false);
});

test("a download that fails says what it needs, and can be tried again", { skip }, async () => {
  page = await open({ before: [() => { globalThis.LanguageModel = { availability: async () => "downloadable", create: async () => { throw new Error("no space"); } }; }] });
  await page.until(() => document.getElementById("download").checkVisibility());
  await page.run(click, "Download the AI");
  await page.until(() => /could not download its AI. It needs 22 GB/.test(document.getElementById("reader-says").textContent));
  assert.ok(await page.run(() => document.getElementById("download").checkVisibility() && document.getElementById("download").textContent === "Try again"));
  assert.equal((await readIt(INVOICE)).values.total, "35.000,00");
});

test("a wrong finger is corrected by choosing another line", { skip }, async () => {
  page = await open();
  const read = await readIt(MESSAGE);
  assert.equal(read.from.total, "Not found on the paper");
  assert.equal(read.verdict, "1 thing to fix before saving.");
  await page.run(fill, "total-line", "2");
  const fixed = await page.run(look);
  assert.equal(fixed.values.total, "130.000,00");
  assert.ok(fixed.hands.includes("2 Total"));
  assert.equal(fixed.verdict, "Ready to save.");

  // A line that says nothing stays chosen. With the arrows of the keyboard, it is a step on the way to another one
  await page.run(fill, "total-line", "4");
  const empty = await page.run(look);
  assert.equal(empty.from.total, "Line 4: Saludos, Nico Refrigeración");
  assert.equal(empty.values.total, "");
});

test("a value written by hand is looked for on the paper, and marked when it is not there", { skip }, async () => {
  page = await open();
  await readIt(INVOICE);
  await page.run(fill, "total", "30000");
  let now = await page.run(look);
  assert.equal(now.from.total, "Line 5: Lavandina $ 30.000,00");
  assert.equal(now.values.total, "30.000,00");
  await page.run(fill, "total", "99 mil");
  now = await page.run(look);
  assert.equal(now.from.total, "Written by hand, not on the paper");
  assert.equal(now.values.total, "99.000,00");
  assert.ok(!now.hands.some(hand => hand.includes("Total")));
});

test("what is wrong stops the save and takes the person to the place", { skip }, async () => {
  page = await open();
  await page.run(click, "One with problems");
  await page.until(() => document.activeElement.id === "copy-title");
  assert.equal((await page.run(look)).why.length, 3);
  await page.run(click, "Save expense");
  let now = await page.run(look);
  assert.equal(now.focus, "taxId");
  assert.deepEqual(now.saved, []);
  await page.run(fill, "taxId", "");
  await page.run(fill, "date", IN_CODE);
  await page.run(fill, "total", "150000");
  await page.run(click, "Save expense");
  now = await page.run(look);
  assert.deepEqual(now.saved, ["VIZCACHA PEST CONTROL"]);
});

test("without a paper, everything can be written by hand", { skip }, async () => {
  page = await open();
  await page.run(click, "Save expense");
  let now = await page.run(look);
  assert.equal(now.focus, "supplier");
  assert.equal(now.why.length, 3);
  for (const [id, value] of [["supplier", "Kiosco de la esquina"], ["date", IN_CODE], ["total", "3.500"], ["category", "other"]]) await page.run(fill, id, value);
  await page.run(click, "Save expense");
  now = await page.run(look);
  assert.deepEqual(now.saved, ["Kiosco de la esquina"]);
});

test("delete, and undo", { skip }, async () => {
  page = await open();
  await readIt(INVOICE);
  await page.run(click, "Save expense");
  await page.run(click, "Delete");
  let now = await page.run(look);
  assert.deepEqual([now.saved, now.focus], [[], "undo"]);
  await page.press("Enter");
  now = await page.run(look);
  assert.deepEqual([now.saved, now.focus], [["LIMPIEZA EL CARPINCHO SRL"], "book-title"]);
  // The same receipt again gets a warning
  assert.match((await readIt(INVOICE)).why[0], /already saved this one/);
});

test("a browser that does not save says so, and nothing is lost", { skip }, async () => {
  page = await open({ before: [() => { Storage.prototype.setItem = () => { throw new Error("full"); }; }] });
  await readIt(INVOICE);
  await page.run(click, "Save expense");
  const now = await page.run(look);
  assert.match(now.says, /did not let the page save it/);
  assert.equal(now.values.total, "35.000,00");
});

test("a receipt with code inside is only text", { skip }, async () => {
  page = await open();
  const read = await readIt('<img src=x onerror="document.title=1">\n<b>TOTAL</b> $ 4.000');
  assert.equal(read.values.total, "4.000,00");
  assert.equal(await page.run(() => document.querySelectorAll("#lines img, #lines li b:not(.mark b)").length), 0);
});

test("the list can be taken to Excel", { skip }, async () => {
  // The page keeps the file it makes, so the test can read what is inside
  page = await open({ before: [() => { const make = URL.createObjectURL; URL.createObjectURL = file => { globalThis.file = file; return make(file); }; }] });
  await readIt(INVOICE);
  await page.run(click, "Save expense");
  const { link, name, content } = await page.run(async () => ({ link: document.getElementById("csv").href, name: document.getElementById("csv").download, content: await file.text() }));
  assert.match(link, /^blob:/);
  assert.equal(name, "show-me-the-receipts.csv");
  assert.ok(content.endsWith(`${IN_CODE};LIMPIEZA EL CARPINCHO SRL;30-12345678-1;0003-00001234;Cleaning;35000,00`), content);
});

test("nothing to read: it says it and waits in the box", { skip }, async () => {
  page = await open();
  await page.run(click, "Read it");
  assert.match(await page.run(() => document.getElementById("text").validationMessage), /nothing to read yet/);
  assert.equal((await page.run(look)).focus, "text");
  assert.equal((await readIt(INVOICE)).values.total, "35.000,00");  // the message does not stay in the way
});

test("it never scrolls sideways, not even with a very long name", { skip }, async () => {
  const paper = `${"UNNOMBRESINESPACIOS".repeat(8)}\n${INVOICE}`;
  for (const width of [320, 360, 412, 768, 1280]) {
    page = await open({ width });
    // Not innerWidth: in a phone it grows with the content, and the test would never fail
    const fits = async when => assert.equal(await page.run(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `${width}px, ${when}`);
    await fits("empty");
    await readIt(paper);
    await fits("with a receipt");
    await page.run(click, "Save expense");
    await fits("with a saved expense");
    assert.match((await readIt(paper)).why[0], /already saved this one: UNNOMBRE/);
    await fits("with a warning");
    assert.deepEqual(page.errors, []);
    await addCoverage(page, home);
    await page.close();
  }
  page = null;
});

test("with reduced motion nothing moves", { skip }, async () => {
  page = await open({ before: [silentAi], reducedMotion: true });
  await page.run(fill, "text", INVOICE);
  await page.run(click, "Read it");
  assert.ok((await page.run(look)).reading);
  assert.equal(await page.run(() => document.getAnimations().length), 0);
  await page.run(click, "Do not wait for the AI");
  await page.until(() => document.activeElement.id === "copy-title");
  assert.equal(await page.run(() => document.getAnimations().length), 0);
});

test("everything that takes the focus has a name for a screen reader", { skip }, async () => {
  page = await open({ before: [farAi] });
  await readIt(INVOICE);
  await page.run(click, "Save expense");
  await readIt(MESSAGE);
  const { nodes } = await page.tell("Accessibility.getFullAXTree");
  const property = (node, name) => node.properties?.find(one => one.name === name)?.value.value;
  const nameless = nodes.filter(node => !node.ignored && property(node, "focusable") && node.role.value !== "RootWebArea" && !node.name?.value.trim());
  assert.deepEqual(nameless.map(node => node.role.value), []);
  assert.ok(nodes.filter(node => property(node, "focusable")).length > 20);
});
