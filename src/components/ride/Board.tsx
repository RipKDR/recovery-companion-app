import type { Ref } from 'react'

export const first = {
  walls: [[0, 298, 216], [99, 196, 320], [0, 98, 215]],
  start: [52, 350],
  goal: [55, 49],
}

export function Board({ marble }: { marble: Ref<HTMLDivElement> }) {
  return (
    <div className="ride-board">
      <svg viewBox="0 0 320 400" aria-hidden="true">
        <defs>
          <linearGradient id="bay" x2="0" y2="1">
            <stop stopColor="#484e73" />
            <stop offset=".24" stopColor="#ec8b79" />
            <stop offset=".37" stopColor="#ffce89" />
            <stop offset=".38" stopColor="#81b8b6" />
            <stop offset=".7" stopColor="#216075" />
            <stop offset="1" stopColor="#0b2539" />
          </linearGradient>
          <linearGradient id="rail" x2="0" y2="1">
            <stop stopColor="#fff3c5" />
            <stop offset=".32" stopColor="#ecb888" />
            <stop offset="1" stopColor="#b7694c" />
          </linearGradient>
        </defs>
        <rect width="320" height="400" fill="url(#bay)" />
        <circle cx="182" cy="132" r="28" fill="#ffedac" opacity=".27" />
        <circle cx="182" cy="132" r="15" fill="#ffdb9e" />
        <path d="M0 110 Q36 100 94 136 T194 152 H0 M320 96 Q295 114 266 113 T201 152 H320" fill="#995c67" opacity=".7" />
        <path d="M0 118 Q70 126 84 146 L136 154 L0 161 M320 122 L280 132 L260 148 L225 155 L320 160" fill="#444d62" />
        <path d="M0 139 L56 166 L31 175 L83 199 L0 216 M320 147 L288 170 L318 188 L265 234 L320 241" fill="#193e51" />
        <path d="M168 154h30m-22 3h15m-31 4h29m-14 4h28m-38 6h25m-34 10h38m-7 4h10" stroke="#fff3bc" strokeWidth="2" strokeLinecap="round" />
        <path d="M128 61q6 -2 11 3q2 -6 9 -7 M153 42q5 0 7 4q5 -5 11 -4" stroke="#423753" strokeWidth="2" fill="none" />
        {Array.from({ length: 56 }, (_, i) => (
          <path key={i} d={`M${i * 71 % 320} ${158 + (i * 53 % 234)}h${6 + i % 23}`} stroke="#f6f6cd" opacity=".21" strokeLinecap="round" />
        ))}
        <path d="M0 241Q23 269 69 282L38 295L96 326L0 318 M320 254L252 278L291 294L221 326L139 346L218 353L118 405H320" fill="#123249" />
        <path d="M320 302Q302 347 225 360L239 368L151 400H320 M0 366L38 383L87 400H0" fill="#091c2c" />
        {first.walls.map(([x, y, end]) => (
          <g key={y}>
            <rect x={x - 7} y={y - 2} width={end - x + 14} height="16" rx="8" fill="#051727" opacity=".55" />
            <rect x={x - 7} y={y - 7} width={end - x + 14} height="18" rx="8" fill="#5d3741" />
            <rect x={x - 7} y={y - 7} width={end - x + 14} height="14" rx="7" fill="url(#rail)" />
          </g>
        ))}
        <g transform={`translate(${first.goal.join(' ')})`}>
          <circle r="28" fill="#ffe599" opacity=".28" />
          <circle r="21" fill="#483221" stroke="#ffcf42" strokeWidth="5" />
          <circle r="25" stroke="#fff3b8" strokeWidth="1.5" fill="none" />
        </g>
      </svg>
      <div className="ride-pearl" ref={marble} />
    </div>
  )
}
