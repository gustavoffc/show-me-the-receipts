// Reads a receipt: somebody points, and the code copies. The AI points when it can, and the rules when it cannot.

import { aiStatus, pointWithAi } from "./ai.js";
import { copyFrom, splitLines } from "./receipt.js";
import { pointWithRules } from "./rules.js";

const PATIENCE = 60_000;  // the first time, the browser has to load the AI in memory

/**
 * It never fails. At worst the rules do the pointing, and `why` tells what happened with the AI:
 * "none" (there is no AI), "stopped" (the person did not want to wait), "slow", "long" (the receipt does not fit) or "failed".
 */
export async function readReceipt(text, { signal, patience = PATIENCE } = {}) {
  const lines = splitLines(text), start = performance.now();
  const answer = (by, pointed, why) => ({ by, why, lines, copied: copyFrom(lines, pointed), seconds: (performance.now() - start) / 1000 });

  if (await aiStatus() !== "available") return answer("rules", pointWithRules(lines), "none");
  const limit = AbortSignal.timeout(patience);
  try {
    return answer("ai", await pointWithAi(lines, signal ? AbortSignal.any([signal, limit]) : limit));
  } catch (error) {
    const why = signal?.aborted ? "stopped" : limit.aborted ? "slow" : error.name === "QuotaExceededError" ? "long" : "failed";
    return answer("rules", pointWithRules(lines), why);
  }
}
