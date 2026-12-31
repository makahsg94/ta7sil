import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthProvider, isStaff, useAuth } from './lib/session'
import { ToastProvider, Loading, MaintenanceBar } from './components/ui'
import { Splash } from './components/Splash'
import { AppShell } from './components/AppShell'
import { AdminShell } from './components/AdminShell'
import { ForgotPage, LoginPage, RegisterPage, SetupPage } from './pages/AuthPages'
import { ErrorBoundary } from './components/ErrorBoundary'

/* كل صفحة بتتحمّل أول ما تفتح بس. قبل كده كان كل كود المنصة (كل الصفحات
   ولوحة الإدارة) بينزل على الموبايل قبل ما الطالب يشوف أي حاجة. */
const lazyPage = <T extends Record<string, any>>(loader: () => Promise<T>, name: keyof T) =>
  lazy(() => loader().then((m) => ({ default: m[name] as any })))

const DashboardPage = lazyPage(() => import('./pages/Dashboard'), 'DashboardPage')
const SubjectsPage = lazyPage(() => import('./pages/Subjects'), 'SubjectsPage')
const SubjectDetailPage = lazyPage(() => import('./pages/Subjects'), 'SubjectDetailPage')
const SubjectRevisionPage = lazyPage(() => import('./pages/SubjectRevision'), 'SubjectRevisionPage')
const StudyPage = lazyPage(() => import('./pages/Study'), 'StudyPage')
const StudyReviewPage = lazyPage(() => import('./pages/Study'), 'StudyReviewPage')
const StudyEssaysPage = lazyPage(() => import('./pages/Study'), 'StudyEssaysPage')
const StudyExamPage = lazyPage(() => import('./pages/Study'), 'StudyExamPage')
const WhiteboardPage = lazyPage(() => import('./pages/Whiteboard'), 'WhiteboardPage')
const StudioPage = lazyPage(() => import('./pages/Studio'), 'StudioPage')
const SummariesPage = lazyPage(() => import('./pages/Summaries'), 'SummariesPage')
const SubjectSummaryPage = lazyPage(() => import('./pages/Summaries'), 'SubjectSummaryPage')
const RoomsPage = lazyPage(() => import('./pages/Rooms'), 'RoomsPage')
const RoomPage = lazyPage(() => import('./pages/Rooms'), 'RoomPage')
const AssistantPage = lazyPage(() => import('./pages/Assistant'), 'AssistantPage')
const ProfilePage = lazyPage(() => import('./pages/MiscPages'), 'ProfilePage')
const ResourcesPage = lazyPage(() => import('./pages/MiscPages'), 'ResourcesPage')
const SearchPage = lazyPage(() => import('./pages/MiscPages'), 'SearchPage')
const NotificationsPage = lazyPage(() => import('./pages/Notifications'), 'NotificationsPage')
const ExamsPage = lazyPage(() => import('./pages/Exams'), 'ExamsPage')
const ExamIntroPage = lazyPage(() => import('./pages/Exams'), 'ExamIntroPage')
const TakeExamPage = lazyPage(() => import('./pages/TakeExam'), 'TakeExamPage')
const AttemptReviewPage = lazyPage(() => import('./pages/AttemptReview'), 'AttemptReviewPage')
const AnalyticsPage = lazyPage(() => import('./pages/Analytics'), 'AnalyticsPage')
const LeaderboardPage = lazyPage(() => import('./pages/Leaderboard'), 'LeaderboardPage')
const ChapterPage = lazyPage(() => import('./pages/Chapter'), 'ChapterPage')
const AdminOverviewPage = lazyPage(() => import('./pages/admin/AdminCore'), 'AdminOverviewPage')
const AdminSubjectsPage = lazyPage(() => import('./pages/admin/AdminCore'), 'AdminSubjectsPage')
const AdminSubjectWorkspacePage = lazyPage(() => import('./pages/admin/AdminCore'), 'AdminSubjectWorkspacePage')
const AdminQuestionsPage = lazyPage(() => import('./pages/admin/AdminContent'), 'AdminQuestionsPage')
const AdminExamsPage = lazyPage(() => import('./pages/admin/AdminContent'), 'AdminExamsPage')
const AdminExamEditorPage = lazyPage(() => import('./pages/admin/AdminContent'), 'AdminExamEditorPage')
const AdminResultsPage = lazyPage(() => import('./pages/admin/AdminOps'), 'AdminResultsPage')
const AdminResultDetailPage = lazyPage(() => import('./pages/admin/AdminOps'), 'AdminResultDetailPage')
const AdminUsersPage = lazyPage(() => import('./pages/admin/AdminOps'), 'AdminUsersPage')
const AdminAnnouncementsPage = lazyPage(() => import('./pages/admin/AdminOps'), 'AdminAnnouncementsPage')
const AdminSupervisorsPage = lazyPage(() => import('./pages/admin/AdminSecurity'), 'AdminSupervisorsPage')
const AdminAuditPage = lazyPage(() => import('./pages/admin/AdminSecurity'), 'AdminAuditPage')
const AdminSupportPage = lazyPage(() => import('./pages/admin/AdminSupport'), 'AdminSupportPage')
const HelpPage = lazyPage(() => import('./pages/Help'), 'HelpPage')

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
    <Suspense fallback={<Loading />}>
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
      <Route path="/subjects/:id/study/essays" element={<Protected><StudyEssaysPage /></Protected>} />
      <Route path="/subjects/:id/study/exam/:model" element={<Protected><StudyExamPage /></Protected>} />
      <Route path="/chapters/:id/board" element={<Protected><WhiteboardPage /></Protected>} />
      <Route path="/subjects/:subjectId/chapters/:chapterId" element={<Protected><ChapterPage /></Protected>} />
      <Route path="/resources" element={<Protected><ResourcesPage /></Protected>} />
      <Route path="/assistant" element={<Protected><AssistantPage /></Protected>} />
      <Route path="/rooms" element={<Protected><RoomsPage /></Protected>} />
      <Route path="/rooms/:id" element={<Protected><RoomPage /></Protected>} />
      <Route path="/summaries" element={<Protected><SummariesPage /></Protected>} />
      <Route path="/summaries/:id" element={<Protected><SubjectSummaryPage /></Protected>} />
      <Route path="/studio/:subjectId" element={<Protected><StudioPage /></Protected>} />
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
    </Suspense>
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
