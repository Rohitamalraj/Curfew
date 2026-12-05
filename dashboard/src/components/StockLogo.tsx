// Small inline marks used to label each ticker (nominative use; drawn as simple SVGs, no external assets).
export const STOCK: Record<string, { color: string; name: string }> = {
  TSLA: { color: "#e31937", name: "Tesla" },
  AMD: { color: "#131313", name: "AMD" },
  AMZN: { color: "#ff9900", name: "Amazon" },
  NFLX: { color: "#e50914", name: "Netflix" },
  PLTR: { color: "#131313", name: "Palantir" },
};

export default function StockLogo({ t, size = 20 }: { t: string; size?: number }) {
  const c = STOCK[t]?.color ?? "#131313";
  switch (t) {
    case "TSLA":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Tesla">
          <path d="M12 7.2 9.6 4.4c-2.7.1-5 .7-6.6 1.5l.6 1.4c1.7-.8 3.5-1.1 5.4-1.2L12 21l3-14.9c1.9.1 3.7.4 5.4 1.2l.6-1.4c-1.6-.8-3.9-1.4-6.6-1.5L12 7.2z" fill={c} />
          <path d="M12 3.6c2.6 0 5.3.4 7.8 1.4l.5-1.3C17.8 2.6 14.9 2.1 12 2.1S6.2 2.6 3.7 3.7l.5 1.3C6.7 4 9.4 3.6 12 3.6z" fill={c} />
        </svg>
      );
    case "AMD":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-label="AMD">
          <path d="M3 3h18v18l-5.2-5.2V8.2H8.2L3 3z" fill={c} />
          <path d="M8.2 10.6 3 15.8V21h5.2l5.2-5.2H8.2v-5.2z" fill={c} />
        </svg>
      );
    case "AMZN":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Amazon">
          <path d="M3 14.5c5 3.2 12.3 3.4 17.5.3" stroke={c} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M17.6 13.2l3 1.4-1.2 3" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="12" y="11" textAnchor="middle" fontSize="9" fontWeight="800" fill="#131313" fontFamily="Arial">a</text>
        </svg>
      );
    case "NFLX":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Netflix">
          <path d="M6 2h4l4 11V2h4v20c-1.3-.2-2.6-.3-4-.3L10 11v10.6c-1.4.1-2.7.2-4 .4V2z" fill={c} />
        </svg>
      );
    case "PLTR":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Palantir">
          <circle cx="12" cy="9.5" r="5.5" stroke={c} strokeWidth="2.4" fill="none" />
          <path d="M5 17.5l7 3.5 7-3.5" stroke={c} strokeWidth="2.4" fill="none" strokeLinejoin="round" />
        </svg>
      );
    default:
      return <span className="font-mono text-[10px] font-bold">{t[0]}</span>;
  }
}
