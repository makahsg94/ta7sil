/* TAHSIL service worker: app shell cache-first with background refresh,
   audio cache-first (downloads live here), API always network-only. */
/* BUILD_ID is stamped by the build (vite.config.ts) so every deploy gets its own
   shell cache: a cached HTML pointing at deleted asset hashes can never be served. */
const BUILD_ID = '__BUILD_ID__'
const SHELL = 'tahsil-shell-' + BUILD_ID
const AUDIO = 'tahsil-audio-v1'
const PRECACHE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/favicon.svg', '/fonts/fonts.css']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL)
      await Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => null)))
      /* cache the exact hashed JS/CSS this build's HTML asks for, otherwise the
         offline shell would boot into 404s and paint nothing */
      try {
        const shell = await fetch('/', { cache: 'reload' })
        const html = await shell.clone().text()
        await cache.put('/', shell.clone())
        const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
        await Promise.all([...new Set(assets)].map((url) => cache.add(url).catch(() => null)))
      } catch (error) {
        /* offline at install time: the network-first path still serves the live build */
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, AUDIO])
      for (const key of await caches.keys()) {
        if (key.startsWith('tahsil-') && !keep.has(key)) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return /* network only: exams, login, data */

  if (url.pathname.startsWith('/board/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(AUDIO)
        const hit = await cache.match(request, { ignoreSearch: true })
        if (hit) return hit
        const response = await fetch(request)
        if (response.ok) cache.put(request, response.clone())
        return response
      })(),
    )
    return
  }

  if (request.mode === 'navigate') {
    /* network-first: a visitor always gets the build that is live now, and the
       cache is refreshed from it; the cached shell is only for when the network fails */
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL)
        try {
          const response = await fetch(request)
          if (response && response.ok) cache.put('/', response.clone())
          return response
        } catch (error) {
          const cached = (await cache.match('/')) || (await cache.match('/index.html'))
          if (cached) return cached
          return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
        }
      })(),
    )
    return
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(SHELL)
      const hit = await cache.match(request, { ignoreSearch: true })
      if (hit) return hit
      try {
        const response = await fetch(request)
        if (response.ok) cache.put(request, response.clone())
        return response
      } catch (error) {
        return new Response('', { status: 504 })
      }
    })(),
  )
})
