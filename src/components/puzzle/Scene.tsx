import { goal } from './board'

export function Scene({ count }: { count: number }) {
  return (
    <svg preserveAspectRatio="xMidYMid slice" viewBox="0 0 360 122" role="img" aria-label={`Cape Otway, ${Math.floor(count / (goal / 3))} of 3 parts coloured`} className="pz-scene">
      <defs>
        <linearGradient id="pz-sky" x2="0" y2="1">
          <stop stopColor="#759bba"/><stop offset=".59" stopColor="#f5b196"/><stop offset="1" stopColor="#ffe8af"/>
        </linearGradient>
      </defs>
      <rect width="360" height="122" fill="#ffe6c4"/>
      <g opacity={.3 + .7 * Math.min(1, count / 12)}>
        <rect width="360" height="82" fill="url(#pz-sky)"/>
        <circle cx="98" cy="60" r="31" fill="#fff6c9" stroke="#c77852"/>
        <path d="M0 28Q32 15 47 26Q60 22 74 30L0 34M128 47Q145 40 157 43Q185 30 201 42L224 45Z" fill="#fff1d6"/>
        <path d="M162 21q7 0 10 5q3-6 12-7m-36 10q5 0 7 3q3-5 8-5" stroke="#233e4e" strokeWidth="2" fill="none"/>
      </g>
      <g opacity={.28 + .72 * Math.max(0, Math.min(1, (count - 12) / 12))}>
        <path fill="#677e88" d="M0 45l23 4 13 12 24 4 11 10h106l26-9 32 1 60-16v40H0Z"/>
        <path d="M0 76H360V122H0Z" fill="#146886"/>
        <path d="M0 92l136-6-24 5 105-2-128 15 25 2-114 8Z" fill="#4bb5b6"/>
        <path d="M77 79h39m-29 5h19m-34 5h34m-22 7h28m-48 8h34" stroke="#ffe7a5" strokeWidth="3" strokeLinecap="round"/>
        <path d="M0 87q20 4 43 0M0 102l39-4m79 14 58-5m-33-12 43-3" stroke="#e0fbef" strokeWidth="2" fill="none"/>
      </g>
      <g stroke="#304b52" strokeLinejoin="round" strokeWidth="1.4" className={count === goal ? '' : 'pz-ink'}>
        <path fill="#fbf5db" d="M243 67l6-43h13l6 43Z"/>
        <path fill="#bed1c8" d="M258 25h4l6 42h-8Z" stroke="none"/>
        <path d="M245 23h21v4h-21zM249 13h13v10h-13z" fill="#f5c46a"/>
        <path fill="#be5035" d="M245 13l10-8 11 8Z"/>
        <path d="M255 13v10m0 9v5m-1 8v6" strokeWidth="3"/>
        <path fill="#fff3dc" d="M274 52h36v14h-36Z"/><path fill="#c45632" d="M269 52l10-10h28l8 10Z"/>
        <path fill="#96503e" d="M119 122l34-16 11-16 31-9 4-12 39-8 96 1 26 60Z"/>
        <path fill="#d78c5d" d="M154 106l26-15 28-4-22 12-9 16 5-17Zm45-36 42-6-20 12-22 6Z"/>
        <path fill="#698758" d="M166 90q8-10 26-11 4-16 30-16 5-6 21-5l35 6 82-22v80h-97l-46-28 18-13Z"/>
        <path fill="#174b43" d="M180 122q4-15 25-14 5-17 29-10 12-20 41-16 5-14 35-12 5-24 50-28v80Z"/>
        <path d="M280 122q-2-19 23-31-3 16-23 31m16 0q7-17 28-19-7 16-28 19" fill="#8dab66" stroke="none"/>
        <path d="M0 88l35 5 12 14 34 15H0Z" fill="#254d50"/>
      </g>
    </svg>
  )
}
