export type Theme = 'light' | 'dark' | 'system'

export function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark' || value === 'system'
}

/**
 * Applies the theme to <html>. The original only toggled `.dark`; `:root` holds the dark tokens,
 * so light also needs `.light` to take effect.
 */
export function applyTheme(theme: Theme) {
  const resolved =
    theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.classList.toggle('light', resolved === 'light')
}

/** Startup: the saved choice, else dark (the original shipped `<html class="dark">`). */
export function initTheme() {
  const read = () => {
    try { return localStorage.getItem('theme') } catch { return null }
  }
  const saved = read()
  applyTheme(isTheme(saved) ? saved : 'dark')
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (read() === 'system') applyTheme('system')
  })
}