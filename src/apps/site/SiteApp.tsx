import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { BRAND } from '../../brand'
import { Footer, Header } from './chrome'
import { Employers } from './Employers'
import { Families } from './Families'
import { Home } from './Home'
import { HowItWorks } from './HowItWorks'
import { ToastProvider } from './kit'
import { Pride } from './Pride'
import { SafetyPage } from './SafetyPage'
import { Students } from './Students'
import { Therapists } from './Therapists'
import './site.css'

const TITLES: Record<string, string> = {
  '/site': 'Therapy, matched with care',
  '/site/families': 'For families',
  '/site/students': 'For students',
  '/site/pride': 'Queer-affirming care',
  '/site/employers': 'For employers',
  '/site/therapists': 'For therapists',
  '/site/safety': 'Crisis help and safety',
  '/site/how-it-works': 'How it works',
}

/** Scroll to top on route change, or to the #hash target if there is one. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useLayoutEffect(() => {
    if (hash) {
      const t = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
      return () => window.clearTimeout(t)
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  useEffect(() => {
    const key = pathname.replace(/\/$/, '')
    document.title = `${BRAND.name} \u2014 ${TITLES[key] ?? BRAND.tagline}`
  }, [pathname])
  return null
}

/** Loads the Fraunces italic and light cuts used only by the marketing site. */
function useEditorialFonts() {
  useEffect(() => {
    const id = 'site-fraunces-italic'
    if (document.getElementById(id)) return
    const l = document.createElement('link')
    l.id = id
    l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600&display=swap'
    document.head.appendChild(l)
  }, [])
}

export default function SiteApp() {
  useEditorialFonts()
  return (
    <ToastProvider>
      <ScrollManager />
      <div className="min-h-dvh bg-canvas text-ink-900">
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          <Routes>
            <Route index element={<Home />} />
            <Route path="families" element={<Families />} />
            <Route path="students" element={<Students />} />
            <Route path="pride" element={<Pride />} />
            <Route path="employers" element={<Employers />} />
            <Route path="therapists" element={<Therapists />} />
            <Route path="safety" element={<SafetyPage />} />
            <Route path="how-it-works" element={<HowItWorks />} />
            <Route path="*" element={<Navigate to="/site" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </ToastProvider>
  )
}
