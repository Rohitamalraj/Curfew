"use client";
import { ComposedChart, Area, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

type P = { t: number; ref: number; pool: number; lo: number | null; hi: number | null; pLo: number | null; pHi: number | null };

export default function PriceChart({ data }: { data: P[] }) {
  if (!data.length) return <div className="h-64 grid place-items-center text-sm text-slate-500">Collecting price history…</div>;
  const rows = data.map((p) => ({
    t: p.t, ref: p.ref, pool: p.pool,
    band: p.lo != null && p.hi != null ? [p.lo, p.hi] : null,
    pband: p.pLo != null && p.pHi != null ? [p.pLo, p.pHi] : null,
  }));
  // Fit prices AND both LP ranges, so the bands show their real edges (that's the story: Curfew widens / pulls).
  const vals = data.flatMap((p) => [p.ref, p.pool, p.lo, p.hi, p.pLo, p.pHi]).filter((v): v is number => v != null && isFinite(v));
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.08, lo * 0.005);
  const domain = [Math.floor(lo - pad), Math.ceil(hi + pad)];
  const time = (t: number) => new Date(t).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "America/New_York" });

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#1e293b" vertical={false} />
          <XAxis dataKey="t" tickFormatter={time} stroke="#64748b" fontSize={11} minTickGap={40} />
          <YAxis domain={domain} allowDataOverflow stroke="#64748b" fontSize={11} width={56} tickFormatter={(v) => `$${Number(v).toFixed(0)}`} />
          <Tooltip
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", fontSize: 12 }}
            labelFormatter={(t) => `${time(Number(t))} ET`}
            formatter={(v: unknown, n: unknown) => [Array.isArray(v) ? `$${Number(v[0]).toFixed(2)} – $${Number(v[1]).toFixed(2)}` : `$${Number(v).toFixed(2)}`, String(n)]}
          />
          <Area dataKey="pband" name="Passive LP range" stroke="none" fill="#64748b" fillOpacity={0.15} isAnimationActive={false} connectNulls={false} />
          <Area dataKey="band" name="Curfew LP range" stroke="#10b981" strokeOpacity={0.5} fill="#10b981" fillOpacity={0.18} isAnimationActive={false} connectNulls={false} />
          <Line dataKey="ref" name="Reference (Hyperliquid 24/7)" stroke="#f59e0b" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line dataKey="pool" name="Uniswap v4 pool" stroke="#38bdf8" dot={false} strokeWidth={2} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
