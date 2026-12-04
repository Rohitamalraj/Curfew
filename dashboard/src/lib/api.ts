export const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8787").replace(/\/$/, "");

export async function getState() {
  const r = await fetch(`${API}/api/state`, { cache: "no-store" });
  if (!r.ok) throw new Error(`api ${r.status}`);
  return r.json();
}
export async function getHistory(ticker: string) {
  const r = await fetch(`${API}/api/history?ticker=${ticker}`, { cache: "no-store" });
  return r.ok ? r.json() : [];
}
export async function judge(action: string, body: Record<string, unknown>) {
  const token = typeof window !== "undefined" ? localStorage.getItem("judgeToken") ?? "" : "";
  const r = await fetch(`${API}/api/judge/${action}`, {
    method: "POST", headers: { "content-type": "application/json", ...(token ? { "x-judge-token": token } : {}) }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
  return j;
}
