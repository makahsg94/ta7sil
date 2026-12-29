import { useMemo } from 'react'

export type MasterySubject = { id: string; name: string; percent: number; answered: number; quizzes: number }
export type TrendPoint = { day: string; attempts: number; percent: number }

/** خريطة إتقان: مضلّع لكل مادة على محور، النسبة هي البُعد. RTL-friendly، أرقام لاتينية. */
export function MasteryRadar({
  subjects,
  selectedId,
  onSelect,
}: {
  subjects: MasterySubject[]
  selectedId?: string
  onSelect?: (id: string) => void
}) {
  const size = 300
  const cx = size / 2
  const cy = size / 2
  const radius = 86
  const n = Math.max(subjects.length, 3)

  const point = (i: number, value: number) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]
  }

  const rings = [25, 50, 75, 100]
  const valuePoints = subjects.map((s, i) => point(i, s.percent).join(',')).join(' ')

  return (
    <div className="radar-wrap">
      <svg viewBox={`-18 -18 ${size + 36} ${size + 36}`} className="radar" role="img" aria-label="خريطة الإتقان">
        {rings.map((ring) => (
          <polygon
            key={ring}
            points={subjects.map((_, i) => point(i, ring).join(',')).join(' ')}
            className={ring === 100 ? 'radar-ring radar-ring-outer' : 'radar-ring'}
          />
        ))}
        {subjects.map((_, i) => {
          const [x, y] = point(i, 100)
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className="radar-axis" />
        })}
        <polygon points={valuePoints} className="radar-value" />
        {subjects.map((s, i) => {
          const [x, y] = point(i, s.percent)
          return <circle key={s.id} cx={x} cy={y} r={4.5} className={s.id === selectedId ? 'radar-dot radar-dot-on' : 'radar-dot'} />
        })}
        {subjects.map((s, i) => {
          const [lx, ly] = point(i, 118)
          const anchor = lx > cx + 6 ? 'start' : lx < cx - 6 ? 'end' : 'middle'
          return (
            <text key={'t' + s.id} x={lx} y={ly} className="radar-num" textAnchor={anchor} dominantBaseline="middle">
              {s.percent}%
            </text>
          )
        })}
      </svg>

      <div className="radar-legend">
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            className={s.id === selectedId ? 'radar-chip radar-chip-on' : 'radar-chip'}
            onClick={() => onSelect?.(s.id)}
          >
            <span className="radar-chip-dot" />
            {s.name}
            <b className="num">{s.percent}%</b>
          </button>
        ))}
      </div>
    </div>
  )
}

/** أعمدة آخر ٧ أيام — أعمدة DOM عشان تتبع اتجاه الصفحة RTL طبيعي. */
export function TrendLine({ points }: { points: TrendPoint[] }) {
  const days = useMemo(() => {
    const names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
    const last = points.slice(-7)
    const out: { key: string; label: string; percent: number | null }[] = []
    for (let i = 0; i < 7 - last.length; i++) out.push({ key: 'pad' + i, label: '', percent: null })
    for (const p of last) {
      const key = String(p.day).slice(0, 10)
      const dt = new Date(key + 'T00:00:00Z')
      out.push({ key, label: names[dt.getUTCDay()] || '', percent: Number(p.percent) })
    }
    return out
  }, [points])

  return (
    <div className="trend-bars">
      {days.map((d) => (
        <div key={d.key} className="trend-col">
          <span className="trend-col-value num">{d.percent === null ? '—' : `${d.percent}%`}</span>
          <span className="trend-col-track">
            <span
              className={d.percent === null ? 'trend-col-fill trend-col-fill-off' : 'trend-col-fill'}
              style={{ height: `${d.percent === null ? 3 : Math.max(6, Math.min(100, d.percent))}%` }}
            />
          </span>
          <span className="trend-col-day">{d.label.slice(0, 3)}</span>
        </div>
      ))}
    </div>
  )
}
