import { createContext } from 'react'

export const SupportDialog = createContext({ active: false, open: (): void => {} })
