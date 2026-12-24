// For a few seconds after a release a server may not have the app's new file yet, and the page would stay on "Talk to
// someone". Opens the page again, a few times at most. Its name never changes, so every release has it.
{
  const KEY = 'app-start-tries'
  const app = document.querySelector('script[type="module"]')
  const help = document.getElementById('first-contact')
  const openAgain = () => {
    try {
      const tries = Number(sessionStorage.getItem(KEY)) || 0
      if (tries >= 4) return
      setTimeout(() => {
        // Someone may be reading a number or about to tap it. Wait until they close it.
        if (help?.open) return help.addEventListener('toggle', openAgain, { once: true })
        sessionStorage.setItem(KEY, String(tries + 1))
        location.reload()
      }, (tries + 1) * 1000)
    } catch {
      // Without somewhere to count, the page could reload for ever.
    }
  }
  app?.addEventListener('error', openAgain)
  app?.addEventListener('load', () => {
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      // Nothing was counted.
    }
  })
}
