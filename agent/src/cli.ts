// Owner / judge controls (the dashboard's judge panel calls the same functions).
//   npx tsx src/cli.ts event TSLA 10 [EARNINGS] [HIGH] ["note"]     schedule an event N minutes from now
//   npx tsx src/cli.ts headline TSLA "text"                          inject an (untrusted) headline
//   npx tsx src/cli.ts approve TSLA <txId>                           owner approves a held redeployLarge
//   npx tsx src/cli.ts pending                                       list held requests from the log
import fs from "node:fs";
import path from "node:path";
import { addManualEvent, type CalEvent } from "./calendar.js";
import { approveHeld } from "./executor.js";
import { tickerCfg } from "./config.js";
import { DATA_DIR } from "./log.js";

const [cmd, ...a] = process.argv.slice(2);

if (cmd === "event") {
  const [t, min, type = "EARNINGS", severity = "HIGH", note = "scheduled from owner panel"] = a;
  const ev = addManualEvent({
    ticker: t.toUpperCase(), type: type as CalEvent["type"], severity: severity as CalEvent["severity"],
    time: new Date(Date.now() + Number(min) * 60_000).toISOString(), note,
  });
  console.log("scheduled", ev);
} else if (cmd === "headline") {
  const [t, text] = a;
  fs.appendFileSync(path.join(DATA_DIR, "headlines.jsonl"), JSON.stringify({ at: new Date().toISOString(), ticker: t.toUpperCase(), text }) + "\n");
  console.log("headline queued for", t.toUpperCase());
} else if (cmd === "approve") {
  const [t, txId] = a;
  const hash = await approveHeld(tickerCfg(t.toUpperCase()), BigInt(txId));
  console.log("approved", hash);
} else if (cmd === "pending") {
  const lines = fs.readFileSync(path.join(DATA_DIR, "actions.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const approved = new Set(lines.filter((l) => l.action === "APPROVE_HELD" || l.action === "CANCEL_HELD").map((l) => `${l.ticker}:${l.txId}`));
  for (const l of lines.filter((l) => l.status === "HELD" && !approved.has(`${l.ticker}:${l.txId}`))) console.log(l.ticker, "txId", l.txId, l.at, l.url);
} else {
  console.log("usage: event|headline|approve|pending (see header)");
}
