// Drives a real Chrome without a window, through the same door its DevTools use. Node already has WebSocket, so no library is needed.
// https://chromedevtools.github.io/devtools-protocol/
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PLACES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
];
export const chromePath = PLACES.find(path => path && existsSync(path));

const KEYS = { Tab: 9, Enter: 13, Escape: 27, Space: 32, ArrowDown: 40, ArrowUp: 38 };

export async function openChrome({ profile, flags = ["--headless=new"] } = {}) {
  const folder = profile ?? mkdtempSync(join(tmpdir(), "papelito-"));  // a new profile, so the Chrome of the person is never touched
  const chrome = spawn(chromePath, [...flags, "--remote-debugging-port=0", `--user-data-dir=${folder}`, "--no-first-run", "--no-default-browser-check", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const closed = new Promise(done => chrome.once("exit", done));
  const address = await new Promise((found, fail) => {
    let log = "";
    chrome.stderr.on("data", part => { log += part; const match = /ws:\/\/\S+/.exec(log); if (match) found(match[0]); });
    chrome.once("exit", () => fail(new Error(`Chrome did not start:\n${log}`)));
  });

  const socket = new WebSocket(address), waiting = new Map(), listeners = new Map();
  await new Promise(open => socket.addEventListener("open", open, { once: true }));
  let last = 0;
  socket.addEventListener("message", ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data);
    if (!id) return listeners.get(sessionId)?.(method, params);
    const { done, fail } = waiting.get(id);
    waiting.delete(id);
    error ? fail(new Error(error.message)) : done(result);
  });
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
    waiting.set(++last, { done, fail });
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });

  return {
    /** A tab. The functions of `before` run in the page before its own code, to put a fake AI or to break something. */
    async open(url, { width = 1280, height = 900, before = [], reducedMotion = false } = {}) {
      const { browserContextId } = await send("Target.createBrowserContext");
      const { targetId } = await send("Target.createTarget", profile ? { url: "about:blank" } : { url: "about:blank", browserContextId });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      const tell = (method, params) => send(method, params, sessionId), errors = [], requests = [];
      let loaded;
      listeners.set(sessionId, (method, params) => {
        if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
        if (method === "Log.entryAdded" && params.entry.level === "error") errors.push(params.entry.text);
        if (method === "Network.requestWillBeSent") requests.push(params.request.url);
        if (method === "Page.loadEventFired") loaded?.();
      });
      for (const domain of ["Page", "Runtime", "Log", "Network", "Accessibility", "Profiler"]) await tell(`${domain}.enable`);
      await tell("Profiler.startPreciseCoverage", { callCount: true, detailed: true });
      await tell("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
      if (reducedMotion) await tell("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      for (const change of before) await tell("Page.addScriptToEvaluateOnNewDocument", { source: `(${change})()` });

      const page = {
        errors, requests, tell,
        async go(to) {
          const ready = new Promise(done => { loaded = done; });
          await tell("Page.navigate", { url: to });
          await ready;
        },
        /** Runs a function inside the page and brings back what it returns. */
        async run(code, ...values) {
          const { result, exceptionDetails } = await tell("Runtime.evaluate", { expression: `(${code})(...${JSON.stringify(values)})`, awaitPromise: true, returnByValue: true, userGesture: true });
          if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
          return result.value;
        },
        async until(code, ...values) {
          for (let tries = 0; tries < 200; tries++) {
            if (await page.run(code, ...values)) return;
            await new Promise(done => setTimeout(done, 25));
          }
          throw new Error(`It never happened: ${code}`);
        },
        async press(key, times = 1) {
          const [name, shift] = key.startsWith("Shift+") ? [key.slice(6), 8] : [key, 0];
          const event = { key: name === "Space" ? " " : name, code: name, windowsVirtualKeyCode: KEYS[name], modifiers: shift };
          for (let i = 0; i < times; i++) {
            await tell("Input.dispatchKeyEvent", { type: "keyDown", ...event, text: { Enter: "\r", Space: " " }[name] });
            await tell("Input.dispatchKeyEvent", { type: "keyUp", ...event });
          }
        },
        write: text => tell("Input.insertText", { text }),
        async picture(options = {}) { return Buffer.from((await tell("Page.captureScreenshot", { format: "png", ...options })).data, "base64"); },
        coverage: async () => (await tell("Profiler.takePreciseCoverage")).result,
        close: () => send("Target.closeTarget", { targetId }),
      };
      await page.go(url);
      return page;
    },
    async close() {
      await send("Browser.close").catch(() => {});
      await closed;
      socket.close();
      if (!profile) rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    },
  };
}
