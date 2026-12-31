import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { OfflineBar } from './OfflineBar'
import { syncPendingAttempts } from '../lib/sync'
import { offlineAttempts } from '../lib/offline'
import { Icon } from './ui'
import { isAdmin, isStaff, useAuth } from '../lib/session'
import { ROLES } from '../lib/format'
import { api } from '../lib/api'
import { useTheme } from '../lib/theme'
import { useInstallPrompt, useOnline } from '../lib/offline'
import { useT } from '../i18n'
import type { Dict } from '../i18n/ar'

type Item = { to: string; label: string; icon: string; end?: boolean }

const studentNav: { label: string; items: Item[] }[] = [
  {
    label: 'الدراسة',
    items: [
      { to: '/dashboard', label: 'الرئيسية', icon: 'dashboard' },
      { to: '/subjects', label: 'المواد', icon: 'book' },
      { to: '/resources', label: 'الملخصات والملفات', icon: 'file' },
      { to: '/rooms', label: 'غرف الدراسة', icon: 'users' },
      { to: '/assistant', label: 'المساعد', icon: 'target' },
      { to: '/exams', label: 'الامتحانات', icon: 'exam' },
    ],
  },
  {
    label: 'المتابعة',
    items: [
      { to: '/analytics', label: 'أدائي', icon: 'chart' },
      { to: '/leaderboard', label: 'المتصدرون', icon: 'flag' },
      { to: '/search', label: 'بحث', icon: 'search' },
      { to: '/profile', label: 'حسابي', icon: 'settings' },
      { to: '/help', label: 'المساعدة', icon: 'inbox' },
    ],
  },
]

const staffNav: { label: string; items: Item[] }[] = [
  {
    label: 'الإدارة',
    items: [
      { to: '/admin', label: 'نظرة عامة', icon: 'grid', end: true },
      { to: '/admin/subjects', label: 'المواد والمحتوى', icon: 'layers' },
      { to: '/admin/questions', label: 'بنك الأسئلة', icon: 'target' },
      { to: '/admin/exams', label: 'الامتحانات', icon: 'exam' },
      { to: '/admin/results', label: 'النتائج والتصحيح', icon: 'chart' },
    ],
  },
]

/* ربط نصوص التنقل بمفاتيح الترجمة، من غير ما نلمس تعريفات القوائم نفسها. */
const NAV_KEY: Record<string, keyof Dict> = {
  الرئيسية: 'nav.dashboard',
  المواد: 'nav.subjects',
  'الملخصات والملفات': 'nav.resources',
  'غرف الدراسة': 'nav.rooms',
  المساعد: 'nav.assistant',
  الامتحانات: 'nav.exams',
  أدائي: 'nav.analytics',
  المتصدرون: 'nav.leaderboard',
  بحث: 'nav.search',
  حسابي: 'nav.profile',
  المساعدة: 'nav.help',
}

function navFor(role?: string) {
  if (!isStaff(role)) return studentNav
  const adminItems: Item[] = []
  if (isAdmin(role)) adminItems.push({ to: '/admin/users', label: 'الطلاب والحسابات', icon: 'users' })
  adminItems.push({ to: '/admin/announcements', label: 'الإعلانات', icon: 'flag' })
  return [...studentNav, ...staffNav, { label: 'النظام', items: adminItems }]
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, unread: unreadFromSession } = useAuth()
  const { t } = useT()
  const tr = (label: string) => {
    const key = NAV_KEY[label]
    return key ? t(key) : label
  }
  const [theme, toggleTheme] = useTheme()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [unread, setUnread] = useState(0)
  const online = useOnline()
  const install = useInstallPrompt()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  /* الرقم بييجي مع الـbootstrap، فالتحميل الأول مابيعملش نداء تاني.
     بعد كده تحديث كل دقيقة، وبيتوقف لو الصفحة اتقفلت. */
  useEffect(() => {
    setUnread(unreadFromSession)
  }, [unreadFromSession])

  useEffect(() => {
    if (!user?.id) return
    let alive = true
    const timer = setInterval(() => {
      api
        .get<{ unread: number }>('/notifications/count')
        .then((res) => {
          if (alive) setUnread(res.unread)
        })
        .catch(() => undefined)
    }, 60000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [user?.id])

  const groups = useMemo(() => navFor(user?.role), [user?.role])

  const current = useMemo(() => {
    for (const group of groups) {
      for (const item of group.items) {
        if (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)) return item
      }
    }
    return null
  }, [groups, location.pathname])

  const initials = (user?.name || '؟').trim().slice(0, 1)

  return (
    <div className="shell">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link to="/dashboard" className="brand">
          <img className="brand-mark" src="/icons/logo-mark.png" alt="تحصيل" />
          <span className="brand-text">
            <span className="brand-name">تحصيل</span>
            <span className="brand-sub">TAHSIL</span>
          </span>
        </Link>
        <nav className="nav" aria-label={t('nav.main')}>
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{tr(group.label)}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link ${isActive || (item.to !== '/dashboard' && item.to !== '/admin' && location.pathname.startsWith(item.to)) ? 'active' : ''}`}
                >
                  <Icon name={item.icon} />
                  {tr(item.label)}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Link to="/profile" className="user-chip">
            <span className="avatar">{user?.photo ? <img src={user.photo} alt="" /> : initials}</span>
            <span className="user-chip-text">
              <span className="user-chip-name">{user?.name}</span>
              <span className="user-chip-role">{ROLES[user?.role || 'student'] || 'طالب'}</span>
            </span>
          </Link>
          <button
            type="button"
            className="btn btn-quiet btn-sm btn-block"
            style={{ justifyContent: 'flex-start', marginTop: 4 }}
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
          >
            <Icon name="logout" />
            {t('action.logout')}
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button type="button" className="btn btn-quiet btn-sm menu-btn" onClick={() => setOpen(true)} aria-label={t('action.menu')} title={t('action.menu')}>
            <img className="menu-mark" src="/icons/logo-mark-alpha.png" alt="تحصيل" />
          </button>
          <span className="topbar-title">
            {location.pathname.startsWith('/notifications') ? t('notif.title') : current ? tr(current.label) : t('platform')}
          </span>
          {install.canInstall && (
            <button type="button" className="btn btn-quiet btn-sm install-btn" onClick={() => install.install()}>
              <Icon name="download" />
              {t('action.install')}
            </button>
          )}
          {isStaff(user?.role) && (
            <Link to="/admin" className="btn btn-quiet btn-sm admin-back-btn">
              <Icon name="grid" />
              لوحة التحكم
            </Link>
          )}
          <Link to="/notifications" className="icon-btn notif-btn" aria-label={t('notif.title')} title={t('notif.title')}>
            <Icon name="flag" />
            {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
          </Link>
          <button
            type="button"
            className="icon-btn theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}
            title={theme === 'dark' ? t('theme.light') : t('theme.dark')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <form
            className="topbar-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              if (query.trim().length >= 2) navigate(`/search?q=${encodeURIComponent(query.trim())}`)
            }}
          >
            <Icon name="search" className="" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('action.search')} aria-label={t('action.search')} />
          </form>
        </header>
        <SyncRunner />
        {!online && (
          <div className="offline-bar" role="status">
            مفيش إنترنت — المحتوى المحفوظ للاستخدام أوفلاين شغال، أما الامتحانات وتسجيل الدخول فمحتاجين اتصال.
          </div>
        )}
        {online && <PendingSync />}
        <main className="content">{children}</main>
      </div>
    </div>
  )
}


/* بيشغّل المزامنة أول ما الصفحة تفتح وأول ما النت يرجع */
function SyncRunner() {
  useEffect(() => {
    void syncPendingAttempts()
    const onOnline = () => void syncPendingAttempts()
    window.addEventListener('online', onOnline)
    const timer = window.setInterval(() => void syncPendingAttempts(), 60000)
    return () => {
      window.removeEventListener('online', onOnline)
      window.clearInterval(timer)
    }
  }, [])
  return null
}


/* «مستني المزامنة»: بيقول للطالب كام محاولة على الجهاز لسه ما اترفعتش */
function PendingSync() {
  const [rows, setRows] = useState<{ id: string; examTitle: string; state: string; error?: string }[]>([])
  useEffect(() => {
    const load = async () => {
      const all = await offlineAttempts.list()
      setRows(all.filter((a) => a.state !== 'draft').map((a) => ({ id: a.id, examTitle: a.examTitle, state: a.state, error: a.error })))
    }
    void load()
    const timer = window.setInterval(() => void load(), 5000)
    return () => window.clearInterval(timer)
  }, [])
  if (!rows.length) return null
  return (
    <div className="offline-bar syncing" role="status" aria-live="polite">
      <span className="offline-dot" aria-hidden="true" />
      <span>
        مستني المزامنة: {rows.length} محاولة
        {rows.some((r) => r.state === 'failed') ? ' — واحدة أو أكتر اترفضت وهنحاول تاني.' : ' — بترفع دلوقتي.'}
      </span>
    </div>
  )
}
