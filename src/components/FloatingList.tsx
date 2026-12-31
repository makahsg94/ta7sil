import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useScrollTuck } from '../lib/useScrollTuck'

export type RailItem = { id: string; label: string }

/** A contents list that stays with the reader without ever covering the text:
    collapsed by default behind a small tab, opened into its own column (or inline
    block on narrow screens), and the choice is remembered per person. */
export function FloatingList({
  title,
  items,
  onPick,
  activeId,
  storageKey,
  sheetOnPhone = false,
}: {
  title: string
  items: RailItem[]
  onPick?: (item: RailItem) => void
  activeId?: string
  storageKey: string
  /** على الموبايل بتفتح كشيت فوق الصفحة بدل ما تتحشر تحت المقال */
  sheetOnPhone?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState(false)
  const tucked = useScrollTuck()

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px)')
    const sync = () => setPhone(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    try {
      setOpen(localStorage.getItem(storageKey) === '1')
    } catch {
      /* storage blocked: starts closed */
    }
  }, [storageKey])

  const remember = (value: boolean) => {
    setOpen(value)
    try {
      localStorage.setItem(storageKey, value ? '1' : '0')
    } catch {
      /* ignore */
    }
  }

  if (!items.length) return null

  if (!open) {
    return (
      createPortal(
      <button
        type="button"
        className={`rail-tab ${tucked ? 'is-tucked' : ''}`}
        onClick={() => remember(true)}
        aria-expanded={false}
        aria-label={title}
        title={title}
      >
        <span className="rail-tab-icon" aria-hidden="true">≡</span>
        <span className="sr-only">{title}</span>
      </button>,
      document.body,
      )
    )
  }

  const rail = (
    <div className="rail">
      <div className="rail-head">
        <span>{title}</span>
        <button type="button" className="rail-close" onClick={() => remember(false)} aria-label="إغلاق القائمة">
          ×
        </button>
      </div>
      <nav className="rail-nav">
        {items.map((item, index) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={activeId === item.id ? 'active' : ''}
            onClick={(event) => {
              event.preventDefault()
              onPick?.(item)
            }}
          >
            <span className="num">{index + 1}</span>
            <span title={item.label}>{item.label}</span>
          </a>
        ))}
      </nav>
    </div>
  )

  if (sheetOnPhone && phone) {
    return createPortal(
      <div className="rail-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="rail-sheet-scrim" aria-label="إغلاق القائمة" onClick={() => remember(false)} />
        {rail}
      </div>,
      document.body,
    )
  }

  return rail
}
