/* Kindred service worker (hand-written, no dependencies).
 * - /assets/* (hashed by Vite): cache-first, kept forever for the current version.
 * - Navigations: network-first; the response is stored as the app shell. Offline, the cached shell is
 *   served (the app runs on localStorage, so it keeps working), otherwise /offline.html.
 * - Other same-origin GETs (icons, manifests): network, falling back to cache.
 * - Google Fonts: stale-while-revalidate, so typography survives offline.
 * Registered from src/pwa/register.ts in production builds only (never under the Vite dev server).
 */
const VERSION = 'kindred-v1'
const SHELL = `${VERSION}-shell`
const ASSETS = `${VERSION}-assets`
const STATIC = `${VERSION}-static`
const FONTS = `${VERSION}-fonts`

const PRECACHE = [
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const staticCache = await caches.open(STATIC)
      await staticCache.addAll(PRECACHE)
      // Cache the shell and the hashed bundles it references, so the very first visit works offline next time.
      try {
        const res = await fetch('/', { cache: 'no-store' })
        if (res.ok) {
          const html = await res.clone().text()
          await (await caches.open(SHELL)).put('/', res)
          const assets = await caches.open(ASSETS)
          const entry = [...new Set(html.match(/\/assets\/[^"'\s>)]+/g) || [])]
          await assets.addAll(entry)
          // Lazy route chunks (therapist, admin, site) are named inside the entry bundle; cache them too.
          const lazy = new Set()
          for (const url of entry.filter((u) => u.endsWith('.js'))) {
            const res = await assets.match(url)
            const text = res ? await res.text() : ''
            for (const m of text.match(/assets\/[\w.-]+\.(?:js|css)/g) || []) lazy.add('/' + m)
            for (const m of text.match(/["']\.\/[\w.-]+\.js["']/g) || []) lazy.add('/assets/' + m.slice(3, -1))
          }
          entry.forEach((u) => lazy.delete(u))
          await Promise.allSettled([...lazy].map((u) => assets.add(u)))
        }
      } catch {
        // Offline during install: the shell gets cached on the next successful navigation.
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, ASSETS, STATIC, FONTS])
      for (const key of await caches.keys()) {
        if (!keep.has(key)) await caches.delete(key)
      }
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable()
      await self.clients.claim()
    })(),
  )
})

async function handleNavigation(event) {
  try {
    const res = (await event.preloadResponse) || (await fetch(event.request))
    // Every SPA route returns the same index.html; keep the latest copy as the shell.
    if (res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
      const copy = res.clone()
      event.waitUntil(caches.open(SHELL).then((c) => c.put('/', copy)))
    }
    return res
  } catch {
    const shell = await caches.match('/', { cacheName: SHELL })
    if (shell) return shell
    return (await caches.match('/offline.html')) || new Response('Offline', { status: 503 })
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request, { cacheName })
  if (cached) return cached
  const res = await fetch(request)
  if (res.ok) {
    const copy = res.clone()
    caches.open(cacheName).then((c) => c.put(request, copy))
  }
  return res
}

async function networkFirst(request, cacheName) {
  try {
    const res = await fetch(request)
    if (res.ok) {
      const copy = res.clone()
      caches.open(cacheName).then((c) => c.put(request, copy))
    }
    return res
  } catch {
    const cached = await caches.match(request)
    if (cached) return cached
    throw new Error('offline')
  }
}

async function staleWhileRevalidate(event, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(event.request)
  const network = fetch(event.request)
    .then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(event.request, res.clone())
      return res
    })
    .catch(() => cached)
  if (cached) {
    event.waitUntil(network)
    return cached
  }
  return network
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(event, FONTS))
    return
  }
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // The screenshot helper page is a dev tool; never serve it the app shell.
    if (url.pathname === '/_preview.html') return
    event.respondWith(handleNavigation(event))
    return
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, ASSETS))
    return
  }
  if (url.pathname === '/sw.js') return
  event.respondWith(networkFirst(request, STATIC))
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})
