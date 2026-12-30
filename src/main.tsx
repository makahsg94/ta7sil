import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { LangProvider } from './i18n'
import './design/tokens.css'
import './styles/base.css'
import './styles/app.css'
import './styles/pro.css'
import './styles/v2.css'

import { applyTheme, readTheme } from './lib/theme'

applyTheme(readTheme())

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline support is a bonus: the app still works online without it */
    })
  })

  /* when a new service worker takes over, show the new build right away instead of
     leaving the visitor on the previous one until they happen to reload twice */
  const hadController = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return
    try {
      const last = Number(sessionStorage.getItem('tahsil:reloadAt') || 0)
      if (Date.now() - last < 15000) return
      sessionStorage.setItem('tahsil:reloadAt', String(Date.now()))
    } catch {
      /* storage blocked: fall through and reload once */
    }
    location.reload()
  })
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <LangProvider>
        <App />
      </LangProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
