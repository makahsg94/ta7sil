import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthProvider, isStaff, useAuth } from './lib/session'
import { ToastProvider, Loading, MaintenanceBar } from './components/ui'
import { Splash } from './components/Splash'
import { AppShell } from './components/AppShell'
import { AdminShell } from './components/AdminShell'
import { ForgotPage, LoginPage, RegisterPage, SetupPage } from './pages/AuthPages'
import { DashboardPage } from './pages/Dashboard'
import { SubjectDetailPage, SubjectsPage } from './pages/Subjects'
import { SubjectRevisionPage } from './pages/SubjectRevision'
import { StudyExamPage, StudyPage, StudyReviewPage } from './pages/Study'
import { WhiteboardPage } from './pages/Whiteboard'
import { SummariesPage, SubjectSummaryPage } from './pages/Summaries'
import { RoomPage, RoomsPage } from './pages/Rooms'
import { AssistantPage } from './pages/Assistant'
import { ProfilePage, ResourcesPage, SearchPage } from './pages/MiscPages'
import { NotificationsPage } from './pages/Notifications'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ExamIntroPage, ExamsPage } from './pages/Exams'
import { TakeExamPage } from './pages/TakeExam'
import { AttemptReviewPage } from './pages/AttemptReview'
import { AnalyticsPage } from './pages/Analytics'
import { LeaderboardPage } from './pages/Leaderboard'
import { ChapterPage } from './pages/Chapter'
import { AdminOverviewPage, AdminSubjectsPage, AdminSubjectWorkspacePage } from './pages/admin/AdminCore'
import { AdminExamEditorPage, AdminExamsPage, AdminQuestionsPage } from './pages/admin/AdminContent'
import { AdminAnnouncementsPage, AdminResultDetailPage, AdminResultsPage, AdminUsersPage } from './pages/admin/AdminOps'
import { AdminAuditPage, AdminSupervisorsPage } from './pages/admin/AdminSecurity'
import { AdminSupportPage } from './pages/admin/AdminSupport'
import { HelpPage } from './pages/Help'

function ScrollTop() {
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  return null
}

function Protected({ children, staff }: { children: React.ReactNode; staff?: boolean }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (staff && !isStaff(user.role)) return <Navigate to="/dashboard" replace />
  return <AppShell>{children}</AppShell>
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  if (!isStaff(user.role)) return <NoAdminAccess />
  return <AdminShell>{children}</AdminShell>
}

function LoginRedirect() {
  const [params] = useSearchParams()
  const raw = params.get('next') || ''
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/dashboard'
  return <Navigate to={next} replace />
}

function NoAdminAccess() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="auth-wrap" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth-card" style={{ maxWidth: 460, margin: '0 auto' }}>
        <div className="brand" style={{ marginBottom: 18 }}>
          <span className="brand-mark">ت</span>
          <span className="brand-text">
            <span className="brand-name">تحصيل</span>
            <span className="brand-sub">TAHSIL</span>
          </span>
        </div>
        <h1 style={{ fontSize: 19, margin: '0 0 6px' }}>لوحة التحكم للمشرفين فقط</h1>
        <p className="small muted" style={{ lineHeight: 1.8 }}>
          الحساب الحالي ({user?.name}) حساب طالب، ومش من حقه يدخل لوحة التحكم. لو انت مشرف ادخل بحساب المشرف بتاعك.
        </p>
        <div className="row" style={{ gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <button className="btn" type="button" onClick={() => navigate('/dashboard')}>
            رجوع لتطبيق الطالب
          </button>
          <button
            className="btn btn-quiet"
            type="button"
            onClick={async () => {
              await logout()
              navigate('/login?next=%2Fadmin')
            }}
          >
            الدخول بحساب تاني
          </button>
        </div>
      </div>
    </div>
  )
}

function Shell() {
  const { user, loading, needsSetup } = useAuth()
  const location = useLocation()

  if (loading)
    return (
      <>
        <Splash done={false} />
        <span className="sr-only">جارٍ تحميل المنصة…</span>
      </>
    )

  if (needsSetup && location.pathname !== '/setup') {
    return (
      <Routes>
        <Route path="*" element={<SetupPage />} />
      </Routes>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot" element={<ForgotPage />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="*" element={<Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />} />
      </Routes>
    )
  }

  return (
    <ErrorBoundary>
    <Routes>
      <Route path="/login" element={<LoginRedirect />} />
      <Route path="/register" element={<Navigate to="/dashboard" replace />} />
      <Route path="/setup" element={<Navigate to="/dashboard" replace />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/subjects" element={<Protected><SubjectsPage /></Protected>} />
      <Route path="/subjects/:id" element={<Protected><SubjectDetailPage /></Protected>} />
      <Route path="/subjects/:id/revision" element={<Protected><SubjectRevisionPage /></Protected>} />
      <Route path="/subjects/:id/study" element={<Protected><StudyPage /></Protected>} />
      <Route path="/subjects/:id/study/review" element={<Protected><StudyReviewPage /></Protected>} />
      <Route path="/subjects/:id/study/exam/:model" element={<Protected><StudyExamPage /></Protected>} />
      <Route path="/chapters/:id/board" element={<Protected><WhiteboardPage /></Protected>} />
      <Route path="/subjects/:subjectId/chapters/:chapterId" element={<Protected><ChapterPage /></Protected>} />
      <Route path="/resources" element={<Protected><ResourcesPage /></Protected>} />
      <Route path="/assistant" element={<Protected><AssistantPage /></Protected>} />
      <Route path="/rooms" element={<Protected><RoomsPage /></Protected>} />
      <Route path="/rooms/:id" element={<Protected><RoomPage /></Protected>} />
      <Route path="/summaries" element={<Protected><SummariesPage /></Protected>} />
      <Route path="/summaries/:id" element={<Protected><SubjectSummaryPage /></Protected>} />
      <Route path="/exams" element={<Protected><ExamsPage /></Protected>} />
      <Route path="/exams/:id" element={<Protected><ExamIntroPage /></Protected>} />
      <Route path="/attempts/:id" element={<Protected><TakeExamPage /></Protected>} />
      <Route path="/attempts/:id/review" element={<Protected><AttemptReviewPage /></Protected>} />
      <Route path="/analytics" element={<Protected><AnalyticsPage /></Protected>} />
      <Route path="/leaderboard" element={<Protected><LeaderboardPage /></Protected>} />
      <Route path="/search" element={<Protected><SearchPage /></Protected>} />
      <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
      <Route path="/notifications" element={<Protected><NotificationsPage /></Protected>} />
      <Route path="/help" element={<Protected><HelpPage /></Protected>} />
      <Route path="/admin" element={<AdminOnly><AdminOverviewPage /></AdminOnly>} />
      <Route path="/admin/subjects" element={<AdminOnly><AdminSubjectsPage /></AdminOnly>} />
      <Route path="/admin/subjects/:id" element={<AdminOnly><AdminSubjectWorkspacePage /></AdminOnly>} />
      <Route path="/admin/questions" element={<AdminOnly><AdminQuestionsPage /></AdminOnly>} />
      <Route path="/admin/exams" element={<AdminOnly><AdminExamsPage /></AdminOnly>} />
      <Route path="/admin/exams/:id" element={<AdminOnly><AdminExamEditorPage /></AdminOnly>} />
      <Route path="/admin/results" element={<AdminOnly><AdminResultsPage /></AdminOnly>} />
      <Route path="/admin/supervisors" element={<AdminOnly><AdminSupervisorsPage /></AdminOnly>} />
      <Route path="/admin/audit" element={<AdminOnly><AdminAuditPage /></AdminOnly>} />
      <Route path="/admin/results/:id" element={<AdminOnly><AdminResultDetailPage /></AdminOnly>} />
      <Route path="/admin/users" element={<AdminOnly><AdminUsersPage /></AdminOnly>} />
      <Route path="/admin/announcements" element={<AdminOnly><AdminAnnouncementsPage /></AdminOnly>} />
      <Route path="/admin/support" element={<AdminOnly><AdminSupportPage /></AdminOnly>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
    </ErrorBoundary>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <MaintenanceBar />
        <ScrollTop />
        <Shell />
      </ToastProvider>
    </AuthProvider>
  )
}
