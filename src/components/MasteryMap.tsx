import { useMemo } from 'react'

export type MasterySubject = { id: string; name: string; percent: number; answered: number; quizzes: number }
export type TrendPoint = { day: string; attempts: number; percent: number }

/** خريطة إتقان بمحاور ثابتة (٦) — الشكل بيفضل مضلّع كامل مهما كان عدد مواد الطالب. */
export function MasteryRadar({
  subjects,
  selectedId,
  onSelect,
}: {
  subjects: MasterySubject[]
  selectedId?: string
  onSelect?: (id: string) => void
}) {
  const AXES = 6
  const size = 320
  const cx = size / 2
  const cy = size / 2
  const radius = 78
  const labelRadius = 108

  const point = (i: number, value: number) => {
    const angle = (Math.PI * 2 * i) / AXES - Math.PI / 2
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const
  }

  /* توزيع المواد على المحاور الستة الثابتة:
     - ٣ مواد أو أكتر: كل مادة على محورها، والباقي صفر.
     - مادة واحدة أو اتنين: القيمة بتتكرر بالتساوي على المحاور كلها عشان الشكل يطلع
       مضلّع كامل مقفول، مش خط أو زاوية واحدة (والتسمية بتتحط مرة واحدة بس). */
  const n = subjects.length
  const slotOf = (i: number) => (n === 0 ? -1 : n >= 3 ? (i < n ? i : -1) : i % n)
  const values = Array.from({ length: AXES }, (_, i) => {
    const s = slotOf(i)
    return s < 0 ? 0 : subjects[s].percent
  })
  const polygon = values.map((v, i) => point(i, v).join(',')).join(' ')
  const rings = [25, 50, 75, 100]

  return (
    <div className="radar-block">
      <svg viewBox={`0 0 ${size} ${size}`} className="radar" role="img" aria-label="خريطة الإتقان">
        {rings.map((ring) => (
          <polygon
            key={ring}
            points={Array.from({ length: AXES }, (_, i) => point(i, ring).join(',')).join(' ')}
            className={ring === 100 ? 'radar-ring radar-ring-outer' : 'radar-ring'}
          />
        ))}
        {Array.from({ length: AXES }, (_, i) => {
          const [x, y] = point(i, 100)
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className="radar-axis" />
        })}
        <polygon points={polygon} className="radar-value" />
        {subjects.slice(0, AXES).map((s, i) => {
          const [x, y] = point(i, values[i])
          return <circle key={s.id} cx={x} cy={y} r={4} className={s.id === selectedId ? 'radar-dot radar-dot-on' : 'radar-dot'} />
        })}
        {subjects.slice(0, AXES).filter((_, i) => slotOf(i) === i).map((s) => {
          const i = subjects.indexOf(s)
          const angle = (Math.PI * 2 * i) / AXES - Math.PI / 2
          const lx = cx + Math.cos(angle) * labelRadius
          const ly = cy + Math.sin(angle) * labelRadius
          const anchor = Math.abs(Math.cos(angle)) < 0.2 ? 'middle' : Math.cos(angle) > 0 ? 'start' : 'end'
          return (
            <g key={'l' + s.id} className={s.id === selectedId ? 'radar-label radar-label-on' : 'radar-label'} onClick={() => onSelect?.(s.id)}>
              <text x={lx} y={ly - 4} textAnchor={anchor} className="radar-label-name">
                {s.name.length > 14 ? s.name.slice(0, 13) + '…' : s.name}
              </text>
              <text x={lx} y={ly + 9} textAnchor={anchor} className="radar-label-value">
                {s.percent}%
              </text>
            </g>
          )
        })}
      </svg>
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
