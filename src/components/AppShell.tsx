import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from './ui'
import { isAdmin, isStaff, useAuth } from '../lib/session'
import { ROLES } from '../lib/format'
import { api } from '../lib/api'
import { useTheme } from '../lib/theme'
import { useInstallPrompt, useOnline } from '../lib/offline'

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

function navFor(role?: string) {
  if (!isStaff(role)) return studentNav
  const adminItems: Item[] = []
  if (isAdmin(role)) adminItems.push({ to: '/admin/users', label: 'الطلاب والحسابات', icon: 'users' })
  adminItems.push({ to: '/admin/announcements', label: 'الإعلانات', icon: 'flag' })
  return [...studentNav, ...staffNav, { label: 'النظام', items: adminItems }]
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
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

  useEffect(() => {
    if (!user) return
    let alive = true
    const load = () => {
      api
        .get<{ unread: number }>('/notifications/count')
        .then((res) => {
          if (alive) setUnread(res.unread)
        })
        .catch(() => undefined)
    }
    load()
    const timer = setInterval(load, 60000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [user, location.pathname])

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
        <nav className="nav" aria-label="التنقل الرئيسي">
          {groups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link ${isActive || (item.to !== '/dashboard' && item.to !== '/admin' && location.pathname.startsWith(item.to)) ? 'active' : ''}`}
                >
                  <Icon name={item.icon} />
                  {item.label}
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
            تسجيل الخروج
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button type="button" className="btn btn-quiet btn-sm menu-btn" onClick={() => setOpen(true)} aria-label="القائمة">
            <Icon name="menu" />
          </button>
          <span className="topbar-title">{current?.label || 'المنصة'}</span>
          {install.canInstall && (
            <button type="button" className="btn btn-quiet btn-sm install-btn" onClick={() => install.install()}>
              <Icon name="download" />
              ثبّت المنصة
            </button>
          )}
          {isStaff(user?.role) && (
            <Link to="/admin" className="btn btn-quiet btn-sm admin-back-btn">
              <Icon name="grid" />
              لوحة التحكم
            </Link>
          )}
          <Link to="/notifications" className="icon-btn notif-btn" aria-label="الإشعارات" title="الإشعارات">
            <Icon name="flag" />
            {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
          </Link>
          <button
            type="button"
            className="icon-btn theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الليلي'}
            title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}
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
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في المنصة…" aria-label="بحث" />
          </form>
        </header>
        {!online && (
          <div className="offline-bar" role="status">
            مفيش إنترنت — المحتوى المحفوظ للاستخدام أوفلاين شغال، أما الامتحانات وتسجيل الدخول فمحتاجين اتصال.
          </div>
        )}
        <main className="content">{children}</main>
      </div>
    </div>
  )
}
