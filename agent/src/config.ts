import type { Address } from "viem";
import { env } from "../../scripts/src/env.js";

export const TICKERS = (process.env.AGENT_TICKERS ?? "TSLA,AMD").split(",").map((s) => s.trim().toUpperCase());

export interface TickerCfg {
  ticker: string;
  stock: Address;
  account: Address;
  vault: Address;
  agentKeyEnv: string;
  ensName: string;
  stockIs0: boolean;
}

export const USDC = env("TUSDC") as Address;

export function tickerCfg(t: string): TickerCfg {
  const stock = env(`STOCK_${t}`) as Address;
  return {
    ticker: t,
    stock,
    account: env(`ACCOUNT_${t}`) as Address,
    vault: env(`VAULT_${t}`) as Address,
    agentKeyEnv: `AGENT_SIGNER_PK_${t}`,
    ensName: `${t.toLowerCase()}.${process.env.ENS_PARENT ?? "curfew.eth"}`,
    stockIs0: BigInt(stock) < BigInt(USDC),
  };
}

/** Tunables (policy caps themselves come from the on-chain mandate). */
export const CFG = {
  loopSec: Number(process.env.AGENT_LOOP_SEC ?? 45),
  dryRun: process.env.DRY_RUN === "1",
  tickSpacing: 60,
  preEventMin: Number(process.env.PRE_EVENT_MIN ?? 30),
  postEventMin: Number(process.env.POST_EVENT_MIN ?? 15),
  emergencyBps: Number(process.env.EMERGENCY_BPS ?? 300), // pool vs reference
  jumpBps: Number(process.env.JUMP_BPS ?? 200), // reference move within jumpWindowSec
  jumpWindowSec: 300,
  closedMinWidthTicks: 2400, // market closed, nothing scheduled: moderately wider
  rthWidthTicks: 1200, // regular hours, nothing scheduled: narrow
  llmModel: process.env.LLM_MODEL ?? "openai/gpt-oss-120b",
};
