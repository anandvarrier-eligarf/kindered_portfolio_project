import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { clearDeferredPrompt, getDeferredPrompt, INSTALL_EVENT, wasInstalled } from './boot'

function detectIOS() {
  const ua = navigator.userAgent
  // iPadOS 13+ reports itself as a Mac with touch.
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

function detectStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export type InstallState = {
  /** Chromium (Edge, Chrome, Android) offered an install prompt we can trigger. */
  canInstall: boolean
  /** iOS/iPadOS: no prompt API; show "Share, then Add to Home Screen". */
  isIOS: boolean
  /** Already running as an installed app. */
  isStandalone: boolean
  installed: boolean
  /** Opens the browser's install dialog. Resolves to the user's choice. */
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>
}

export function useInstallPrompt(): InstallState {
  const [, force] = useState(0)
  const [isStandalone, setStandalone] = useState(detectStandalone)

  useEffect(() => {
    const onChange = () => force((n) => n + 1)
    window.addEventListener(INSTALL_EVENT, onChange)
    const mq = window.matchMedia('(display-mode: standalone)')
    const onMode = () => setStandalone(detectStandalone())
    mq.addEventListener('change', onMode)
    return () => {
      window.removeEventListener(INSTALL_EVENT, onChange)
      mq.removeEventListener('change', onMode)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    const e = getDeferredPrompt()
    if (!e) return 'unavailable' as const
    await e.prompt()
    const { outcome } = await e.userChoice
    clearDeferredPrompt() // a prompt event can only be used once
    return outcome
  }, [])

  const installed = wasInstalled() || isStandalone
  return {
    canInstall: !installed && getDeferredPrompt() !== null,
    isIOS: detectIOS(),
    isStandalone,
    installed,
    promptInstall,
  }
}

type Props = {
  className?: string
  /** Button label. Default "Install app". */
  label?: ReactNode
  /** Show the iOS "Add to Home Screen" hint on iPhone/iPad Safari. Default true. */
  showIOSHint?: boolean
}

/**
 * Renders nothing unless the app can be installed:
 * - Chromium: an "Install app" button that opens the native install dialog.
 * - iOS Safari: a short "Share, then Add to Home Screen" hint (iOS has no install prompt API).
 * Styling is minimal and overridable with className; it inherits colour and font.
 */
export function InstallButton({ className, label = 'Install app', showIOSHint = true }: Props) {
  const { canInstall, isIOS, installed, promptInstall } = useInstallPrompt()
  const [iosOpen, setIosOpen] = useState(false)

  if (installed) return null

  if (canInstall) {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        className={className ?? 'inline-flex items-center gap-2 rounded-full border border-current px-4 py-2 text-sm font-semibold'}
      >
        <DownloadIcon />
        {label}
      </button>
    )
  }

  if (isIOS && showIOSHint) {
    return (
      <div className={className}>
        <button
          type="button"
          aria-expanded={iosOpen}
          onClick={() => setIosOpen((o) => !o)}
          className="inline-flex items-center gap-2 rounded-full border border-current px-4 py-2 text-sm font-semibold"
        >
          <DownloadIcon />
          Add to Home Screen
        </button>
        {iosOpen && (
          <p role="note" className="mt-2 max-w-xs text-sm leading-snug">
            In Safari, tap <ShareIcon /> <b>Share</b>, then <b>Add to Home Screen</b>.
          </p>
        )}
      </div>
    )
  }

  return null
}

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  )
}

function ShareIcon() {
  return (
    <svg className="inline align-[-2px]" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Share icon">
      <path d="M12 3v13" />
      <path d="m8 7 4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  )
}
