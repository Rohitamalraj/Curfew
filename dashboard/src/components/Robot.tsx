import StockLogo from "./StockLogo";

/** A small AI-agent robot with the stock's mark on its chest. Pure SVG + CSS animation. */
export default function Robot({ t, size = 96, walking = false, shield = false, delay = 0 }: {
  t: string; size?: number; walking?: boolean; shield?: boolean; delay?: number;
}) {
  const d = { animationDelay: `${delay}s` };
  return (
    <div className={`robot ${walking ? "walking" : ""}`} style={{ width: size, height: size * 1.25 }}>
      {shield && <div className="robot-shield" />}
      <svg viewBox="0 0 100 125" width="100%" height="100%" className="robot-body" style={d}>
        <defs>
          <linearGradient id={`b-${t}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#ffe3f5" /></linearGradient>
          <linearGradient id={`p-${t}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff6fd6" /><stop offset="1" stopColor="#e8189f" /></linearGradient>
        </defs>
        {/* antenna */}
        <line x1="50" y1="6" x2="50" y2="18" stroke="#131313" strokeWidth="2.5" />
        <circle cx="50" cy="6" r="4.5" fill="#ff37c7" className="robot-antenna" style={d} />
        {/* head */}
        <rect x="24" y="16" width="52" height="38" rx="14" fill={`url(#b-${t})`} stroke="#131313" strokeWidth="2.5" />
        <rect x="31" y="25" width="38" height="18" rx="9" fill="#131313" />
        <g className="robot-eyes" style={d}>
          <circle cx="42" cy="34" r="3.6" fill="#ff8ad9" />
          <circle cx="58" cy="34" r="3.6" fill="#ff8ad9" />
        </g>
        {/* arms */}
        <g className="robot-arm-l" style={d}><rect x="12" y="62" width="10" height="28" rx="5" fill={`url(#p-${t})`} stroke="#131313" strokeWidth="2.2" /></g>
        <g className="robot-arm-r" style={d}><rect x="78" y="62" width="10" height="28" rx="5" fill={`url(#p-${t})`} stroke="#131313" strokeWidth="2.2" /></g>
        {/* legs */}
        <g className="robot-leg-l" style={d}><rect x="34" y="96" width="11" height="22" rx="5" fill="#131313" /></g>
        <g className="robot-leg-r" style={d}><rect x="55" y="96" width="11" height="22" rx="5" fill="#131313" /></g>
        {/* torso */}
        <rect x="22" y="58" width="56" height="44" rx="14" fill={`url(#b-${t})`} stroke="#131313" strokeWidth="2.5" />
        <circle cx="50" cy="80" r="14" fill="#fff" stroke="#ffc6ec" strokeWidth="2" />
      </svg>
      <div className="robot-logo">
        <StockLogo t={t} size={size * 0.2} />
      </div>
    </div>
  );
}
