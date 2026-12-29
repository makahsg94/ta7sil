import { Link } from 'react-router-dom'
import { Icon } from './ui'

export type Tile = { key: string; label: string; value: string; tone: string; icon: string; hint?: string }

/** كارت الهوية: حرف الاسم، الاسم، سطر واحد عن الترم، وشريحة على الطرف. */
export function ProfileCard({
  name,
  subtitle,
  chip,
}: {
  name: string
  subtitle: string
  chip: string
}) {
  const initial = (name || 'ط').trim().charAt(0)
  return (
    <section className="dash-profile">
      <div className="dp-avatar" aria-hidden="true">
        {initial}
      </div>
      <div className="dp-body">
        <div className="dp-name">{name}</div>
        <div className="dp-sub">{subtitle}</div>
      </div>
      <span className="dp-chip">{chip}</span>
      <svg className="dp-art" viewBox="0 0 120 90" aria-hidden="true">
        <rect x="8" y="52" width="104" height="30" rx="8" fill="rgba(255,255,255,.16)" />
        <rect x="18" y="34" width="44" height="30" rx="6" fill="rgba(255,255,255,.22)" />
        <rect x="26" y="42" width="28" height="3" rx="1.5" fill="rgba(255,255,255,.55)" />
        <rect x="26" y="50" width="20" height="3" rx="1.5" fill="rgba(255,255,255,.4)" />
        <circle cx="88" cy="30" r="12" fill="rgba(255,255,255,.20)" />
        <path d="M82 30l4 4 8-9" stroke="#eaf3f0" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </section>
  )
}

/** خمس خلايا أرقام، كل واحدة بأيقونة ملوّنة — رقم حقيقي أو شرطة لما القيمة لسه صفر. */
export function StatTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <section className="dash-tiles">
      {tiles.map((tile) => (
        <div key={tile.key} className={`tile tile-${tile.tone}`}>
          <span className="tile-icon">
            <Icon name={tile.icon} size={18} />
          </span>
          <span className="tile-num num" dir="ltr">
            {tile.value}
          </span>
          <span className="tile-label">{tile.label}</span>
        </div>
      ))}
    </section>
  )
}

/** حلقة تقدّم صغيرة (دقة الإجابات مثلًا). */
export function Donut({ percent, caption }: { percent: number; caption: string }) {
  const value = Math.max(0, Math.min(100, percent))
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="donut">
      <svg viewBox="0 0 88 88" aria-hidden="true">
        <circle cx="44" cy="44" r={r} className="donut-track" />
        <circle
          cx="44"
          cy="44"
          r={r}
          className="donut-fill"
          strokeDasharray={`${(value / 100) * c} ${c}`}
          transform="rotate(-90 44 44)"
        />
      </svg>
      <div className="donut-center">
        <b className="num" dir="ltr">
          {value}%
        </b>
        <span>{caption}</span>
      </div>
    </div>
  )
}

/** رسم بياني مساحي لآخر الأيام — من بيانات حقيقية فقط. */
export function ActivityArea({ points, label }: { points: { day: string; percent: number; attempts: number }[]; label: string }) {
  const w = 320
  const h = 120
  if (!points.length) {
    return (
      <div className="area-empty">
        <p>لسه مفيش نشاط مسجّل. أول امتحان أو محاضرة هتبدأ ترسم الخط هنا.</p>
      </div>
    )
  }
  const step = points.length > 1 ? w / (points.length - 1) : w
  const coords = points.map((p, i) => [i * step, h - (Math.max(0, Math.min(100, p.percent)) / 100) * (h - 16) - 8] as const)
  const line = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${w},${h} L0,${h} Z`
  return (
    <div className="area-wrap">
      <svg viewBox={`0 0 ${w} ${h}`} className="area-chart" role="img" aria-label={label}>
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1="0" y1={8 + f * (h - 16)} x2={w} y2={8 + f * (h - 16)} className="area-grid" />
        ))}
        <path d={area} fill="url(#areaFill)" />
        <path d={line} className="area-line" />
        {coords.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3} className="area-dot" />
        ))}
      </svg>
      <div className="area-days">
        {points.map((p) => (
          <span key={p.day}>{p.day.slice(5)}</span>
        ))}
      </div>
    </div>
  )
}

/** شريط مهام قادمة — امتحانات متاحة لم تُحل بعد. */
export function TaskList({
  tasks,
}: {
  tasks: { id: string; title: string; subject_name: string; question_count: number }[]
}) {
  if (!tasks.length) {
    return (
      <div className="tasks-empty">
        <p>مفيش مهام مفتوحة دلوقتي.</p>
        <Link className="btn btn-quiet btn-sm" to="/exams">
          كل الامتحانات
        </Link>
      </div>
    )
  }
  return (
    <div className="tasks">
      {tasks.map((task) => (
        <Link key={task.id} to={`/exams/${task.id}`} className="task">
          <span className="task-icon">
            <Icon name="exam" size={16} />
          </span>
          <span className="task-body">
            <span className="task-title">{task.title}</span>
            <span className="task-sub">
              {task.subject_name} · {task.question_count} سؤال
            </span>
          </span>
          <Icon name="chevron" size={16} />
        </Link>
      ))}
    </div>
  )
}
