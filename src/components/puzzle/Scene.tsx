import { goal } from './board'

import { scenes } from './board'

export function Scene({ scene, count }: { scene: number; count: number }) {
  const sky = .14 + .86 * Math.min(1, count / 12)
  const middle = .14 + .86 * Math.max(0, Math.min(1, (count - 12) / 12))
  const ink = count === goal ? '' : 'pz-ink'
  return (
    <svg preserveAspectRatio="xMidYMin slice" viewBox="0 0 360 122" role="img" aria-label={`${scenes[scene].name}, ${Math.floor(count / (goal / 3))} of 3 parts coloured`} className="pz-scene">
      {scene === 1 ? <>
        <rect width="360" height="122" fill="#fde1b3"/>
        <g opacity={sky}>
          <path fill="#875990" d="M0 0h360v56L0 35Z"/>
          <path fill="#d67872" d="M0 23q66 9 127 5t233 7v51H0Z"/>
          <path fill="#ffab66" d="M0 38q198 10 360 2v43H0Z"/>
          <circle cx="238" cy="54" r="28" fill="#ffe6a0"/>
          <path fill="#ffd5a1" d="M105 21q21-8 74 0l-47 2Zm175 8 80-6v6Z"/>
        </g>
        <g opacity={middle}>
          <path fill="#834257" d="M0 60l55-20 35 11 40-17 28 6 23 14 23 5 25 9 47-4 50-17 34 13v62H0Z"/>
          <path fill="#b64532" d="M0 78l62-15 18-10 30 1 24-16 24 7 7 12 40 15 69-5 86 12v43H0Z"/>
          <path fill="#ed7b41" d="M95 66l42-26-15 20 34-14-16 17 53 6-68 4ZM0 82l140-5 104 5 116-11v51H0Z"/>
          <path fill="#ffc072" d="M139 122q-9-20 80-30t-6-11q112 3 20 15t-44 26Z"/>
        </g>
        <g className={ink} stroke="#513444" fill="#442c3d" strokeLinejoin="round" strokeWidth="1.4">
          <path d="M44 112Q55 84 50 63L30 43l22 13 8-32-3 44 26-24-23 34-5 34ZM307 116l9-53-19-17 21 11 4-20 1 27 21-13-22 20-6 45Z"/>
          <path d="M2 50Q-5 28 21 25q6-20 27-10 35-9 36 15 30 5 22 30l-8-11-4 13-7-14-8 11-6-18-13-3-11 8-18-9-18 16-3-12Z"/>
          <path d="M276 57q4-22 24-20 12-19 31-8 20-5 29 12v20l-16-12-12 7-13-16-17 10-14-3Z"/>
          <path fill="#62303a" d="M0 84l88 16 55 22H0Zm203 38 91-26 66-4v30Z"/>
          <path fill="#efa64d" d="M75 114 61 87l19 18-1-22 9 21 9-14-5 24Zm197-1-15-20 17 12 6-22 2 22 13-12-9 20Z"/>
        </g>
      </> : scene === 2 ? <>
        <rect width="360" height="122" fill="#d8f1df"/>
        <g opacity={sky}>
          <rect width="360" height="122" fill="#118797"/>
          <path fill="#36c2be" d="M0 0h360v17q-181 14-360 6Z"/>
          <path fill="#90e8ce" d="M0 0h360v7Q271 4 213 13T0 10Z"/>
          <path fill="#d2fbdc" opacity=".27" d="M88 8h23L49 109H0Zm44 0h9L95 110H75Zm127 0h39l-91 114h-27Z"/>
          <path fill="#105471" d="M24 45q15-14 33 0l9-8v16l-9-7q-18 13-33-1m26 20q11-9 20 0l7-6v13l-7-6q-11 9-20-1"/>
        </g>
        <g opacity={middle}>
          <path fill="#17465a" d="M0 67q45 4 84 36t201-19q56-23 75-45v83H0Z"/>
          <path fill="none" stroke="#ff9674" strokeWidth="8" strokeLinecap="round" d="M54 121 38 72m9 25L24 86l-3-19m24 25 10-23m252 52 12-62m-9 43 34-25V58m-28 24-18-10-5-17"/>
          <path fill="#fcb344" d="M75 122q-18-11-12-22 5-6 14 0-2-15 11-17 9 0 11 17 20-14 21 7l-5 15Zm170 0q-14-23 9-20-1-16 15-15 9 1 8 16 24-7 15 19Z"/>
        </g>
        <g className={ink} stroke="#134558" strokeWidth="2" strokeLinejoin="round">
          <path fill="#71b896" d="M139 59q-45-24-36-7l21 18-16 14q1 12 36-3l48-13Q248 0 245 36l-19 33q40 2 33-16-11-14-35 3Z"/>
          <path fill="#17465a" d="M243 52h2v2h-2Z"/>
          <path fill="#658859" d="M125 68q24-53 86-26l22 24q-45 23-108 2Z"/>
          <path fill="#c3d080" d="M125 68l32-13 15-20 15 18 34-1-18 22-22-9-21 10-3-20 30-2-6 12Z"/>
          <path fill="#76c7a2" d="M198 72q34 36-17 35 20-10-6-29Z"/>
          <path fill="#daf2df" d="M268 37a5 5 0 1 0 .1 0m11-17a3 3 0 1 0 .1 0"/>
        </g>
      </> : <>
      <defs>
        <linearGradient id="pz-sky" x2="0" y2="1">
          <stop stopColor="#759bba"/><stop offset=".59" stopColor="#f5b196"/><stop offset="1" stopColor="#ffe8af"/>
        </linearGradient>
      </defs>
      <rect width="360" height="122" fill="#ffe6c4"/>
      <g opacity={sky}>
        <rect width="360" height="82" fill="url(#pz-sky)"/>
        <circle cx="98" cy="60" r="31" fill="#fff6c9" stroke="#c77852"/>
        <path d="M0 28Q32 15 47 26Q60 22 74 30L0 34M128 47Q145 40 157 43Q185 30 201 42L224 45Z" fill="#fff1d6"/>
        <path d="M162 21q7 0 10 5q3-6 12-7m-36 10q5 0 7 3q3-5 8-5" stroke="#233e4e" strokeWidth="2" fill="none"/>
      </g>
      <g opacity={middle}>
        <path fill="#677e88" d="M0 45l23 4 13 12 24 4 11 10h106l26-9 32 1 60-16v40H0Z"/>
        <path d="M0 76H360V122H0Z" fill="#146886"/>
        <path d="M0 92l136-6-24 5 105-2-128 15 25 2-114 8Z" fill="#4bb5b6"/>
        <path d="M77 79h39m-29 5h19m-34 5h34m-22 7h28m-48 8h34" stroke="#ffe7a5" strokeWidth="3" strokeLinecap="round"/>
        <path d="M0 87q20 4 43 0M0 102l39-4m79 14 58-5m-33-12 43-3" stroke="#e0fbef" strokeWidth="2" fill="none"/>
      </g>
      <g stroke="#304b52" strokeLinejoin="round" strokeWidth="1.4" className={ink}>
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
      </>}
    </svg>
  )
}
