import type { Ref } from 'react'

import type { BoardSpec } from './course'

export function Board({ course, light, marble, gate, pit }: {
  course: BoardSpec
  light: number
  marble: Ref<HTMLDivElement>
  gate: Ref<SVGGElement>
  pit: Ref<SVGGElement>
}) {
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
        <rect width="320" height="400" fill="#ffe893" opacity={light * .22} />
        {course.slope !== 0 && (
          <g transform={`translate(160 ${course.start.y}) scale(${course.slope} 1)`} fill="none" stroke="#bceaea" strokeWidth="3" strokeLinecap="round">
            <path d="M-26 -8l8 8 -8 8 M-7 -8l8 8 -8 8 M12 -8l8 8 -8 8" />
          </g>
        )}
        {course.pit > 0 && (
          <g ref={pit}>
            <circle cx="160" cy={course.pit} r="19" fill="#091727" stroke="#f59886" strokeWidth="3" strokeDasharray="5 3" />
            <path d={`M150 ${course.pit}h20`} stroke="#ffcabc" strokeWidth="4" />
            <g transform={`translate(160 ${course.pit + 39})`}>
              <rect x="-38" y="-17" width="76" height="34" fill="#542f32" rx="4" />
              {[-30, -18, -6, 6, 18, 30].map(x => <rect key={x} x={x - 5} y="-16" width="10" height="32" rx="2" fill="#da9966" />)}
            </g>
          </g>
        )}
        {course.gate > 0 && (
          <g transform={`translate(160 ${course.gate})`}>
            <g ref={gate} stroke="#fff0bc" strokeWidth="8" strokeLinecap="round">
              <path d="M0 -42V42" />
              <path d="M0 -42V42" stroke="#965c46" strokeDasharray="7 10" />
            </g>
          </g>
        )}
        {course.walls.map(({ left: x, y, right: end }) => (
          <g key={y}>
            <rect x={x - 7} y={y - 2} width={end - x + 14} height="16" rx="8" fill="#051727" opacity=".55" />
            <rect x={x - 7} y={y - 7} width={end - x + 14} height="18" rx="8" fill="#5d3741" />
            <rect x={x - 7} y={y - 7} width={end - x + 14} height="14" rx="7" fill="url(#rail)" />
          </g>
        ))}
        <g transform={`translate(${course.goal.x} ${course.goal.y})`}>
          <circle r="28" fill="#ffe599" opacity=".28" />
          <circle r="21" fill="#483221" stroke="#ffcf42" strokeWidth="5" />
          <circle r="25" stroke="#fff3b8" strokeWidth="1.5" fill="none" />
        </g>
      </svg>
      <div className="ride-pearl" ref={marble} />
    </div>
  )
}
