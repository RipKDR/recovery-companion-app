import { memo, type ReactNode } from 'react'

/** A plant for each keytag, in the tag's own colour, each with its own outline. */
const PLANT_NAMES: Record<string, string> = {
  welcome: 'Paper daisy', '30d': 'Grevillea', '60d': 'Tree fern', '90d': 'Waratah', '6m': 'Bluebells',
  '9m': 'Wattle', '1y': 'Glow mushrooms', '18m': 'Silver gum', years: 'Kangaroo paw',
}
const kind = (seed: string) => (Object.hasOwn(PLANT_NAMES, seed) ? seed : 'years')
export const plantName = (seed: string) => PLANT_NAMES[kind(seed)]

const round = (n: number) => Math.round(n * 10) / 10
/** Spokes around a point, as one path. */
const rays = (count: number, make: (turn: number, index: number) => ReactNode) => Array.from({ length: count }, (_, index) => make((index / count) * Math.PI * 2, index))
const at = (x: number, y: number, turn: number, far: number) => `${round(x + Math.cos(turn) * far)} ${round(y + Math.sin(turn) * far)}`

const stem = (d: string, width = 2.6, colour = '#3d7a45') => <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" />
const blade = (d: string, fill = '#4f9a52') => <path d={d} fill={fill} />

const daisy = (x: number, y: number, r: number) => (
  <g>
    {rays(14, (turn, index) => <path key={index} d={`M${x} ${y}Q${at(x, y, turn - 0.28, r * 0.75)} ${at(x, y, turn, r)}Q${at(x, y, turn + 0.28, r * 0.75)} ${x} ${y}Z`} fill={index % 2 ? '#fffaf0' : '#f1e9d8'} />)}
    <circle cx={x} cy={y} r={r * 0.34} fill="#f2b32c" />
    <circle cx={x - r * 0.08} cy={y - r * 0.1} r={r * 0.17} fill="#ffd566" />
  </g>
)

/** Grevillea: a spider of curled styles, each ending in a bead. */
const spider = (x: number, y: number, r: number, flip = 1) => (
  <g>
    {rays(9, (turn, index) => {
      const end = at(x, y, turn * 0.62 - 2.6, r)
      return <g key={index}>{stem(`M${x} ${y}Q${at(x, y, turn * 0.62 - 2.6 - 0.7 * flip, r * 0.9)} ${end}`, 1.7, '#e5572b')}<circle cx={end.split(' ')[0]} cy={end.split(' ')[1]} r="1.9" fill="#ffb24d" /></g>
    })}
    <circle cx={x} cy={y} r="3" fill="#b93a18" />
  </g>
)

/** Wattle: fluffy pom-poms along a spray. */
const pom = (x: number, y: number, r: number) => (
  <g key={`${x}-${y}`}>
    <circle cx={x} cy={y} r={r} fill="#f4bf1f" />
    {rays(8, (turn, index) => <circle key={index} cx={round(x + Math.cos(turn) * r * 0.85)} cy={round(y + Math.sin(turn) * r * 0.85)} r={r * 0.34} fill="#f9d347" />)}
    <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.42} fill="#ffe98a" />
  </g>
)

const bell = (x: number, y: number) => (
  <g key={`${x}-${y}`}>
    <path d={`M${x} ${y}c-6 1-6 7-7 11q3.5-3 3.5 0q3.5-3.5 3.5 0q3.5-3.5 3.5 0q0-3 3.5 0c-1-4-1-10-7-11Z`} fill="#3f7fe8" />
    <path d={`M${x - 1} ${y + 2}c-3 1-3 4-3.6 7`} fill="none" stroke="#a9c8ff" strokeWidth="1.6" strokeLinecap="round" />
  </g>
)

const frond = (x: number, y: number, dx: number, dy: number) => {
  const tip = { x: x + dx, y: y + dy }
  const mid = { x: x + dx * 0.45, y: y + dy - 17 }
  return (
    <g key={`${dx}-${dy}`}>
      {stem(`M${x} ${y}Q${mid.x} ${mid.y} ${tip.x} ${tip.y}`, 1.8, '#2f7a48')}
      {[0.2, 0.34, 0.48, 0.62, 0.76, 0.9].map((t) => {
        const px = (1 - t) ** 2 * x + 2 * (1 - t) * t * mid.x + t * t * tip.x
        const py = (1 - t) ** 2 * y + 2 * (1 - t) * t * mid.y + t * t * tip.y
        const long = 9 * (1 - t * 0.6)
        return <path key={t} d={`M${round(px)} ${round(py)}q${dx < 0 ? -2 : 2} ${long * 0.7} ${dx < 0 ? -long * 0.5 : long * 0.5} ${long}M${round(px)} ${round(py)}q${dx < 0 ? -long * 0.6 : long * 0.6} ${-long * 0.3} ${dx < 0 ? -long : long} ${-long * 0.2}`} fill="none" stroke={t < 0.5 ? '#3fae67' : '#63c57a'} strokeWidth="3" strokeLinecap="round" />
      })}
    </g>
  )
}

const mushroom = (x: number, y: number, r: number) => (
  <g key={x}>
    <path d={`M${x - r * 0.22} ${y}q${r * 0.1} ${-r} ${r * 0.05} ${-r * 1.4}h${r * 0.34}q0 ${r * 0.6} ${r * 0.12} ${r * 1.4}Z`} fill="#e9f5df" />
    <path d={`M${x - r} ${y - r * 1.25}C${x - r * 0.9} ${y - r * 2.4} ${x + r * 0.9} ${y - r * 2.4} ${x + r} ${y - r * 1.25}Q${x} ${y - r * 0.9} ${x - r} ${y - r * 1.25}Z`} fill="#b9ee7a" />
    <path d={`M${x - r * 0.6} ${y - r * 1.75}q${r * 0.5} ${-r * 0.45} ${r} ${-r * 0.2}`} fill="none" stroke="#efffd2" strokeWidth="2" strokeLinecap="round" />
  </g>
)

const paw = (x: number, y: number, lean: number) => (
  <g key={x}>
    {stem(`M0 0Q${x * 0.3} ${y * 0.6} ${x} ${y}`, 2, '#7a3b35')}
    {[-13, -5, 3, 11].map((spread, index) => (
      <path key={spread} d={`M${x} ${y}q${spread * 0.3 + lean} -10 ${spread + lean} -13q4 1 3 5`} fill="none" stroke={index % 2 ? '#c2453a' : '#2c2830'} strokeWidth="3.6" strokeLinecap="round" />
    ))}
  </g>
)

/** Drawn standing on (0, 0), up to 74 tall and 60 wide. */
const PLANTS: Record<string, ReactNode> = {
  welcome: (
    <g>
      {stem('M0 0Q-2-22 0-42M0-10Q10-18 13-31M0-6Q-11-14-13-24')}
      {blade('M0-4C-14-4-20-12-24-18C-12-18-4-12 0-4ZM0-8C12-8 18-13 23-19C11-20 3-16 0-8Z')}
      {daisy(0, -46, 15)}{daisy(14, -33, 10)}{daisy(-14, -27, 9)}
    </g>
  ),
  '30d': (
    <g>
      {stem('M0 0Q2-20-2-38M0-12Q10-20 14-30M0-8Q-10-16-15-27', 2.6, '#6d5a3a')}
      {rays(10, (_, index) => <path key={index} d={`M${(index % 2 ? 1 : -1) * 2} ${-6 - index * 3}q${index % 2 ? 9 : -9} -2 ${index % 2 ? 15 : -15} -9`} fill="none" stroke={index % 3 ? '#4b8d55' : '#66a866'} strokeWidth="2.4" strokeLinecap="round" />)}
      {spider(-2, -40, 17)}{spider(15, -31, 12, -1)}{spider(-16, -28, 11)}
    </g>
  ),
  '60d': (
    <g>
      <path d="M-5 0Q-3-20-4-38h8Q3-20 5 0Z" fill="#7a5638" />
      <path d="M-4-8l8 3M-4-18l8 3M-4-28l8 3" stroke="#553a26" strokeWidth="2" />
      {frond(0, -40, -28, 8)}{frond(0, -40, 28, 6)}{frond(0, -40, -20, -16)}{frond(0, -40, 21, -18)}{frond(0, -40, 2, -26)}
    </g>
  ),
  '90d': (
    <g>
      {stem('M0 0V-40', 3.4)}
      {blade('M0-10C-10-10-20-16-24-28C-10-26-2-20 0-10ZM0-18C10-18 20-24 23-36C10-34 2-28 0-18Z', '#3f7f48')}
      {rays(9, (_, index) => <path key={index} d={`M0-38Q${-22 + index * 5.5}-36 ${-24 + index * 6}-46Q${-12 + index * 3}-42 0-38`} fill={index % 2 ? '#a81f17' : '#8c1a14'} />)}
      <path d="M-15-45C-14-60-7-68 0-72C7-68 14-60 15-45C8-38-8-38-15-45Z" fill="#d6372a" />
      {[[-8, -48], [0, -46], [8, -48], [-10, -55], [-3, -54], [4, -55], [10, -53], [-5, -62], [2, -63], [-1, -68], [7, -60]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y}q-1-5 2-7q2 3 0 7Z`} fill="#f4705a" />)}
    </g>
  ),
  '6m': (
    <g>
      {blade('M-2 0C-10-14-18-20-24-22C-18-8-10-2-2 0ZM2 0C10-12 17-18 23-19C18-7 10-2 2 0Z')}
      {stem('M0 0Q-4-34-12-52Q-16-58-20-52M0 0Q2-40 6-60Q9-68 15-62M0 0Q8-24 16-34Q22-38 23-31', 2)}
      {bell(-19, -52)}{bell(14, -62)}{bell(22, -32)}{bell(-6, -38)}{bell(5, -46)}
    </g>
  ),
  '9m': (
    <g>
      {stem('M0 0Q1-22-2-40M-1-20Q-12-30-19-44M-1-28Q10-36 17-52M-2-40Q-3-52 0-62', 2.4, '#6d5a3a')}
      {rays(8, (_, index) => <path key={index} d={`M${index % 2 ? 2 : -2} ${-10 - index * 5}q${index % 2 ? 12 : -12} 0 ${index % 2 ? 22 : -22} 8q${index % 2 ? -12 : 12} 2 ${index % 2 ? -22 : 22} -8`} fill={index % 3 ? '#6f9b62' : '#88ad6c'} />)}
      {[[-19, -45, 6.5], [-12, -35, 5], [18, -53, 6.5], [10, -42, 5.5], [0, -63, 7], [-7, -53, 5.5], [8, -62, 5], [-2, -43, 4.5], [20, -41, 4.5]].map(([x, y, r]) => pom(x, y, r))}
    </g>
  ),
  '1y': (
    <g>
      <ellipse cx="0" cy="-20" rx="29" ry="26" fill="#d6ff9a" opacity="0.18" />
      {mushroom(-3, 0, 18)}{mushroom(17, 0, 11)}{mushroom(-21, 0, 9)}{mushroom(8, 0, 6)}
    </g>
  ),
  '18m': (
    <g>
      <path d="M-4 0Q0-24-3-42Q-4-52-12-58L-10-60Q-2-54 0-46Q2-58 10-64L12-62Q5-54 3-42Q1-22 4 0Z" fill="#e4ddd0" />
      {[[-13, -60, 12], [11, -63, 13], [-2, -68, 11], [-19, -48, 8], [18, -50, 9]].map(([x, y, r]) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.72} fill="#8ea6a2" />
          {rays(6, (turn, index) => <ellipse key={index} cx={round(x + Math.cos(turn) * r * 0.62)} cy={round(y + Math.sin(turn) * r * 0.4)} rx={r * 0.42} ry={r * 0.24} fill={turn > Math.PI ? '#c7d8d3' : '#a9bfba'} transform={`rotate(${index * 37} ${round(x + Math.cos(turn) * r * 0.62)} ${round(y + Math.sin(turn) * r * 0.4)})`} />)}
        </g>
      ))}
    </g>
  ),
  years: (
    <g>
      {blade('M-2 0C-8-18-14-28-22-34C-18-16-12-5-2 0ZM2 0C7-20 12-30 20-36C17-18 11-6 2 0Z', '#4f8a55')}
      {paw(-13, -46, -3)}{paw(2, -58, 0)}{paw(15, -40, 4)}
    </g>
  ),
}

export const PlantShape = memo(function PlantShape({ seed }: { seed: string }) {
  return <>{PLANTS[kind(seed)]}</>
})

/** A plant on its own, sized by its box. */
export function PlantIcon({ seed, className }: { seed: string; className?: string }) {
  return <svg viewBox="-32 -76 64 78" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden="true"><PlantShape seed={seed} /></svg>
}

/** A seed still to come. */
export function SeedIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 3C17 7 19 12 17 16.5C15 21 9 21 7 16.5C5 12 7 7 12 3Z" fill="#a9855c" />
      <path d="M12 6C10 9 9 12 10 16" fill="none" stroke="#d8bb8f" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

const eye = (x: number, y: number, r = 2) => <><circle cx={x} cy={y} r={r} fill="#17151a" /><circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.38} fill="#fff" /></>
const legs = (d: string, colour = '#4a3c36', width = 2.4) => <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />

/** Each drawn standing on (0, 0), facing into the garden. The box is what it fills, as width and height. */
export const CREATURES: Record<string, { box: readonly [number, number]; art: ReactNode }> = {
  magpie: { box: [58, 44], art: (
    <g>
      {legs('M-4-10l-3 10h-4M6-10l2 10h-4')}
      <path d="M6-22L28-12L22-8L2-14Z" fill="#17151a" />
      <ellipse cx="0" cy="-19" rx="16" ry="11" fill="#1d1b22" />
      <path d="M-4-22C4-26 14-22 20-14C10-12 0-14-4-22Z" fill="#f4f2ec" />
      <circle cx="-13" cy="-31" r="9" fill="#1d1b22" />
      <path d="M-9-38C-3-36-2-30-5-26C-7-32-10-36-9-38Z" fill="#f4f2ec" />
      <path d="M-20-33L-30-27L-19-27Z" fill="#cfd6da" />
      {eye(-16, -32)}<circle cx="-16" cy="-32" r="2.6" fill="none" stroke="#c2502d" strokeWidth="1" />
    </g>
  ) },
  lorikeet: { box: [38, 46], art: (
    <g>
      {legs('M-3-8v8M5-8v8', '#8a7f78', 2)}
      <path d="M6-16L18 6L10 4L0-10Z" fill="#2f9a46" />
      <ellipse cx="0" cy="-19" rx="11" ry="14" fill="#35a352" />
      <path d="M-10-24C-12-14-8-9-1-7C-3-14-2-22-10-24Z" fill="#f0812e" />
      <path d="M1-28C11-24 12-14 8-8C6-16 2-22 1-28Z" fill="#267f3c" />
      <circle cx="-3" cy="-34" r="9" fill="#3a5fd0" />
      <path d="M2-41C8-37 7-29 3-27C5-32 4-37 2-41Z" fill="#c8e05a" />
      <path d="M-11-35C-18-35-17-28-12-27C-13-30-11-31-9-32Z" fill="#e0432e" />
      {eye(-5, -36)}
    </g>
  ) },
  bee: { box: [34, 28], art: (
    <g>
      <ellipse cx="2" cy="-22" rx="7" ry="9" fill="#eaf6ff" opacity="0.85" transform="rotate(22 2 -22)" />
      <ellipse cx="-7" cy="-21" rx="5" ry="8" fill="#eaf6ff" opacity="0.65" transform="rotate(-18 -7 -21)" />
      <ellipse cx="2" cy="-10" rx="13" ry="9" fill="#f7c12c" />
      <path d="M-1-18.5Q-5-10-1-1.5M7-18Q4-10 7-2" fill="none" stroke="#2a2227" strokeWidth="4" />
      <circle cx="-11" cy="-11" r="7" fill="#2a2227" />
      {legs('M-14-17q-3-5-6-4M-10-18q0-5-3-7', '#2a2227', 1.4)}
      <path d="M14-10l6 1l-6 3Z" fill="#2a2227" />
      {eye(-13, -12, 2.2)}
    </g>
  ) },
  bluetongue: { box: [92, 30], art: (
    <g>
      {legs('M-16-9l-5 7M-4-8l-2 8M16-8l4 8M24-10l8 6', '#8a6a45', 3.6)}
      <path d="M-22-18C-6-24 20-22 30-14C36-9 42-8 46-6C36-2 26-4 20-6C4-4-14-5-22-9Z" fill="#c69a5d" />
      <path d="M-12-20q3 7 0 14M0-21q3 8 0 16M12-20q4 7 1 14M24-17q3 4 1 10" fill="none" stroke="#75502f" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M-20-19C-30-23-42-18-44-12C-42-7-30-6-20-9Z" fill="#b98d52" />
      <path d="M-43-11q-6 1-9 5q6 2 10-2Z" fill="#3d62e0" />
      {eye(-34, -15, 2.2)}
    </g>
  ) },
  frog: { box: [42, 32], art: (
    <g>
      <path d="M-13-10C-24-10-22 0-8-1M13-10C24-10 22 0 8-1" fill="none" stroke="#4c9a38" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="0" cy="-12" rx="15" ry="12" fill="#74c44c" />
      <ellipse cx="0" cy="-7" rx="10" ry="6" fill="#d9efb0" />
      <circle cx="-8" cy="-23" r="6.5" fill="#74c44c" /><circle cx="8" cy="-23" r="6.5" fill="#74c44c" />
      {eye(-8, -24, 3.2)}{eye(8, -24, 3.2)}
      <path d="M-7-14q7 5 14 0" fill="none" stroke="#2c5f24" strokeWidth="1.6" strokeLinecap="round" />
      {legs('M-6-4l-3 4M6-4l3 4', '#4c9a38', 3)}
    </g>
  ) },
  possum: { box: [54, 44], art: (
    <g>
      <path d="M10-8C28-4 34-22 24-28C17-32 13-24 19-22" fill="none" stroke="#6e6460" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="2" cy="-14" rx="15" ry="13" fill="#9d9591" />
      <ellipse cx="-2" cy="-8" rx="9" ry="7" fill="#d9d1c8" />
      <circle cx="-10" cy="-27" r="10" fill="#a8a09b" />
      <ellipse cx="-17" cy="-37" rx="4" ry="6" fill="#a8a09b" transform="rotate(-24 -17 -37)" /><ellipse cx="-4" cy="-37" rx="4" ry="6" fill="#a8a09b" transform="rotate(20 -4 -37)" />
      <ellipse cx="-17" cy="-36" rx="1.8" ry="3.4" fill="#eab0a8" transform="rotate(-24 -17 -36)" />
      {eye(-14, -28, 3)}{eye(-6, -28, 3)}
      <circle cx="-13" cy="-21" r="1.8" fill="#e58f88" />
      {legs('M-8-3v3M6-3v3', '#6e6460', 4)}
    </g>
  ) },
  echidna: { box: [62, 36], art: (
    <g>
      {legs('M-10-6l-3 6M4-5v5M16-6l3 6', '#6d4c35', 4.5)}
      <ellipse cx="4" cy="-14" rx="21" ry="12" fill="#6d4c35" />
      {[[-12, -22, -40], [-6, -26, -24], [1, -28, -8], [8, -28, 8], [15, -26, 24], [21, -22, 42], [25, -16, 62], [-8, -18, -30], [1, -20, -6], [10, -20, 14], [18, -16, 40]].map(([x, y, turn]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y}l${round(Math.sin((turn * Math.PI) / 180) * 9)} ${round(-Math.cos((turn * Math.PI) / 180) * 9)}`} stroke="#e3c48a" strokeWidth="2.4" strokeLinecap="round" />
      ))}
      <path d="M-14-18C-22-16-28-10-33-4C-24-6-18-8-12-8Z" fill="#8a6647" />
      {eye(-18, -13, 1.8)}
    </g>
  ) },
  kookaburra: { box: [40, 50], art: (
    <g>
      {legs('M-2-8v8M7-8v8', '#8a7a68', 2.2)}
      <path d="M8-14L20 6L11 5L2-9Z" fill="#7a5236" />
      <ellipse cx="2" cy="-19" rx="12" ry="14" fill="#f1e8d8" />
      <path d="M5-32C17-28 17-14 10-7C8-17 6-24 1-30Z" fill="#6d4a33" />
      <path d="M8-22q5 3 5 8" fill="none" stroke="#57a7d6" strokeWidth="3" strokeLinecap="round" />
      <circle cx="-2" cy="-36" r="11" fill="#f6efe2" />
      <path d="M-8-45C0-50 8-46 9-40C3-43-3-44-8-45Z" fill="#8a6a50" />
      <path d="M-12-36C0-40 6-36 9-33" fill="none" stroke="#6d4a33" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M-11-40L-27-34L-22-31L-11-32Z" fill="#3a2f2a" /><path d="M-11-33L-23-31L-11-29Z" fill="#cbb38d" />
      {eye(-4, -37, 2.2)}
    </g>
  ) },
  cockatoo: { box: [42, 56], art: (
    <g>
      {legs('M-3-8v8M7-8v8', '#54565c', 2.6)}
      <path d="M6-14L18 8L8 6L0-8Z" fill="#e8e9e2" />
      <ellipse cx="1" cy="-22" rx="12" ry="17" fill="#fbfaf5" />
      <path d="M4-34C16-28 14-14 8-8C8-18 6-26 4-34Z" fill="#dcddd6" />
      <circle cx="-3" cy="-40" r="10.5" fill="#fbfaf5" />
      <path d="M-4-49C-2-60 8-62 12-58C4-58 2-53 2-49ZM0-48C5-56 14-54 16-50C10-52 6-49 5-45Z" fill="#f6cf3b" />
      <path d="M-12-42C-20-40-19-31-12-30C-10-34-10-38-12-42Z" fill="#4a4c52" />
      {eye(-6, -42, 2.2)}
    </g>
  ) },
  wombat: { box: [70, 42], art: (
    <g>
      {legs('M-12-7v7M0-6v6M14-6v6M24-8v8', '#5d4a3c', 7)}
      <path d="M-16-32C-2-42 24-40 32-24C36-12 30-6 20-6H-12Z" fill="#8a715c" />
      <path d="M-10-34C4-40 20-36 27-28" fill="none" stroke="#a68c74" strokeWidth="4" strokeLinecap="round" />
      <path d="M-14-34C-26-36-36-26-36-16C-36-8-26-5-16-7C-6-10-4-28-14-34Z" fill="#927862" />
      <circle cx="-24" cy="-34" r="4.5" fill="#7b6553" /><circle cx="-10" cy="-36" r="4.5" fill="#7b6553" />
      <ellipse cx="-32" cy="-16" rx="6" ry="7" fill="#4b3a30" />
      {eye(-23, -23, 2.2)}
    </g>
  ) },
}

/** A visitor on its own, sized by its box. */
export function CreatureIcon({ id, className }: { id: string; className?: string }) {
  const { box: [width, height], art } = CREATURES[id]
  return <svg viewBox={`${-width / 2} ${-height} ${width} ${height + 2}`} className={className} aria-hidden="true">{art}</svg>
}
