// Steps is a shelf of books. This gets a suite from wherever it landed on /steps to the first question of a step.
export async function openStep(page, step = 1) {
  const id = (key) => page.getByTestId(key)
  // A reload comes back to the open book, so any of these may be what is showing.
  const seen = (...keys) => page.locator(keys.map((key) => `[data-testid="${key}"]:visible`).join()).first().waitFor()
  const card = `step-card-${step}`
  // With motion on, the shelf is still under the book while it opens.
  const opened = () => id('book-opener').waitFor({ state: 'detached' })
  await opened()
  await seen('book-open', card, 'button-next', 'button-finish')
  if (await id('book-open').isVisible()) {
    await id('book-open').click()
    await opened()
  }
  await seen(card, 'button-next', 'button-finish')
  if (await id(card).isVisible()) await id(card).click()
  await seen('button-next', 'button-finish')
  // A step not yet written in opens on its title page.
  if (await id('step-title-page').isVisible()) await id('button-next').click()
  await page.locator('textarea[data-testid^=answer-]').first().waitFor()
}
