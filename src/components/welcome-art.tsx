function Coin({ x, y, r, n }: { x: number; y: number; r: number; n: number }) {
  return (
    <g className={`fh-float${n > 1 ? ` fh-fl${n}` : ""}`}>
      <ellipse cx={x} cy={y + r + 6} rx={r * 0.8} ry={4} fill="rgba(12,42,10,0.14)" />
      <circle cx={x} cy={y} r={r} fill="#f4f8d6" />
      <circle cx={x} cy={y} r={r - 4} fill="none" stroke="#8fae00" strokeWidth={2} />
      <text x={x} y={y + r * 0.28} textAnchor="middle" fontSize={r * 0.75} fontWeight={800} fill="#0c2a0a">R$</text>
    </g>
  );
}

export function WelcomeArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 390 270" className={className} aria-hidden="true">
      <g transform="translate(212 168) rotate(-16)">
        <g className="fh-sway">
        <rect x="-92" y="-58" width="184" height="116" rx="16" fill="#3f9fd9" />
        <rect x="-92" y="-30" width="184" height="22" fill="#2f86bd" />
        </g>
      </g>
      <g transform="translate(196 150) rotate(-4)">
        <g className="fh-sway">
        <rect x="-92" y="-58" width="184" height="116" rx="16" fill="#123a0f" />
        <rect x="-92" y="-30" width="184" height="22" fill="#0c2a0a" />
        </g>
      </g>
      <g transform="translate(178 126) rotate(9)">
        <g className="fh-sway">
        <rect x="-92" y="-58" width="184" height="116" rx="16" fill="#86cf5f" />
        <rect x="-70" y="-34" width="30" height="22" rx="5" fill="#e8d27a" />
        <rect x="-70" y="22" width="90" height="6" rx="3" fill="rgba(12,42,10,0.35)" />
        <rect x="-70" y="34" width="50" height="6" rx="3" fill="rgba(12,42,10,0.25)" />
        </g>
      </g>
      <Coin x={70} y={62} r={20} n={1} />
      <Coin x={318} y={84} r={22} n={2} />
      <Coin x={92} y={202} r={14} n={3} />
      <Coin x={300} y={214} r={17} n={4} />
    </svg>
  );
}
