/** Written for this app. For someone with a hand half up and nothing in their head. */
export const STARTERS = [
  'The thing I nearly didn’t say tonight is…',
  'I didn’t want to come. Here’s what got me in the door.',
  'Something small went right this week.',
  'I’ve been pretending I’m fine about…',
  'Someone in here said something once that I still use.',
  'The last time I wanted to use, this is what I did instead.',
  'Here’s who I rang this week. Or who I didn’t.',
  'I’m grateful for one really ordinary thing.',
  'What I heard in that last share was me, about…',
  'I owe someone an amends and I keep dodging it.',
  'Before I got here, a normal Friday looked like…',
  'The step I’m on is doing my head in because…',
  'I laughed properly this week. It was at…',
  'I’m scared about something coming up.',
  'I used to think clean people were boring.',
  'My family and I are… it’s a work in progress.',
  'I’m tired. That’s it. That’s the share.',
  'Something I believed about myself that turned out wrong.',
  'Here’s what I do with my hands now.',
  'I’ve got a date coming up and I feel weird about it.',
] as const

/** Things a room does. Never what anyone shares, and never who. */
export const SQUARES = [
  'A phone goes off', 'It wasn’t my phone', 'The biscuits are good', 'Instant coffee', 'A chair squeaks', 'I laughed out loud',
  'Heard my own story', 'Someone’s first meeting', 'A keytag goes out', 'Late, and welcome', 'There’s a dog', 'Far too cold in here',
  'Far too hot in here', 'The urn is loud', 'Basket goes round', 'Prayer at two speeds', 'Got a hug', 'I put out a chair',
  'Said g’day to a new face', 'Got a phone number', 'A long quiet', 'The light flickers', 'A mug with a slogan', 'Siren outside',
  'Forgot my glasses', 'Didn’t watch the clock', 'Car park chat', 'I stacked chairs', '“Keep coming back”', 'I put my hand up',
] as const

export const SIDE = 4

/** This meeting's card: sixteen squares, the same ones until the member leaves. */
export function dealCard(startedAtISO: string): string[] {
  let seed = Math.floor(Date.parse(startedAtISO) / 1000) || 1
  const next = () => {
    seed = (Math.imul(seed, 1_103_515_245) + 12_345) & 0x7fffffff
    return seed / 0x80000000
  }
  const deck: string[] = [...SQUARES]
  for (let at = deck.length - 1; at > 0; at--) {
    const other = Math.floor(next() * (at + 1))
    const card = deck[at]
    deck[at] = deck[other]
    deck[other] = card
  }
  return deck.slice(0, SIDE * SIDE)
}

const along = Array.from({ length: SIDE }, (_, at) => at)
const LINES: readonly (readonly number[])[] = [
  ...along.map((row) => along.map((column) => row * SIDE + column)),
  ...along.map((column) => along.map((row) => row * SIDE + column)),
  along.map((at) => at * (SIDE + 1)),
  along.map((at) => (at + 1) * (SIDE - 1)),
]

/** The squares in any finished line. */
export const winners = (marked: readonly number[]): Set<number> =>
  new Set(LINES.filter((line) => line.every((at) => marked.includes(at))).flat())
