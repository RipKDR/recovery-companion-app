import { useId, type ReactNode } from 'react'
import type { Avatar } from '@/store/types'
import { CLOTHES, CLOTHES_COLOURS, FACES, FACIAL_HAIRS, GLASSES, HAIR_COLOURS, HAIRS, SKINS, isWrapped, pick } from './catalogue'
import { KEEPSAKES } from './keepsakes'

const INK = '#231f1b'
const PAPER = '#e9e3d5'
const CARD = 'M0 80a80 80 0 0 1 160 0v94q0 18-18 18H18q-18 0-18-18Z'

const CAP = 'M54 68c-3-22 8-34 26-34s29 12 26 34c-2-8-5-13-9-16-10 4-24 4-34 0-4 3-7 8-9 16Z'
const PARTED = 'M54 70c-4-24 8-37 26-37s30 13 26 37c-3-10-9-17-22-22-6 8-20 12-30 22Z'

const circles = (points: readonly (readonly [number, number, number])[], fill: string) => (
  <>
    {points.map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />)}
    {/* Again without the line, so the curls join into one shape. */}
    <g stroke="none">{points.map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r - 1.1} fill={fill} />)}</g>
  </>
)

const CURLS = [[56, 58, 8], [60, 47, 9], [70, 39, 9], [81, 36, 9], [92, 40, 9], [100, 48, 9], [104, 59, 8], [70, 48, 8], [81, 46, 8], [91, 49, 8]] as const

/** Behind the head. */
const HAIR_BACK: Record<string, ReactNode> = {
  braids: (
    <>
      <path d="M46 70c-2-26 12-38 34-38s36 12 34 38l-4 12H50Z" />
      {[45, 55, 105, 115].map((x) => (
        <g key={x} strokeWidth="1.800">
          {[0, 1, 2, 3, 4, 5, 6].map((link) => <ellipse key={link} cx={x} cy={68 + link * 10.500} rx="5.600" ry="6.600" />)}
          <path d={`M${x - 3} 137l-1 9h8l-1-9Z`} />
        </g>
      ))}
    </>
  ),
  chin: <path d="M47 68c0-26 13-37 33-37s33 11 33 37l3 32q-8 8-18 5H62q-10 3-18-5Z" />,
  long: <path d="M48 66c0-25 13-35 32-35s32 10 32 35c0 26 9 42 7 66-10 10-68 10-78 0-2-24 7-40 7-66Z" />,
  tied: <circle cx="80" cy="25" r="12" />,
}

/** A full, round head of hair: the same joined circles as the curls, further out. */
const ROUND = [[46, 74, 11], [43, 58, 12], [49, 41, 13], [62, 29, 13], [80, 24, 14], [98, 29, 13], [111, 41, 13], [117, 58, 12], [114, 74, 11], [80, 52, 30]] as const

/** Over the forehead. */
const hairFront = (hair: string, fill: string): ReactNode => {
  switch (hair) {
    case 'crop': return <path d={CAP} />
    case 'curls': return circles(CURLS, fill)
    case 'round': return (
      <>
        <path d="M53 69c-2-22 6-34 27-34s29 12 27 34c-5-10-13-14-27-14s-22 4-27 14Z" stroke="none" />
        <path d="M55 66c5-8 12-11 25-11s20 3 25 11" fill="none" />
      </>
    )
    case 'tied': return <path d={CAP} />
    case 'braids': return <path d="M54 70c-3-24 9-37 26-37s29 13 26 37c-4-12-14-19-26-24-12 5-22 12-26 24Z" />
    case 'chin': return <path d="M53 66c-1-22 9-34 27-34s28 12 27 34c-16-6-38-6-54 0Z" />
    case 'long': return <path d={PARTED} />
    case 'turban': return (
      <>
        <path d="M51 60c-7-26 11-40 29-40s36 14 29 40c-8-7-17-10-29-10s-21 3-29 10Z" />
        <path d="M53 52c8-10 20-19 40-28M50 43c8-8 16-14 28-20M107 52c-6-9-14-15-25-20M110 43c-4-6-9-10-15-14M80 50l-5-9 6-9" fill="none" strokeWidth="1.8" />
      </>
    )
    case 'headscarf': return (
      <>
        <path fillRule="evenodd" d="M47 72c0-27 13-41 33-41s33 14 33 41c0 20 5 30 11 40-16 16-72 16-88 0 6-10 11-20 11-40Zm33-24c-13 0-20 9-20 23 0 17 8 28 20 28s20-11 20-28c0-14-7-23-20-23Z" />
        <path d="M58 98c8 12 30 16 50 8M52 108c14 10 34 12 48 6" fill="none" strokeWidth="1.8" />
      </>
    )
    default: return null
  }
}

function Clothes({ id, colour, skin }: { id: string; colour: string; skin: string }) {
  const torso = <path d="M22 192c0-42 8-64 36-72l12-5h20l12 5c28 8 36 30 36 72Z" fill={colour} />
  const arms = <path d="M44 192c0-14 1-24 4-32M116 192c0-14-1-24-4-32" fill="none" strokeWidth="1.8" />
  if (id === 'tee') return <>{torso}<path d="M64 117q16 17 32 0l-6-3H70Z" fill={skin} />{arms}</>
  if (id === 'shirt') return (
    <>
      {torso}
      <path d="M71 113h18l-9 15Z" fill={skin} />
      <path d="M71 111l9 17-13 8-7-18ZM89 111l-9 17 13 8 7-18Z" fill={colour} />
      <path d="M80 129v63" fill="none" strokeWidth="1.8" />
      <g fill={PAPER} strokeWidth="1"><circle cx="84" cy="146" r="1.8" /><circle cx="84" cy="164" r="1.8" /><circle cx="84" cy="182" r="1.8" /></g>
      {arms}
    </>
  )
  if (id === 'knit') return (
    <>
      {torso}
      <path d="M65 103q15 6 30 0l2 16q-17 9-34 0Z" fill={colour} />
      <path d="M71 107v13M77 108v14M83 108v14M89 107v13" fill="none" strokeWidth="1.4" />
      {arms}
    </>
  )
  return (
    <>
      {torso}
      <path d="M66 115q14 16 28 0l-4-2H70Z" fill={skin} />
      <path d="M50 122c4-13 12-16 18-14 2 12 6 17 12 20 6-3 10-8 12-20 6-2 14 1 18 14-6 12-20 15-30 8-10 7-24 4-30-8Z" fill={colour} />
      <path d="M73 131l-2 19M87 131l2 19" fill="none" stroke={PAPER} strokeWidth="2.2" />
      <path d="M58 192q2-16 10-19h24q8 3 10 19" fill="none" strokeWidth="1.8" />
      {arms}
    </>
  )
}

function Face({ id, facialHair, hair }: { id: string; facialHair: string; hair: string }) {
  const look = id === 'aside' ? 1.6 : 0
  return (
    <>
      {facialHair === 'stubble' && <path d="M58 80c3 15 10 23 22 23s19-8 22-23c-6 5-10 5-13 3-6-3-12-3-18 0-3 2-7 2-13-3Z" fill={hair} opacity=".32" stroke="none" />}
      {facialHair === 'beard' && <path d="M56 74c0 22 9 35 24 35s24-13 24-35c-4 7-8 9-13 9-6-4-16-4-22 0-5 0-9-2-13-9Z" fill={hair} />}
      {id === 'resting' ? (
        <path d="M65 71q5 3.500 10 0M85 71q5 3.500 10 0" fill="none" strokeWidth="2.2" />
      ) : (
        <>
          <g fill="#f7f3ea" stroke="none"><ellipse cx="70" cy="70" rx="4.600" ry="3.500" /><ellipse cx="90" cy="70" rx="4.600" ry="3.500" /></g>
          <g fill={INK} stroke="none"><circle cx={70 + look} cy="70" r="2.500" /><circle cx={90 + look} cy="70" r="2.500" /></g>
        </>
      )}
      <path d="M65 62.500q5-2.500 9-.5M86 62q4-2 9 .5" fill="none" strokeWidth="1.8" />
      <path d="M80 72c-1 4-3 7-1 8h3" fill="none" strokeWidth="1.6" />
      {facialHair === 'moustache' && <path d="M66 89c3-6 9-7 14-4 5-3 11-2 14 4-5 1-10 1-14-2-4 3-9 3-14 2Z" fill={hair} strokeWidth="1.4" />}
      {/* On a beard the mouth is paper, so it shows on dark hair. */}
      <path
        d={id === 'smile' ? 'M72 90q8 7 16 0' : id === 'level' ? 'M74 92h12' : 'M74 91q6 3.500 12 0'}
        fill="none"
        stroke={facialHair === 'beard' ? '#f0c9b4' : INK}
        strokeWidth="2"
      />
    </>
  )
}

/** One keepsake as it sits on the figure. */
const WORN: Record<string, ReactNode> = {
  jacket: (
    <>
      <path d="M22 192c0-42 8-64 36-72l9-4c0 26 1 50 3 76ZM138 192c0-42-8-64-36-72l-9-4c0 26-1 50-3 76Z" fill="#566270" />
      <path d="M58 120l9 26M102 120l-9 26M30 158h20v13H30M130 158h-20v13h20" fill="none" strokeWidth="1.8" />
      <path d="M44 192c0-14 1-20 3-26M116 192c0-14-1-20-3-26" fill="none" strokeWidth="1.8" />
    </>
  ),
  tote: (
    <>
      <path d="M49 123l-12 27M57 120l-5 30" fill="none" stroke={INK} strokeWidth="6" />
      <path d="M49 123l-12 27M57 120l-5 30" fill="none" stroke="#c4b48c" strokeWidth="3" />
      <path d="M20 148h45l3 37H17Z" fill="#c4b48c" />
      <path d="M32 164h20M36 171h12" fill="none" strokeWidth="1.8" />
    </>
  ),
  scarf: (
    <>
      <path d="M86 118l17 2-3 48-16-1Z" fill="#a9563a" />
      <path d="M56 105c8 9 40 9 48 0l5 14c-12 14-46 14-58 0Z" fill="#b9633f" />
      <path d="M85 158l15 1M86 150l15 1M62 113l-3 11M98 113l3 11" fill="none" strokeWidth="1.6" />
      <path d="M86 168v5M91 168v5M96 168v5M100 168v5" fill="none" strokeWidth="1.6" />
    </>
  ),
  beanie: (
    <>
      <path d="M53 56c-1-26 10-38 27-38s28 12 27 38Z" fill="#7f3630" />
      <path d="M50 52q30-9 60 0v12q-30-9-60 0Z" fill="#96443b" />
      <path d="M60 50v11M70 48v11M80 47v11M90 48v11M100 50v11" fill="none" strokeWidth="1.4" />
    </>
  ),
  pin: (
    <>
      <path d="M105 133a6 6 0 0 1 12 0v7q0 2.500-2.500 2.500h-7q-2.500 0-2.500-2.500Z" fill="#f3efe4" strokeWidth="1.900" />
      <circle cx="111" cy="132.500" r="1.600" fill={INK} stroke="none" />
    </>
  ),
  sprig: (
    <>
      <path d="M113 150c0-10 1-16 4-24M114 140l-7-6M115 134l8-4" fill="none" stroke="#3f5a3a" strokeWidth="2.2" />
      <g fill="#d9a92f" strokeWidth="1.2"><circle cx="117" cy="125" r="4" /><circle cx="106" cy="132" r="3.600" /><circle cx="124" cy="129" r="3.600" /><circle cx="111" cy="127" r="3" /><circle cx="121" cy="136" r="3" /></g>
    </>
  ),
  notebook: (
    <g transform="rotate(-7 111 166)">
      <path d="M97 148h27q3 0 3 3v31q0 3-3 3H97Z" fill="#f3efe4" />
      <path d="M95 146h27q3 0 3 3v31q0 3-3 3H95Z" fill="#2f4766" />
      <path d="M118 146v37" fill="none" stroke="#c9b98f" strokeWidth="2" />
      <path d="M101 155h11v7h-11Z" fill="#f3efe4" strokeWidth="1.2" />
    </g>
  ),
}

/** Said aloud in place of the picture. */
export function describeFigure(avatar: Avatar): string {
  const hair = pick(HAIRS, avatar.hair)
  const glasses = pick(GLASSES, avatar.glasses)
  const facialHair = pick(FACIAL_HAIRS, avatar.facialHair)
  const kept = KEEPSAKES.filter(({ id }) => avatar.wearing.includes(id) && !(id === 'beanie' && isWrapped(avatar)))
  return [
    hair.id === 'none' ? 'no hair' : `${hair.label} in ${pick(HAIR_COLOURS, avatar.hairColour).label}`,
    facialHair.id !== 'none' && facialHair.label,
    glasses.id !== 'none' && `${glasses.label} glasses`,
    `${pick(CLOTHES, avatar.clothing).label} in ${pick(CLOTHES_COLOURS, avatar.clothingColour).label}`,
    ...kept.map(({ label }) => label),
  ].filter(Boolean).join(', ').toLowerCase()
}

interface FigureProps {
  avatar: Avatar
  className?: string
  /** Part of the drawing to show; the whole card by default. */
  view?: string
  /** Leave out when something beside it already says whose it is. */
  label?: string
}

/** The member as a small paper figure: flat colour and one ink line, cut to the shape of a keytag. */
export function Figure({ avatar, className, view = '0 0 160 192', label }: FigureProps) {
  const clipId = useId()
  const skin = pick(SKINS, avatar.skin).colour
  const hair = pick(HAIRS, avatar.hair).id
  const hairColour = pick(HAIR_COLOURS, avatar.hairColour).colour
  const wearing = new Set(avatar.wearing)
  const beanie = wearing.has('beanie') && !isWrapped(avatar)
  const on = (id: string) => wearing.has(id) && <g key={id}>{WORN[id]}</g>
  return (
    <svg viewBox={view} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-testid="figure">
      <clipPath id={clipId}><path d={CARD} /></clipPath>
      <path d={CARD} fill={PAPER} />
      <g stroke={INK} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" clipPath={`url(#${clipId})`}>
        {!(beanie && hair === 'tied') && <g fill={hairColour}>{hair === 'round' ? circles(beanie ? ROUND.filter(([, y]) => y > 40) : ROUND, hairColour) : HAIR_BACK[hair]}</g>}
        <path d="M69 92v22q11 9 22 0V92Z" fill={skin} />
        <path d="M70 101q10 8 20 0v-5H70Z" fill="#000" opacity=".16" stroke="none" />
        <Clothes id={pick(CLOTHES, avatar.clothing).id} colour={pick(CLOTHES_COLOURS, avatar.clothingColour).colour} skin={skin} />
        {on('jacket')}
        <g fill={skin}>
          <path d="M57 67c-7-3-8 11 0 12ZM103 67c7-3 8 11 0 12Z" />
          <path d="M56 64c0-16 9-24 24-24s24 8 24 24c0 23-10 39-24 39S56 87 56 64Z" />
        </g>
        <Face id={pick(FACES, avatar.face).id} facialHair={pick(FACIAL_HAIRS, avatar.facialHair).id} hair={hairColour} />
        {hair !== 'headscarf' && !beanie && <g fill={hairColour}>{hairFront(hair, hairColour)}</g>}
        {pick(GLASSES, avatar.glasses).id === 'round' && <path d="M61 70a9 9 0 1 0 18 0 9 9 0 1 0-18 0M81 70a9 9 0 1 0 18 0 9 9 0 1 0-18 0M79 69q1-1 2 0M61 69l-4-2M99 69l4-2" fill="none" strokeWidth="2.200" />}
        {pick(GLASSES, avatar.glasses).id === 'square' && <path d="M61 63h17v13H63q-2 0-2-2ZM82 63h17v11q0 2-2 2H82ZM78 67h4M61 66l-4-1M99 66l4-1" fill="none" strokeWidth="2.600" />}
        {/* Over the glasses, so their arms go under the cloth. */}
        {hair === 'headscarf' && <g fill={hairColour}>{hairFront(hair, hairColour)}</g>}
        {on('tote')}
        {on('scarf')}
        {on('pin')}
        {on('sprig')}
        {on('notebook')}
        {wearing.has('notebook') && <path d="M92 192c-2-8-1-14 3-16l9 1q3 1 2.500 3.500t-3.500 2.500l4 1q2 1.500 1 4t-4 2l1 2Z" fill={skin} strokeWidth="2" />}
        {beanie && on('beanie')}
      </g>
    </svg>
  )
}

/** A keepsake by itself, for its row in the drawer. */
export function KeepsakePicture({ id, view, className }: { id: string; view: string; className?: string }) {
  return (
    <svg viewBox={view} className={className} aria-hidden="true">
      <g stroke={INK} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">
        {/* Off the figure, the open jacket needs its own back. */}
        {id === 'jacket' && <path d="M58 120q22 12 44 0l6 72H52Z" fill="#3b4550" />}
        {WORN[id]}
      </g>
    </svg>
  )
}
