// Runs before React renders (imported first in src/main.tsx):
// 1. points <link rel="manifest"> at the right product's manifest for the current path,
// 2. captures beforeinstallprompt early (it can fire before any component mounts),
// 3. registers the service worker in production builds.
import { pwaAppFor } from './config'
import { registerServiceWorker } from './register'

/** Chromium's install prompt event (not in lib.dom). */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
  prompt(): Promise<void>
}

export const INSTALL_EVENT = 'kindred:installprompt'

let deferred: BeforeInstallPromptEvent | null = null
let installed = false

export function getDeferredPrompt() {
  return deferred
}
export function clearDeferredPrompt() {
  deferred = null
  window.dispatchEvent(new Event(INSTALL_EVENT))
}
export function wasInstalled() {
  return installed
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  if (el.getAttribute('href') !== href) el.setAttribute('href', href)
}

function setMeta(name: string, content: string) {
  const el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
  if (el) el.content = content
}

export function applyManifest(pathname = location.pathname) {
  const app = pwaAppFor(pathname)
  setLink('manifest', app.manifest)
  setMeta('apple-mobile-web-app-title', app.appleTitle)
}

applyManifest()

// Keep the manifest in step with client-side navigation (e.g. hub -> /therapist).
for (const method of ['pushState', 'replaceState'] as const) {
  const original = history[method].bind(history)
  history[method] = (...args: Parameters<History['pushState']>) => {
    original(...args)
    applyManifest()
  }
}
window.addEventListener('popstate', () => applyManifest())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as BeforeInstallPromptEvent
  window.dispatchEvent(new Event(INSTALL_EVENT))
})
window.addEventListener('appinstalled', () => {
  installed = true
  deferred = null
  window.dispatchEvent(new Event(INSTALL_EVENT))
})

registerServiceWorker()
