import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource-variable/newsreader/opsz.css'
import './index.css'
import App from './App.tsx'
import { captureInstallPrompt } from '@/lib/service-worker'
import { initNative } from '@/lib/native'
import { initTheme } from '@/lib/theme'

captureInstallPrompt()
initTheme()
initNative()

// Rendered without StrictMode, as in the original.
createRoot(document.getElementById('root')!).render(<App />)
