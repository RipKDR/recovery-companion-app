import { createContext } from 'react'

export const SupportDialog = createContext({
  active: false,
  open: (_trigger: HTMLButtonElement): void => {},
  close: (): void => {},
})
