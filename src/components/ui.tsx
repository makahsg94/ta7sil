import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { isDown, subscribeMaintenance } from '../lib/maintenance'

/* --------------------------------------------------------------- icons */
const PATHS: Record<string, string> = {
  dashboard: 'M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5V5.5',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
  exam: 'M7 3h10a1 1 0 0 1 1 1v16l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1zM9 8h6M9 12h4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5 21 21',
  settings: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  users: 'M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM17 4.2a3.5 3.5 0 0 1 0 6.6M21 20v-1.5a4 4 0 0 0-3-3.8',
  plus: 'M12 5v14M5 12h14',
  check: 'M4.5 12.5 9.5 17.5 20 6.5',
  x: 'M6 6l12 12M18 6 6 18',
  chevron: 'M9 5l7 7-7 7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.5l3.5 2',
  alert: 'M12 3 2 20h20L12 3zM12 9v5M12 17h.01',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  edit: 'M4 20h4l10-10-4-4L4 16zM14 6l4 4',
  logout: 'M15 17l5-5-5-5M20 12H9M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  layers: 'M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  play: 'M8 5l11 7-11 7z',
  download: 'M12 4v10M8 11l4 4 4-4M5 20h14',
  flag: 'M5 21V4h9l-1 3h6l-1.5 4L18 15h-6l-1-3H5',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  bookmark: 'M7 4h10a1 1 0 0 1 1 1v16l-6-4-6 4V5a1 1 0 0 1 1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  inbox: 'M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 13h4l1.5 3h5L16 13h4M4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  arrow: 'M20 12H4M10 6l-6 6 6 6',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  volume: 'M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12',
  moon: 'M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z',
  lock: 'M6 10V7a6 6 0 0 1 12 0v3M5 10h14v10H5zM12 14v2',
}

export function Icon({ name, className, size = 18 }: { name: keyof typeof PATHS | string; className?: string; size?: number }) {
  const path = PATHS[name] || PATHS.grid
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ flex: '0 0 auto', alignSelf: 'center' }}
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

/* --------------------------------------------------------------- toasts */
type Toast = { id: number; message: string; tone: 'ok' | 'error' }
const ToastCtx = createContext<{ push: (message: string, tone?: 'ok' | 'error') => void } | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((prev) => [...prev, { id, message, tone }])
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3600)
  }, [])
  const value = useMemo(() => ({ push }), [push])
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.tone === 'error' ? 'error' : ''}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastCtx)
  return ctx?.push || (() => {})
}

/* ------------------------------------------------------- صيانة الموقع */
export function MaintenanceBar() {
  const [down, setDown] = useState(isDown())
  useEffect(() => subscribeMaintenance(setDown), [])
  useEffect(() => {
    if (!down) return
    const check = () => {
      api.get('/setup/status').catch(() => undefined)
    }
    const timer = setInterval(check, 20000)
    return () => clearInterval(timer)
  }, [down])
  if (!down) return null
  return (
    <div className="maintenance-bar" role="status" aria-live="polite">
      <strong>الموقع تحت صيانة</strong>
      <span>المنصة هترجع ٢:٠٠ ص بكرة (٢٩ ديسمبر). بياناتك وحسابك سليمين — مفيش حاجة اتضاعت.</span>
      <span className="maintenance-hint">الصفحة هتشتغل لوحدها أول ما الصيانة تخلص.</span>
    </div>
  )
}

/* --------------------------------------------------------------- basics */
export function Loading({ label = 'جارٍ التحميل…' }: { label?: string }) {
  return (
    <div className="loading">
      <span className="row" style={{ gap: 10 }}>
        <span className="spinner dark" />
        {label}
      </span>
    </div>
  )
}

export function Field({ label, hint, children, htmlFor }: { label?: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

export function EmptyState({ title, text, action, icon = 'inbox' }: { title: string; text?: string; action?: React.ReactNode; icon?: string }) {
  return (
    <div className="empty">
      <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d={PATHS[icon] || PATHS.inbox} />
      </svg>
      <div className="empty-title">{title}</div>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  )
}

export function SectionHead({ title, meta, link }: { title: React.ReactNode; meta?: React.ReactNode; link?: React.ReactNode }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {meta && <span className="meta">{meta}</span>}
      {link && <span className="link">{link}</span>}
    </div>
  )
}

export function Badge({ children, tone = '' }: { children: React.ReactNode; tone?: 'accent' | 'ok' | 'warn' | 'danger' | '' }) {
  return <span className={`badge ${tone ? `badge-${tone}` : ''}`}>{children}</span>
}

export function Progress({ value, tone }: { value: number; tone?: 'warn' | 'danger' }) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div className={`bar ${tone || ''}`} role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${clamped}%` }} />
    </div>
  )
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  wide,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="btn btn-quiet btn-sm close" onClick={onClose} aria-label="إغلاق">
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null
  return <div className="error-text" style={{ marginBottom: 12 }}>{children}</div>
}
