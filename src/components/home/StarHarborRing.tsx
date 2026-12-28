/**
 * StarHarborRing — the orbital instrument that frames the porthole in the
 * Star Harbor style preset. Purely decorative: the portrait itself remains
 * the interactive element beneath it.
 */

const TICKS = Array.from({ length: 144 }, (_, i) => {
  const major = i % 12 === 0;
  const mid = i % 3 === 0;
  const angle = ((i * 360) / 144 - 90) * (Math.PI / 180);
  const r1 = major ? 218 : mid ? 224 : 228;
  const r2 = major ? 238 : mid ? 234 : 231;
  return {
    key: i,
    x1: (Math.cos(angle) * r1).toFixed(2),
    y1: (Math.sin(angle) * r1).toFixed(2),
    x2: (Math.cos(angle) * r2).toFixed(2),
    y2: (Math.sin(angle) * r2).toFixed(2),
    width: major ? 1.2 : 0.8,
    opacity: major ? 0.62 : mid ? 0.3 : 0.16,
  };
});

const STAR_POINTS = [
  { x: 196, y: -114, r: 2.1, color: 'var(--sh-cyan)', opacity: 0.9 },
  { x: -178, y: 158, r: 1.5, color: 'var(--sh-pink)', opacity: 0.75 },
  { x: 122, y: 226, r: 1.1, color: 'var(--sh-cyan)', opacity: 0.7 },
  { x: -246, y: -28, r: 1.2, color: 'var(--sh-pink)', opacity: 0.6 },
];

function arcPath(r: number, start: number, end: number) {
  const a0 = (start * Math.PI) / 180;
  const a1 = (end * Math.PI) / 180;
  const x0 = Math.cos(a0) * r;
  const y0 = Math.sin(a0) * r;
  const x1 = Math.cos(a1) * r;
  const y1 = Math.sin(a1) * r;
  const large = end - start > 180 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export function StarHarborRing() {
  return (
    <>
      <div className="sh-coord" aria-hidden="true">
        N 31° 14′ / E 121° 28′
      </div>
      <div className="sh-caption" aria-hidden="true">
        FIG. 01 — HOSAKII.WAYN
      </div>
      <svg
        className="sh-ring"
        viewBox="-280 -280 560 560"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="sh-arc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--sh-cyan)" />
            <stop offset="0.55" stopColor="#ffffff" />
            <stop offset="1" stopColor="var(--sh-pink)" />
          </linearGradient>
          <linearGradient id="sh-arc-pink" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sh-pink)" />
            <stop offset="1" stopColor="var(--sh-cyan)" />
          </linearGradient>
        </defs>

        {TICKS.map((tick) => (
          <line
            key={tick.key}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke="var(--sh-cyan)"
            strokeWidth={tick.width}
            strokeLinecap="round"
            opacity={tick.opacity}
          />
        ))}

        <circle r="214" fill="none" stroke="var(--sh-cyan)" strokeWidth="0.9" opacity="0.22" />
        <circle
          r="244"
          fill="none"
          stroke="var(--sh-pink)"
          strokeWidth="0.8"
          strokeDasharray="1 9"
          opacity="0.16"
        />
        <ellipse
          rx="264"
          ry="122"
          transform="rotate(-20.6)"
          fill="none"
          stroke="var(--sh-cyan)"
          strokeWidth="1"
          opacity="0.28"
        />
        <ellipse
          rx="110"
          ry="252"
          transform="rotate(24)"
          fill="none"
          stroke="var(--sh-pink)"
          strokeWidth="0.8"
          strokeDasharray="2 10"
          opacity="0.16"
        />

        <path
          d={arcPath(206, 200, 322)}
          fill="none"
          stroke="url(#sh-arc)"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path
          d={arcPath(252, 20, 95)}
          fill="none"
          stroke="url(#sh-arc-pink)"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          d={arcPath(252, 200, 242)}
          fill="none"
          stroke="url(#sh-arc)"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.4"
        />

        {STAR_POINTS.map((star) => (
          <g key={`${star.x}-${star.y}`} opacity={star.opacity}>
            <path
              d={`M ${star.x} ${star.y - star.r * 4} L ${star.x + star.r * 0.65} ${star.y - star.r * 0.65} L ${star.x + star.r * 4} ${star.y} L ${star.x + star.r * 0.65} ${star.y + star.r * 0.65} L ${star.x} ${star.y + star.r * 4} L ${star.x - star.r * 0.65} ${star.y + star.r * 0.65} L ${star.x - star.r * 4} ${star.y} L ${star.x - star.r * 0.65} ${star.y - star.r * 0.65} Z`}
              fill={star.color}
            />
            <circle cx={star.x} cy={star.y} r={star.r} fill="#ffffff" opacity="0.9" />
          </g>
        ))}
      </svg>
    </>
  );
}
