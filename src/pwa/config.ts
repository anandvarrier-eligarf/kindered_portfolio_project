// PWA settings per product. The active icon set lives in public/icons/active.json and is applied by
// scripts/make-icons.ps1 (it copies the chosen set into the fixed paths the manifests point to).

export type PwaApp = {
  /** Path prefix this entry applies to. */
  prefix: string
  manifest: string
  /** Name shown under the iOS home-screen icon. */
  appleTitle: string
}

export const PWA_APPS: PwaApp[] = [
  { prefix: '/therapist', manifest: '/manifest-therapist.webmanifest', appleTitle: 'Clinician' },
  { prefix: '/admin', manifest: '/manifest-admin.webmanifest', appleTitle: 'Kindred Ops' },
  // Customer app, hub (/) and marketing site (/site) share the main "Kindred" manifest.
  { prefix: '/', manifest: '/manifest.webmanifest', appleTitle: 'Kindred' },
]

export function pwaAppFor(pathname: string): PwaApp {
  return (
    PWA_APPS.find((a) => a.prefix === '/' || pathname === a.prefix || pathname.startsWith(a.prefix + '/')) ??
    PWA_APPS[PWA_APPS.length - 1]
  )
}
