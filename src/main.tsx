import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/index.css'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(<App />)

registerSW({ immediate: true })
