import type { ReactNode } from 'react'

/** بطاقة ترويسة موحّدة للصفحات: عنوان، وصف، شرائح معلومات، وإجراء أساسي. */
export function HeroCard({
  eyebrow,
  title,
  sub,
  chips,
  right,
  actions,
  footer,
}: {
  eyebrow?: string
  title: string
  sub?: string
  chips?: string[]
  right?: ReactNode
  actions?: ReactNode
  footer?: ReactNode
}) {
  return (
    <section className="hero">
      <div className="hero-body">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="hero-title">{title}</h1>
        {sub && <p className="hero-sub">{sub}</p>}
        {chips && chips.length > 0 && (
          <div className="hero-chips">
            {chips.map((chip) => (
              <span key={chip} className="hero-chip">
                {chip}
              </span>
            ))}
          </div>
        )}
        {actions && <div className="hero-actions">{actions}</div>}
      </div>
      {right && <div className="hero-side">{right}</div>}
      {footer && <div className="hero-footer">{footer}</div>}
    </section>
  )
}

/** حلقة نسبة دائرية — للأرقام اللي بيتكرر عرضها (تقدم المادة، إلخ). */
export function Ring({ percent, caption }: { percent: number; caption?: string }) {
  const p = Math.max(0, Math.min(100, Math.round(percent)))
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="ring-wrap">
      <svg viewBox="0 0 80 80" className="ring" role="img" aria-label={`${p}%`}>
        <circle cx="40" cy="40" r={r} className="ring-track" />
        <circle
          cx="40"
          cy="40"
          r={r}
          className="ring-value"
          strokeDasharray={`${(c * p) / 100} ${c}`}
          transform="rotate(-90 40 40)"
        />
      </svg>
      <div className="ring-text">
        <b className="num">{p}%</b>
        {caption && <span>{caption}</span>}
      </div>
    </div>
  )
}

/** شريط أرقام صغير جوّه الترويسة. */
export function HeroStats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="hero-stats">
      {items.map((item) => (
        <div key={item.label} className="hero-stat">
          <b className="num">{item.value}</b>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  )
}
