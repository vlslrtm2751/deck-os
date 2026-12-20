import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/vt323/latin-400.css'
import '@fontsource/nanum-gothic-coding/400.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import { App } from './app/App'
import { preloadFonts } from './platform/fonts'
import './app/global.css'

void preloadFonts()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
