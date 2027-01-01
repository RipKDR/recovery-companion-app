// Counts "Delete member data" in this tab. Work that started before a wipe checks it before it writes anything back,
// so a late answer from the network cannot bring the old member's data into the new member's app.
let wipes = 0

export function wipeCount(): number {
  return wipes
}

/** Called first thing in clearAllData, before any state is reset. */
export function markWiped() {
  wipes += 1
}
