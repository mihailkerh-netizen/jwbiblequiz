import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './polish.css'
import App from './App.tsx'
import { startCloud } from './cloud.ts'
import { initSound } from './sound.ts'

initSound()
import { initTelegram } from './telegram.ts'


initTelegram().then(startCloud).finally(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
))
