import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/index.css'
import { App } from './app/App'
import { restOffscreen } from './app/rest'

// A copy left open across an update may ask for a screen file that no longer exists: load the new version once.
window.addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('levelup.reloaded') ?? 0)
  if (Date.now() - last < 15_000) return
  e.preventDefault()
  sessionStorage.setItem('levelup.reloaded', String(Date.now()))
  location.reload()
})

restOffscreen()
createRoot(document.getElementById('root')!).render(<App />)

registerSW({ immediate: true })
