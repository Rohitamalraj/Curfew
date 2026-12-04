// Agent emergency-pulls every ticker's position (risk-reducing, instant). Used before retiring a vault.
import { TICKERS, tickerCfg } from "./config.js";
import { readChain } from "./chain.js";
import { execute } from "./executor.js";
for (const t of TICKERS) {
  const c = tickerCfg(t);
  if ((await readChain(c)).liquidity > 0n) await execute(c, { kind: "EMERGENCY_PULL" }, "Retiring vault v2 (widen fix): exit position before migration.", "code");
  else console.log(t, "no position");
}
