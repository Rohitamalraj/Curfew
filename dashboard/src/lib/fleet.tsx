"use client";
// One live poll of /api/state shared by every /app page, plus helpers that turn raw state into plain language.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getState } from "@/lib/api";
import { usd } from "@/lib/fmt";
import { MoveHorizontal, ArrowDownToLine, TriangleAlert, ArrowUpFromLine, CircleCheck, CircleX, ArrowLeftRight, CalendarClock, Newspaper, PenLine, Ban, ShieldOff, RotateCcw, Activity } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Fleet = any;
type Ctx = { st: Fleet | null; err: string | null; refresh: () => void };
const C = createContext<Ctx>({ st: null, err: null, refresh: () => {} });

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const [st, setSt] = useState<Fleet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const refresh = useCallback(() => { getState().then((s) => { setSt(s); setErr(null); }).catch((e) => setErr(String(e?.message ?? e))); }, []);
  useEffect(() => { refresh(); const i = setInterval(refresh, 6000); return () => clearInterval(i); }, [refresh]);
  return <C.Provider value={{ st, err, refresh }}>{children}</C.Provider>;
}
export const useFleet = () => useContext(C);
export const agentOf = (st: Fleet | null, t: string) => st?.fleet?.find((f: any) => f.ticker === t.toUpperCase());

/** The four states of the agent loop, derived from live chain data. */
export type Mode = "revoked" | "pulled" | "shielded" | "providing";
export const MODES: Record<Mode, { label: string; dot: string; chip: string; blurb: string }> = {
  providing: { label: "Providing", dot: "bg-pos", chip: "bg-pos/10 text-pos", blurb: "Liquidity is in the pool, earning fees." },
  shielded: { label: "Shielded", dot: "bg-warn", chip: "bg-warn/20 text-[#8a5a00]", blurb: "Range widened: a big move can't drain the position." },
  pulled: { label: "Pulled out", dot: "bg-pink", chip: "bg-pink-soft text-pink", blurb: "Most liquidity is back in the vault, safe from the pool." },
  revoked: { label: "Revoked", dot: "bg-neg", chip: "bg-neg/10 text-neg", blurb: "License cleared on ENS: the agent can only de-risk." },
};

export function modeOf(f: Fleet): Mode {
  if (!f.chain.mandate.activeNow) return "revoked";
  const pos = f.chain.position.valueUsd ?? 0, total = f.curfewHoldings.valueUsd || 1;
  if (pos / total < 0.1) return "pulled";
  const { lowerUsd, upperUsd } = f.chain.position;
  if (/wide/i.test(f.agent?.status ?? "") || (lowerUsd && upperUsd / lowerUsd > 1.25)) return "shielded";
  return "providing";
}

/** Step of the lifecycle (0 provide, 1 widen, 2 pull, 3 redeploy). */
export function stepOf(f: Fleet): number {
  const last = f.actions?.find((a: any) => a.status === "EXECUTED");
  if (last && /REDEPLOY/.test(last.action) && Date.now() - Date.parse(last.at) < 15 * 60_000) return 3;
  return { providing: 0, shielded: 1, pulled: 2, revoked: 2 }[modeOf(f)];
}

export function sayOf(f: Fleet, session: string): string {
  const pos = f.chain.position.valueUsd ?? 0, safe = f.curfewHoldings.valueUsd - pos;
  const when = session === "WEEKEND" ? "It's the weekend" : session === "REGULAR" ? "The market is open" : "The market is closed";
  switch (modeOf(f)) {
    case "revoked": return `My license was revoked, so I'm only allowed to make things safer. ${usd(safe, 0)} is parked in the vault.`;
    case "pulled": return `${when}, so I pulled out. Only ${usd(pos, 0)} is in the pool; ${usd(safe, 0)} is safe in the vault.`;
    case "shielded": return `${when}, so I've widened my range and kept ${usd(safe, 0)} safe in the vault. ${usd(pos, 0)} stays in the pool.`;
    default: return `${when} and prices agree, so I'm providing ${usd(pos, 0)} of liquidity and earning fees.`;
  }
}

type IconT = React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
export const ACTION_ICON: Record<string, IconT> = {
  WIDEN: MoveHorizontal, PULL: ArrowDownToLine, EMERGENCY_PULL: TriangleAlert, REDEPLOY: ArrowUpFromLine, REDEPLOY_LARGE: ArrowUpFromLine,
  APPROVE_HELD: CircleCheck, CANCEL_HELD: CircleX, JUDGE_TRADE: ArrowLeftRight, JUDGE_EVENT: CalendarClock, JUDGE_HEADLINE: Newspaper,
  AGENT_EDIT_POLICY: PenLine, TRANSFER_ATTEMPT: Ban, REVOKE: ShieldOff, RESTORE: RotateCcw,
};
export const iconFor = (action: string): IconT => ACTION_ICON[action] ?? Activity;
export const STATUS_CHIP: Record<string, string> = {
  EXECUTED: "bg-pos/10 text-pos", APPROVED: "bg-pos/10 text-pos", CANCELLED: "bg-neg/10 text-neg", HELD: "bg-warn/20 text-[#8a5a00]",
  REJECTED: "bg-neg/10 text-neg", FAILED: "bg-neg/10 text-neg", INPUT: "bg-sky text-[#2b4a8a]", DECIDED: "bg-surface-2 text-muted",
};
