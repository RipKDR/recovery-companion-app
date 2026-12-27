// The unlock stage can come up over any suite that does something and goes Home; check-unlocks covers the stage itself.
// Here it is put away as a member would, whenever it is in the way of the next step.
export const dismissUnlocks = (page) =>
  page.addLocatorHandler(page.getByTestId('unlock-stage'), () => page.getByTestId('unlock-not-now').click())
