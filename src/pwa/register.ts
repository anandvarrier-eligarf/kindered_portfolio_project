// Service worker registration. Production builds only, so the Vite dev server (HMR) is never intercepted.
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return

  if (!import.meta.env.PROD) {
    // Safety net: remove any worker left on this origin by an earlier production run.
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {})
    return
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
      console.warn('[pwa] service worker registration failed', err)
    })
  })
}
