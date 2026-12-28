const SIDE = 1080
/** The sheet shows this colour while the picture is drawn, so nothing flashes. */
export const CARD_COLOUR = '#3a2a44'
const INK = '#f3eee1'

/** Everything the card says. The first 24 hours read as a beginning, not a zero, as they do on Home. */
export function cardWords(days: number): [large: string, small: string] {
  if (days < 1) return ['Day one', 'clean']
  return [days.toLocaleString('en-AU'), days === 1 ? 'day clean' : 'days clean']
}

/**
 * Days clean as a picture to send. The words above are all it holds: no name, no date, and nothing that says which
 * app or fellowship it came from, in the picture or in the file's name.
 */
export async function drawCard(days: number): Promise<File> {
  const [large, small] = cardWords(days)
  // Without its font loaded the canvas would quietly draw in another one. A phone that can't load it still gets a card.
  await document.fonts.load('500 100px "Newsreader Variable"', large + small).catch(() => {})
  const canvas = document.createElement('canvas')
  canvas.width = SIDE
  canvas.height = SIDE
  const paper = canvas.getContext('2d')
  if (!paper) throw new Error('No canvas')
  const font = (size: number) => `500 ${size}px "Newsreader Variable", Georgia, serif`
  paper.fillStyle = CARD_COLOUR
  paper.fillRect(0, 0, SIDE, SIDE)
  paper.fillStyle = INK
  paper.textAlign = 'center'

  // As large as fits: two figures fill the card, and five still sit inside its margins.
  paper.font = font(620)
  const size = Math.min(620, (620 * 840) / paper.measureText(large).width)
  paper.font = font(size)
  const height = paper.measureText(large.replace('y', '')).actualBoundingBoxAscent
  const gap = 176
  const baseline = (SIDE - height - gap) / 2 + height
  paper.fillText(large, SIDE / 2, baseline)
  paper.font = font(92)
  paper.fillText(small, SIDE / 2, baseline + gap)

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((made) => (made ? resolve(made) : reject(new Error('No picture'))), 'image/png'),
  )
  return new File([blob], days < 1 ? 'day-one.png' : `${days}-${days === 1 ? 'day' : 'days'}.png`, { type: 'image/png' })
}
