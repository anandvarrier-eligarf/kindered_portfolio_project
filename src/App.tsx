import { Suspense, lazy, useEffect, useRef } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Hub } from './apps/hub/Hub'
import { Book } from './apps/customer/Book'
import { Confirmed } from './apps/customer/Confirmed'
import { Home } from './apps/customer/Home'
import { Intake } from './apps/customer/Intake'
import { CustomerLayout, OnboardingLayout } from './apps/customer/Layout'
import { Matches } from './apps/customer/Matches'
import { AboutYou, Welcome } from './apps/customer/Onboarding'
import { Profile } from './apps/customer/Profile'
import { SessionRoom } from './apps/customer/SessionRoom'
import { Sessions } from './apps/customer/Sessions'
import { TherapistProfile } from './apps/customer/TherapistProfile'
import { CustomerStore, useStore } from './apps/customer/store'

// Each product is code-split so the customer app stays light on phones.
const TherapistApp = lazy(() => import('./apps/therapist/TherapistApp'))
const AdminApp = lazy(() => import('./apps/admin/AdminApp'))
const SiteApp = lazy(() => import('./apps/site/SiteApp'))

/** Pressing Esc twice quickly leaves the customer app (safety feature). */
function useDoubleEscExit() {
  const last = useRef(0)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const now = Date.now()
      if (now - last.current < 600) window.location.replace('https://www.google.com/search?q=weather+today')
      last.current = now
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

function CustomerRoot() {
  useDoubleEscExit()
  return (
    <CustomerStore>
      <Outlet />
    </CustomerStore>
  )
}

function RequireOnboarded() {
  const { profile } = useStore()
  return profile.onboarded ? <Outlet /> : <Navigate to="/app/welcome" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Hub />} />
      <Route path="/app" element={<CustomerRoot />}>
        <Route element={<OnboardingLayout />}>
          <Route path="welcome" element={<Welcome />} />
          <Route path="about-you" element={<AboutYou />} />
          <Route path="intake" element={<Intake />} />
        </Route>
        <Route element={<RequireOnboarded />}>
          <Route path="session/:id" element={<SessionRoom />} />
          <Route element={<CustomerLayout />}>
            <Route index element={<Home />} />
            <Route path="matches" element={<Matches />} />
            <Route path="therapist/:id" element={<TherapistProfile />} />
            <Route path="book/:id" element={<Book />} />
            <Route path="confirmed/:id" element={<Confirmed />} />
            <Route path="sessions" element={<Sessions />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>
      </Route>
      <Route path="/therapist/*" element={<Suspense fallback={null}><TherapistApp /></Suspense>} />
      <Route path="/admin/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
      <Route path="/site/*" element={<Suspense fallback={null}><SiteApp /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
