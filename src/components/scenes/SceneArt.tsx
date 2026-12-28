import { memo, type ReactNode } from 'react'
import type { SceneId } from '@/lib/scenes'

/*
 * Original flat-layer scenes on a 390 by 844 page. Four tones only, each the member's colour mixed into the page
 * (.scene in index.css), so text stays readable on top of any of them. 1 is farthest and faintest.
 * The top third sits behind the keyring, where there is no text, so each scene keeps its character up there.
 */
const t = (tone: 1 | 2 | 3 | 4) => ({ fill: `var(--s${tone})` })
const line = (tone: 1 | 2 | 3 | 4, width: number) => ({ stroke: `var(--s${tone})`, strokeWidth: width, fill: 'none', strokeLinecap: 'round' as const })

/** A band of land from its crest down to the bottom of the page. */
const Land = ({ d, tone }: { d: string; tone: 1 | 2 | 3 | 4 }) => <path d={`${d}V844H0Z`} style={t(tone)} />

/** Fixed scatter, so a sky is the same every time it is opened. */
const scatter = (count: number, width: number, height: number, seed: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = Math.sin((i + 1) * 12.9898 + seed) * 43758.5453
    const b = Math.sin((i + 1) * 78.233 + seed) * 24634.6345
    return { x: (a - Math.floor(a)) * width, y: (b - Math.floor(b)) * height, big: i % 7 === 0 }
  })

const Stars = ({ count, height, seed, tone = 4 }: { count: number; height: number; seed: number; tone?: 3 | 4 }) => (
  <>
    {scatter(count, 390, height, seed).map((star, i) => (
      <circle key={i} cx={star.x} cy={star.y} r={star.big ? 2.2 : 1.1} style={t(tone)} />
    ))}
  </>
)

const Cloud = ({ x, y, s = 1, tone = 2 }: { x: number; y: number; s?: number; tone?: 1 | 2 | 3 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} style={t(tone)} d="M0 24q2-13 17-13 6-14 25-11 14 2 17 14 8-4 16 1 10-2 16 9Z" />
)

/** A clump of gum canopy: many narrow leaves hanging more or less straight down, ragged at the edges. */
const Clump = ({ x, y, tone, seed, r = 1 }: { x: number; y: number; tone: 2 | 3 | 4; seed: number; r?: number }) => (
  <g style={t(tone)}>
    {scatter(46, 100, 62, seed).map((leaf, i) => (
      <path
        key={i}
        transform={`translate(${x + (leaf.x - 50) * r} ${y + (leaf.y - 31) * r}) rotate(${((i * 37) % 70) - 35}) scale(${r})`}
        d="M0 0q6 11 0 27q-6-14 0-27Z"
      />
    ))}
  </g>
)

const ART: Record<SceneId, ReactNode> = {
  'first-light': (
    <>
      <circle cx="274" cy="300" r="112" style={t(1)} />
      <circle cx="274" cy="300" r="52" style={t(4)} />
      <Cloud x={24} y={120} s={1.3} />
      <Cloud x={292} y={186} s={0.8} />
      <Land d="M0 312q50-6 96-1t104-2q60 5 110 0t80 2" tone={2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${262 - i * 11} ${330 + i * 22}q${12 + i * 11} ${-3 - i} ${24 + i * 22} 0q${-12 - i * 11} ${3 + i} ${-24 - i * 22} 0Z`} style={t(4)} />
      ))}
      <path d="M36 420q34-8 68 0M58 470q22-6 44 0M300 500q30-7 60 0" style={line(3, 4)} />
      <Land d="M0 648q60-8 96 18t120 16q80-12 174 40" tone={3} />
      <Land d="M0 742q150-10 240 36t150 14" tone={4} />
    </>
  ),
  'still-water': (
    <>
      <circle cx="292" cy="132" r="34" style={t(3)} />
      <Land d="M0 300q60-44 128-20t116-8q70-26 146 8" tone={1} />
      <Land d="M0 326H390" tone={2} />
      <path d="M262 356h62M272 374h40M280 390h24M40 440h90M250 500h100M110 590h110" style={line(3, 4)} />
      {[6, 22, 38, 52, 70, 318, 336, 352, 368, 384].map((x, i) => {
        const lean = i % 2 ? 1 : -1
        const tall = 430 + (i % 3) * 70
        return (
          <g key={x}>
            <path d={`M${x} 844q${lean * 4} ${-(844 - tall) / 2} ${lean * 16} ${tall - 844}`} style={line(4, 3)} />
            {i % 3 !== 1 && <rect x={x + lean * 16 - 6} y={tall - 2} width="12" height="46" rx="6" style={t(4)} />}
            <path d={`M${x} 844q${lean * 6} -170 ${lean * 62} -${220 + (i % 4) * 22}q${-lean * 30} 90 ${-lean * 50} 232Z`} style={t(i % 2 ? 3 : 4)} />
          </g>
        )
      })}
      <Land d="M0 790q110-30 200-6t190-16" tone={4} />
    </>
  ),
  'low-hills': (
    <>
      <Cloud x={36} y={96} s={1.4} />
      <Cloud x={250} y={160} />
      <Land d="M0 290q90-70 190-18t200-34" tone={1} />
      <Land d="M0 340q110-10 200 30t190-50" tone={2} />
      <path d="M300 352q-2-44 4-70M304 306q-14-14-22-34M303 298q14-12 22-30" style={line(4, 5)} />
      <Clump x={280} y={262} tone={4} seed={31} r={0.55} />
      <Clump x={326} y={252} tone={3} seed={37} r={0.6} />
      <Clump x={304} y={236} tone={4} seed={43} r={0.5} />
      <Land d="M0 430q130-70 240-16t150-14" tone={2} />
      <Land d="M0 560q80 50 190 6t200-10" tone={3} />
      <Land d="M0 704q130-60 260-10t130-4" tone={4} />
    </>
  ),
  'clear-night': (
    <>
      <Stars count={90} height={430} seed={3} />
      <circle cx="300" cy="120" r="42" style={t(4)} />
      <circle cx="283" cy="108" r="40" style={{ fill: 'hsl(var(--background))' }} />
      <Land d="M0 520q80-46 170-22t220-44" tone={1} />
      <Land d="M0 640h390" tone={2} />
      <path d="M0 844V650l14-34 14 34 8-22 12 22 16-52 18 52 10-24 12 24h190l12-30 12 30 18-58 20 58 10-26 12 26 12-16v194Z" style={t(3)} />
    </>
  ),
  'gum-trees': (
    <>
      <Land d="M0 600q100-36 200-12t190-26" tone={1} />
      <path d="M58 844q22-60 24-200 6-130-14-230-6-60-44-130l-30-70 12-5 36 64q18 24 30 56-4-60 24-110l13 6q-24 50-14 102 4 30 12 60 26-60 70-92l8 11q-52 44-62 116 16 110 6 214-6 130 34 208Z" style={t(3)} />
      <path d="M352 844q10-90 6-180-12-96 0-190 4-52-20-96l-42-46 9-10 46 40q10 8 16 20-2-70 14-130l13 2q-8 70 4 128 16 60 4 132-6 160 20 330Z" style={t(4)} />
      <path d="M40 410Q22 240 24 90M116 320q-14-70 2-140M128 300q30-10 46-34M362 470q34-200 16-366M322 390q-30-40-28-90M350 330q-30-70-30-144" style={line(3, 5)} />
      <Clump x={22} y={70} tone={4} seed={2} />
      <Clump x={118} y={172} tone={2} seed={5} r={0.85} />
      <Clump x={176} y={268} tone={3} seed={8} r={0.65} />
      <Clump x={376} y={96} tone={3} seed={13} />
      <Clump x={294} y={296} tone={4} seed={17} r={0.7} />
      <Clump x={318} y={182} tone={2} seed={23} r={0.6} />
      <Clump x={92} y={92} tone={2} seed={29} r={0.7} />
      <Land d="M0 768q120-32 230-6t160-10" tone={3} />
    </>
  ),
  headland: (
    <>
      <Cloud x={30} y={104} s={1.3} />
      <path d="M96 186q10-10 20 0q10-10 20 0M150 224q8-8 16 0q8-8 16 0" style={line(3, 3)} />
      <Land d="M0 360H390" tone={1} />
      <path d="M390 208l-58 6-26 14-16 2-6 40-14 22 2 34-12 34h130Z" style={t(3)} />
      <path d="M340 214l4-66h14l4 64Z" style={t(4)} />
      <path d="M338 148h26v-5h-26ZM343 143v-14h16v14ZM341 129q10-16 20 0Z" style={t(4)} />
      <path d="M30 396q14-6 28 0M120 420q18-7 36 0M236 400q14-6 28 0" style={line(3, 3)} />
      <Land d="M0 470q49-30 98 0t97 0 98 0 97 0" tone={2} />
      <Land d="M0 556q65-40 130 0t130 0 130 0" tone={3} />
      <Land d="M0 720q90-44 200-20t190-40" tone={4} />
    </>
  ),
  'red-ranges': (
    <>
      <circle cx="96" cy="134" r="52" style={t(3)} />
      <path d="M0 330V262h34l12-22h66l14 24 20 66ZM176 330l26-92h20l8-16h84l10 22h22l20 46h24v40Z" style={t(2)} />
      <Land d="M0 330H390" tone={1} />
      <path d="M96 446l70-28 22-34 20-6 4-20 46 4 22-10 36 8 6 22 26 8 18 30 24 26Z" style={t(3)} />
      <path d="M210 392h58M282 402h56M188 420h72M272 430h96" style={line(4, 3)} />
      <Land d="M0 446q100-20 190 0t200-12" tone={2} />
      {scatter(22, 390, 320, 11).map((tuft, i) => (
        <path
          key={i}
          transform={`translate(${tuft.x} ${480 + tuft.y}) scale(${0.6 + tuft.y / 400})`}
          d="M0 0l-22-12M0 0l-18-21M0 0l-9-28M0 0v-31M0 0l9-28M0 0l18-21M0 0l22-12"
          style={line(tuft.y > 180 ? 4 : 3, 2.5)}
        />
      ))}
      <Land d="M0 786q130-30 250-4t140-12" tone={3} />
    </>
  ),
  'blue-mountains': (
    <>
      <circle cx="338" cy="150" r="28" style={t(2)} />
      <Land d="M0 262l52-46 30 18 56-60 62 70 40-28 66 52 34-36 50 30" tone={1} />
      <Land d="M0 330l70-52 40 26 56-42 74 74 62-48 88 40" tone={2} />
      <path d="M-30 362q60-24 130-8t120-4q40 4 30 16-70 14-150 6t-130-10ZM150 392q70-22 150-6t120 0q10 16-60 18t-210-12Z" style={{ fill: 'hsl(var(--background))' }} opacity=".75" />
      <Land d="M0 428l40-30 66 34 80-66 70 72 50-28 84 40" tone={3} />
      <path d="M-20 486q80-26 170-6t130-6q30 10-20 22t-150 6-130-16Z" style={{ fill: 'hsl(var(--background))' }} opacity=".6" />
      <Land d="M0 588q60-50 130-8t130-20 130 6" tone={2} />
      <Land d="M0 704q80-40 160 0t230-44" tone={4} />
    </>
  ),
  wattle: (
    <>
      <path d="M420 56Q300 80 240 180T132 306q28-44 92-134T420 36Z" style={t(3)} />
      {['M306 108q-76-40-168-16', 'M262 160q12 68-26 124', 'M-20 640q92-12 132 70t70 140', 'M58 664q52-42 124-32'].map((d) => (
        <path key={d} d={d} style={line(3, 4)} />
      ))}
      {[[96, 306, 44], [320, 104, -30], [214, 224, 96], [130, 86, 60], [86, 690, -12], [176, 700, 52], [300, 76, 70]].map(([x, y, turn]) => (
        <path key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn})`} d="M0 0q34 34 6 112q6-62-6-112Z" style={t(2)} />
      ))}
      {[[140, 300], [178, 262], [146, 96], [192, 104], [236, 200], [236, 280], [308, 112], [268, 136], [208, 246], [352, 78], [112, 710], [180, 632], [168, 786], [62, 668]].map(([cx, cy], c) => (
        <g key={`${cx}-${cy}`}>
          {scatter(11, 40, 34, c * 3 + 1).map((ball, i) => (
            <circle key={i} cx={cx! - 20 + ball.x} cy={cy! - 17 + ball.y} r={i % 3 ? 7 : 5.5} style={t(i % 3 ? 4 : 3)} />
          ))}
        </g>
      ))}
    </>
  ),
  'salt-lake': (
    <>
      <Stars count={36} height={200} seed={7} tone={3} />
      <Land d="M0 318H390" tone={1} />
      <path d="M0 318l44-30 50 12 38-24 56 42ZM250 318l46-22 36 8 30-18 28 14v18Z" style={t(3)} />
      <path d="M0 318l44 30 50-12 38 24 56-42ZM250 318l46 22 36-8 30 18 28-14v-18Z" style={t(2)} />
      <path d="M192 318a30 30 0 0 1 60 0Z" style={t(4)} />
      <path d="M196 328h52M204 340h36M212 352h20M218 364h8" style={line(4, 4)} />
      {[[60, 440, 46], [290, 470, 62], [170, 540, 84], [30, 610, 70], [320, 640, 92], [150, 700, 120]].map(([x, y, w]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={w} ry={w! / 9} style={t(2)} />
      ))}
      <Land d="M0 770q60-18 120-6t90 2q70-20 180-10" tone={3} />
    </>
  ),
  'river-of-stars': (
    <>
      <path d="M-20 440q50-20 60-66 44 4 62-42-2-40 56-52 14-56 66-66 8-50 66-58 34-42 130-40l-10 70q-56 6-60 46-48 6-46 52-52 4-48 56-56 2-50 52-60 14-56 66-48 12-70 72Z" style={t(1)} />
      <path d="M20 430q56-40 58-72 46-10 48-52 50-20 58-66 48-16 62-64 46-12 72-60l60-30q-30 44-66 52-6 46-52 54-10 50-58 62-2 48-54 58-18 54-62 62Z" style={t(2)} />
      <Stars count={120} height={520} seed={19} />
      {scatter(110, 120, 90, 5).map((star, i) => (
        <circle key={i} cx={star.x + star.y * 1.6 + 60} cy={360 - star.x * 1.5 - star.y * 0.4 + 60} r={i % 9 ? 1.2 : 2.6} style={t(4)} />
      ))}
      <Land d="M0 640l60-34 44 16 70-52 90 64 56-30 70 36" tone={2} />
      <Land d="M0 722q110-40 210-8t180-30" tone={4} />
    </>
  ),
}

/** One small thing more for each year after the third: a bright star with four points, high in the sky. */
function Added({ years }: { years: number }) {
  return (
    <>
      {scatter(Math.min(years, 40), 340, 220, 41).map((star, i) => (
        <path key={i} transform={`translate(${star.x + 24} ${star.y + 40})`} d="M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z" style={t(4)} />
      ))}
    </>
  )
}

export const SceneArt = memo(function SceneArt({ id, years = 0, className }: { id: SceneId; years?: number; className?: string }) {
  return (
    <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice" aria-hidden="true" className={className ? `scene ${className}` : 'scene'} data-scene={id}>
      {ART[id]}
      {years > 0 && <Added years={years} />}
    </svg>
  )
})
