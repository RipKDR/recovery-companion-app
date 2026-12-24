import { useState } from 'react'
import { applyTheme, isTheme, type Theme } from '@/lib/theme'
import { ChoiceRow } from './SettingRow'

const THEMES: readonly { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

/** Light, dark or the phone's setting, all three in view. The theme itself is applied at startup by initTheme. */
export function ThemeChoice() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('theme')
    return isTheme(saved) ? saved : 'dark'
  })

  const choose = (next: Theme) => {
    localStorage.setItem('theme', next)
    applyTheme(next)
    setTheme(next)
  }

  return (
    <div data-testid="theme-toggle">
      <ChoiceRow id="theme" label="Theme" value={theme} options={THEMES} onValueChange={choose} testId="theme" />
    </div>
  )
}
