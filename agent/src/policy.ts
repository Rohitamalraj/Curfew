// Policy validator: turns an LLM Decision into concrete, mandate-compliant vault calls, or rejects it.
// Runs BEFORE anything is signed. The vault and Bloxchain enforce the same limits again on-chain.
import type { ChainState } from "./chain.js";
import { alignDown, alignUp, amountsForLiquidity, tickToUsd } from "./chain.js";
import type { Decision, Trigger } from "./llm.js";
import { CFG, type TickerCfg } from "./config.js";

export type Plan =
  | { kind: "WIDEN"; lower: number; upper: number }
  | { kind: "PULL"; bps: number }
  | { kind: "EMERGENCY_PULL" }
  | { kind: "REDEPLOY"; lower: number; upper: number; liquidity: bigint; valueUsd: number }
  | { kind: "REDEPLOY_LARGE"; lower: number; upper: number; liquidity: bigint; valueUsd: number };

export interface Validated {
  plans: Plan[];
  rejected: string[];
}

const DERISK = new Set(["NONE", "WIDEN", "PULL", "WIDEN_AND_PULL"]);

export function validate(d: Decision, trigger: Trigger, s: ChainState, c: TickerCfg): Validated {
  const plans: Plan[] = [];
  const rejected: string[] = [];
  const m = s.mandate;
  const sp = CFG.tickSpacing;

  // Untrusted text may only ever lead to de-risking.
  if (trigger === "HEADLINE" && !DERISK.has(d.action)) {
    return { plans, rejected: [`${d.action} not allowed from a headline (de-risk only)`] };
  }

  const hasPos = s.liquidity > 0n;

  if ((d.action === "WIDEN" || d.action === "WIDEN_AND_PULL") && hasPos) {
    const want = clamp(d.params.widthTicks ?? (s.tickUpper - s.tickLower) * 2, 0, m.maxWidthTicks);
    const curW = s.tickUpper - s.tickLower;
    if (want <= curW) rejected.push(`widen to ${want} ticks is not wider than current ${curW}`);
    else {
      // Grow symmetrically around the current range, always containing it.
      const extra = (want - curW) / 2;
      const lower = alignDown(s.tickLower - extra, sp);
      const upper = alignUp(s.tickUpper + extra, sp);
      if (upper - lower > m.maxWidthTicks) rejected.push(`widen exceeds maxWidthTicks ${m.maxWidthTicks}`);
      else plans.push({ kind: "WIDEN", lower, upper });
    }
  }

  if ((d.action === "PULL" || d.action === "WIDEN_AND_PULL") && hasPos) {
    const bps = clamp(Math.round(d.params.pullBps ?? 5000), 1, 10_000);
    plans.push(bps === 10_000 ? { kind: "EMERGENCY_PULL" } : { kind: "PULL", bps });
  }

  if (d.action === "REDEPLOY") {
    if (!s.mandateActive) return { plans, rejected: ["mandate inactive: risk-adding actions disabled"] };
    const readyAt = s.lastDeRiskAt + m.cooldownSec;
    if (Date.now() / 1000 < readyAt) return { plans, rejected: [`cooldown until ${new Date(readyAt * 1000).toISOString()}`] };

    const width = clamp(alignUp(d.params.widthTicks ?? CFG.rthWidthTicks, 2 * sp), m.minWidthTicks, m.maxWidthTicks);
    const lower = alignDown(s.tick - width / 2, sp);
    const upper = lower + alignUp(width, sp);
    const small = Number(m.maxRedeploySmall) / 1e6;
    const large = Number(m.maxRedeployLarge) / 1e6;

    // Max liquidity the vault's tokens (idle + current position) can fund in this range, at 97% for rounding.
    const funds = totalFunds(s, c);
    const unit = amountsForLiquidity(1, s.tick, lower, upper);
    const lMaxByFunds = Math.min(
      unit.a0 > 0 ? (funds.a0 / unit.a0) : Infinity,
      unit.a1 > 0 ? (funds.a1 / unit.a1) : Infinity,
    ) * 0.97;
    const valuePerL = valueUsd(unit, c, s.tick);
    // Held requests execute later (when the owner approves), after prices may have moved: leave more headroom.
    const sized = (usd: number, headroom = 1) => {
      const l = Math.min(lMaxByFunds * headroom, usd / valuePerL);
      return { liquidity: BigInt(Math.floor(l)), valueUsd: l * valuePerL };
    };

    const now = sized(Math.min(d.params.targetValueUsd ?? small, small * 0.98));
    if (now.liquidity > 0n) plans.push({ kind: "REDEPLOY", lower, upper, ...now });
    const full = d.params.fullValueUsd ?? 0;
    if (full > small) {
      const big = sized(Math.min(full, large * 0.98), 0.85 / 0.97);
      if (big.liquidity > now.liquidity) plans.push({ kind: "REDEPLOY_LARGE", lower, upper, ...big });
    }
  }

  return { plans, rejected };
}

/** Raw token amounts the vault controls (idle + in position), as stock/usdc mapped to pool order a0/a1. */
function totalFunds(s: ChainState, c: TickerCfg) {
  const inPos = amountsForLiquidity(Number(s.liquidity), s.tick, s.tickLower, s.tickUpper);
  const stock = Number(s.idleStock) + (c.stockIs0 ? inPos.a0 : inPos.a1);
  const usdc = Number(s.idleUsdc) + (c.stockIs0 ? inPos.a1 : inPos.a0);
  return c.stockIs0 ? { a0: stock, a1: usdc } : { a0: usdc, a1: stock };
}

function valueUsd(a: { a0: number; a1: number }, c: TickerCfg, tick: number) {
  const px = tickToUsd(tick, c.stockIs0);
  const [stockRaw, usdcRaw] = c.stockIs0 ? [a.a0, a.a1] : [a.a1, a.a0];
  return (stockRaw / 1e18) * px + usdcRaw / 1e6;
}

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
