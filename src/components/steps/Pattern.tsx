import { useId, type ReactNode } from 'react'
import type { PatternId } from './catalogue'

/** A repeating tile, or a single stamp placed once. Drawn here, in the stamp's one ink. */
const TILES: Partial<Record<PatternId, { width: number; height: number; art: ReactNode }>> = {
  rules: { width: 18, height: 18, art: <path d="M9 0V18" strokeWidth="1.4" /> },
  dots: {
    width: 26,
    height: 26,
    art: <path d="M6 6h.1M19 19h.1" strokeWidth="4.5" />,
  },
  waves: { width: 60, height: 26, art: <path d="M0 13q15-11 30 0t30 0" strokeWidth="1.8" /> },
  stars: {
    width: 90,
    height: 90,
    art: (
      <>
        <path d="M22 14v14M15 21h14M67 54v10M62 59h10" strokeWidth="1.4" />
        <path d="M60 18h.1M14 66h.1M42 46h.1M80 82h.1M40 78h.1" strokeWidth="3" />
      </>
    ),
  },
  leaves: {
    width: 64,
    height: 74,
    art: (
      <>
        <path d="M18 62V14" strokeWidth="1.4" />
        <path d="M18 26q14-2 15-16Q19 12 18 26ZM18 40Q4 38 3 24q14 2 15 16ZM18 54q14-2 15-16-14 2-15 16Z" strokeWidth="1.4" />
      </>
    ),
  },
  scallops: {
    width: 48,
    height: 48,
    art: <path d="M0 24a24 24 0 0 0 48 0M-24 48a24 24 0 0 0 48 0M24 48a24 24 0 0 0 48 0M0 24a24 24 0 0 1 48 0" strokeWidth="1.3" />,
  },
  weave: {
    width: 40,
    height: 40,
    art: <path d="M3 5h14M3 10h14M3 15h14M25 3v14M30 3v14M35 3v14M5 23v14M10 23v14M15 23v14M23 25h14M23 30h14M23 35h14" strokeWidth="1.6" />,
  },
}

const STAMPS: Partial<Record<PatternId, ReactNode>> = {
  hills: (
    <>
      <path d="M0 300q70-62 140-14t160-34" strokeWidth="2.4" />
      <path d="M0 336q90-44 170-6t130-18" strokeWidth="2.4" />
      <path d="M0 370q60-24 150-6t150-14" strokeWidth="2.4" />
      <path d="M212 176a22 22 0 1 0 .1 0" strokeWidth="2.4" />
    </>
  ),
  sunrise: (
    <>
      <path d="M0 338H300M92 338a58 58 0 0 1 116 0" strokeWidth="2.4" />
      <path d="M150 252v-30M90 278l-22-22M210 278l22-22M62 322l-32-8M238 322l32-8" strokeWidth="2.4" />
    </>
  ),
  path: (
    <>
      <path d="M96 400q-4-58 70-84t20-74q-50-36 26-78" strokeWidth="2.4" strokeDasharray="11 9" />
      <path d="M150 400q-2-42 60-66t24-96q-42-40 14-70" strokeWidth="2.4" strokeDasharray="11 9" />
    </>
  ),
}

export function Pattern({ id, ink }: { id: PatternId; ink: string }) {
  const fill = useId()
  const tile = TILES[id]
  const stamp = STAMPS[id]
  if (!tile && !stamp) return null
  return (
    <svg
      className="rc-pattern"
      viewBox="0 0 300 414"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke={ink}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {tile ? (
        <>
          <pattern id={fill} width={tile.width} height={tile.height} patternUnits="userSpaceOnUse">
            {tile.art}
          </pattern>
          <rect width="300" height="414" stroke="none" fill={`url(#${fill})`} />
        </>
      ) : (
        stamp
      )}
    </svg>
  )
}
