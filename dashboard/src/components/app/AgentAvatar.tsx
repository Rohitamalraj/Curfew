"use client";
import { Waves, MoveHorizontal, Vault, ShieldOff } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import { modeOf, type Mode, type Fleet } from "@/lib/fleet";

const RING: Record<Mode, string> = { providing: "#21a35a", shielded: "#ffbf3c", pulled: "#ff37c7", revoked: "#e5484d" };
const BADGE: Record<Mode, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  providing: Waves, shielded: MoveHorizontal, pulled: Vault, revoked: ShieldOff,
};

/** Professional agent mark: the stock's logo inside a status ring, with a small badge for what it is doing. */
export default function AgentAvatar({ f, size = 64 }: { f: Fleet; size?: number }) {
  const m = modeOf(f), c = RING[m], Icon = BADGE[m];
  const live = m === "providing" || m === "shielded";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className={`absolute inset-0 rounded-full ${live ? "animate-[spin_6s_linear_infinite]" : ""}`}
        style={{ background: `conic-gradient(${c}, ${c}33 70%, ${c})` }} />
      <div className="absolute rounded-full bg-white grid place-items-center" style={{ inset: Math.max(3, size * 0.06) }}>
        <StockLogo t={f.ticker} size={size * 0.42} />
      </div>
      <span className="absolute -right-0.5 -bottom-0.5 rounded-full grid place-items-center text-white border-2 border-white"
        style={{ width: size * 0.38, height: size * 0.38, background: c }}>
        <Icon size={size * 0.2} strokeWidth={2.5} />
      </span>
    </div>
  );
}
