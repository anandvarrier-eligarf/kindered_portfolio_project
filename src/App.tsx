import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Hub } from './apps/hub/Hub'
import { AfterSession } from './apps/customer/AfterSession'
import { Book } from './apps/customer/Book'
import { CheckInFlow, CheckInResult, CheckIns } from './apps/customer/CheckIns'
import { Confirmed } from './apps/customer/Confirmed'
import { ArticlePage, HomeworkDetail } from './apps/customer/Extras'
import { Home } from './apps/customer/Home'
import { Intake } from './apps/customer/Intake'
import { Journal } from './apps/customer/Journal'
import { CustomerLayout, OnboardingLayout } from './apps/customer/Layout'
import { Matches } from './apps/customer/Matches'
import { Inbox, Thread } from './apps/customer/Messages'
import { AboutYou, Welcome } from './apps/customer/Onboarding'
import { EditProfile, Profile } from './apps/customer/Profile'
import { CustomerRoot, Demo, RequireOnboarded } from './apps/customer/Root'
import { SafetyPlan } from './apps/customer/SafetyPlan'
import { SessionRoom } from './apps/customer/SessionRoom'
import { Sessions } from './apps/customer/Sessions'
import { SwitchTherapist } from './apps/customer/Switch'
import { TherapistProfile } from './apps/customer/TherapistProfile'
import { ThemeProvider } from './theme/ThemeProvider'
import './theme/themes.css'

// Each product is code-split so the customer app stays light on phones.
const TherapistApp = lazy(() => import('./apps/therapist/TherapistApp'))
const AdminApp = lazy(() => import('./apps/admin/AdminApp'))
const SiteApp = lazy(() => import('./apps/site/SiteApp'))

export default function App() {
  return (
    <ThemeProvider>
    <Routes>
      <Route path="/" element={<Hub />} />
      <Route path="/app" element={<CustomerRoot />}>
        <Route path="demo" element={<Demo />} />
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
            <Route path="sessions/:id/feedback" element={<AfterSession />} />
            <Route path="switch/:id" element={<SwitchTherapist />} />
            <Route path="messages" element={<Inbox />} />
            <Route path="messages/:tid" element={<Thread />} />
            <Route path="checkins" element={<CheckIns />} />
            <Route path="checkins/new/:kind" element={<CheckInFlow />} />
            <Route path="checkins/result/:id" element={<CheckInResult />} />
            <Route path="journal" element={<Journal />} />
            <Route path="homework/:id" element={<HomeworkDetail />} />
            <Route path="reads/:slug" element={<ArticlePage />} />
            <Route path="safety-plan" element={<SafetyPlan />} />
            <Route path="profile" element={<Profile />} />
            <Route path="profile/edit" element={<EditProfile />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Route>
        </Route>
      </Route>
      <Route path="/therapist/*" element={<Suspense fallback={null}><TherapistApp /></Suspense>} />
      <Route path="/admin/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
      <Route path="/site/*" element={<Suspense fallback={null}><SiteApp /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </ThemeProvider>
  )
}
