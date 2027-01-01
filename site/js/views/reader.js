// Tells who does the pointing in this browser, and offers the download of the AI when there is one.

// The text for "unavailable" is also the one written in index.html, so most visitors never see it change. A test compares them
const RULES = "Simple rules do the pointing. They are good with invoices and bad with messages, so check each value.";
const SAYS = {
  available: "The AI of this browser does the pointing. It runs on this computer, and the receipt stays here.",
  downloadable: `${RULES} This browser can have its own AI: it is free, it weighs several GB and it is downloaded once.`,
  downloading: "The browser is downloading its AI. Until it is here, simple rules do the pointing.",
  failed: "The browser could not download its AI. It needs 22 GB free and a network without a data limit. Simple rules keep doing the pointing.",
  unavailable: `${RULES} The AI is not in this browser: it needs Chrome on a powerful computer with 22\u00a0GB free.`,
};

export function drawReader(section, status, progress) {
  const find = id => section.querySelector(`#${id}`), busy = progress !== undefined;
  const says = busy ? "Downloading the AI. You can read receipts meanwhile." : SAYS[status];
  // A screen reader reads this text every time it is written, so it is only written when it changes
  if (find("reader-says").textContent !== says) find("reader-says").textContent = says;
  find("download").hidden = busy || status === "available" || status === "unavailable";
  find("download").textContent = { downloading: "Show the download", failed: "Try again" }[status] ?? "Download the AI";
  find("download-bar").hidden = !busy;
  find("progress").value = progress ?? 0;
  find("percent").textContent = `${Math.round((progress ?? 0) * 100)}%`;
}
