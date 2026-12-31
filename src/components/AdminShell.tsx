import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Icon } from './ui'
import { can, isOwner, useAuth } from '../lib/session'
import { useTheme } from '../lib/theme'

type Item = { to: string; label: string; icon: string; end?: boolean; perm?: string; owner?: boolean }

const groups: { label: string; items: Item[] }[] = [
  {
    label: 'لوحة التحكم',
    items: [
      { to: '/admin', label: 'نظرة عامة', icon: 'grid', end: true },
      { to: '/admin/subjects', label: 'المواد والمحتوى', icon: 'layers', perm: 'content' },
      { to: '/admin/questions', label: 'بنك الأسئلة', icon: 'target', perm: 'questions' },
      { to: '/admin/exams', label: 'الامتحانات', icon: 'exam', perm: 'exams' },
    ],
  },
  {
    label: 'المتابعة',
    items: [
      { to: '/admin/results', label: 'النتائج والتصحيح', icon: 'chart', perm: 'results' },
      { to: '/admin/users', label: 'الطلاب والحسابات', icon: 'users', perm: 'students' },
      { to: '/admin/announcements', label: 'الإعلانات', icon: 'flag', perm: 'announcements' },
      { to: '/admin/support', label: 'المساعدة والرسائل', icon: 'inbox' },
    ],
  },
  {
    label: 'إدارة المنصة',
    items: [
      { to: '/admin/supervisors', label: 'المشرفون والصلاحيات', icon: 'users', owner: true },
      { to: '/admin/audit', label: 'سجل العمليات', icon: 'clock', owner: true },
    ],
  },
]

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const [theme, toggleTheme] = useTheme()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  const visible = useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => (item.owner ? isOwner(user) : !item.perm || can(user, item.perm))),
        }))
        .filter((group) => group.items.length > 0),
    [user],
  )

  const current = useMemo(() => {
    for (const group of visible) {
      for (const item of group.items) {
        if (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)) return item
      }
    }
    return null
  }, [visible, location.pathname])

  return (
    <div className="shell admin-shell">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="admin-brand">
          <img className="brand-mark" src="/icons/logo-mark.png" alt="تحصيل" />
          <span className="brand-text">
            <strong>لوحة التحكم</strong>
            <small>TAHSIL Admin</small>
          </span>
        </div>

        <nav className="nav">
          {visible.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <Link to="/dashboard" className="nav-item">
            <Icon name="arrow" />
            <span>رجوع لتطبيق الطالب</span>
          </Link>
          <Link to="/dashboard" className="nav-item nav-item-alt">
            <Icon name="book" />
            <span>عرض كطالب</span>
          </Link>
          <button type="button" className="nav-item" onClick={() => void logout()}>
            <Icon name="logout" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={() => setOpen((v) => !v)} aria-label="القائمة" title="القائمة">
            <img className="menu-mark" src="/icons/logo-mark.png" alt="" />
          </button>
          <div className="topbar-title">{current?.label || 'لوحة التحكم'}</div>
          <button
            type="button"
            className="icon-btn theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الليلي'}
            title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <div className="topbar-user">
            <span className="avatar">{(user?.name || '؟').trim().slice(0, 1)}</span>
            <span className="topbar-user-text">
              <strong>{user?.name}</strong>
              <small>{isOwner(user) ? 'المالك' : 'مشرف'}</small>
            </span>
          </div>
        </header>
        <div className="page">{children}</div>
      </main>
    </div>
  )
}
