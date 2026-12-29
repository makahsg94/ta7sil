import { useEffect, useState } from 'react'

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
}: {
  title: string
  items: RailItem[]
  onPick?: (item: RailItem) => void
  activeId?: string
  storageKey: string
}) {
  const [open, setOpen] = useState(false)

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
      <button type="button" className="rail-tab" onClick={() => remember(true)} aria-expanded={false}>
        <span className="rail-tab-icon" aria-hidden="true">≡</span>
        {title}
      </button>
    )
  }

  return (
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
}
