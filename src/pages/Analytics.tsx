import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { QUESTION_TYPES, formatPercent, formatShortDate } from '../lib/format'
import { EmptyState, Loading, PageHead, Progress, SectionHead } from '../components/ui'

type Analytics = {
  overall: { attempts: number; avgPercent: number; best: number; passed: number }
  timeline: { submitted_at: string; percent: number; exam_id: string }[]
  bySubject: { id: string; name: string; attempts: number; avg_percent: number; best: number }[]
  byChapter: { id: string; title: string; subject_name: string; answered: number; accuracy: number }[]
  byType: { type: string; answered: number; accuracy: number }[]
  weak: { id: string; title: string; subject_name: string; answered: number; accuracy: number }[]
}

export function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<Analytics>('/analytics/me')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  if (!data.overall.attempts) {
    return (
      <>
        <PageHead title="أدائي" sub="تحليلات مبنية على محاولاتك الحقيقية فقط." />
        <div className="panel">
          <EmptyState
            title="لسه مفيش بيانات"
            text="بعد أول امتحان تسلّمه، هنا هتلاقي متوسطاتك وتطورك وأضعف الفصول عندك — كله من نتايجك الفعلية."
            action={
              <Link className="btn" to="/exams">
                روح للامتحانات
              </Link>
            }
            icon="chart"
          />
        </div>
      </>
    )
  }

  const maxPercent = Math.max(...data.timeline.map((t) => t.percent), 100)

  return (
    <>
      <PageHead title="أدائي" sub="كل الأرقام محسوبة من محاولتك الأولى في كل امتحان." />

      <div className="stat-row">
        <div className="stat">
          <div className="stat-label">محاولات مكتملة</div>
          <div className="stat-value num">{data.overall.attempts}</div>
        </div>
        <div className="stat">
          <div className="stat-label">المتوسط</div>
          <div className="stat-value num">{formatPercent(data.overall.avgPercent)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">أعلى درجة معتمدة</div>
          <div className="stat-value num">{formatPercent(data.overall.best)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">امتحانات ناجحة</div>
          <div className="stat-value num">{data.overall.passed}</div>
        </div>
      </div>

      <p className="panel-note" style={{ marginTop: 10 }}>
        الدرجة المعتمدة في كل امتحان هي محاولتك الأولى. الإعادات بتتسجل في السجل ولوحة النتائج، بس مش بترفع الدرجة المعتمدة.
      </p>

      <div className="section">
        <SectionHead title="تطور الدرجات" meta={`${data.timeline.length} محاولة`} />
        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 140 }}>
            {data.timeline.map((point, index) => (
              <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }} title={`${formatPercent(point.percent)} · ${formatShortDate(point.submitted_at)}`}>
                <span className="tiny num muted">{Math.round(point.percent)}</span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 34,
                    height: `${Math.max(4, (point.percent / maxPercent) * 110)}px`,
                    background: point.percent >= 60 ? 'var(--accent)' : 'var(--line-strong)',
                    borderRadius: '4px 4px 0 0',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="tiny muted" style={{ marginTop: 8 }}>
            من الأقدم ({formatShortDate(data.timeline[0]?.submitted_at)}) إلى الأحدث ({formatShortDate(data.timeline[data.timeline.length - 1]?.submitted_at)})
          </div>
        </div>
      </div>

      <div className="split">
        <div>
          <SectionHead title="الأداء حسب المادة" />
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>المادة</th>
                  <th>محاولات</th>
                  <th>المتوسط</th>
                  <th>المعتمدة</th>
                </tr>
              </thead>
              <tbody>
                {data.bySubject.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link to={`/subjects/${row.id}`}>{row.name}</Link>
                    </td>
                    <td className="num">{row.attempts}</td>
                    <td className="num">{formatPercent(row.avg_percent)}</td>
                    <td className="num">{formatPercent(row.best)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <SectionHead title="الأداء حسب الفصل" meta="الأقل دقة أولًا" />
          <div className="rows">
            {data.byChapter.length ? (
              data.byChapter.slice(0, 10).map((row) => (
                <div key={row.id} className="row-item">
                  <span className="row-main">
                    <span className="row-title">{row.title}</span>
                    <span className="row-meta">
                      <span>{row.subject_name}</span>
                      <span>{row.answered} إجابة</span>
                    </span>
                  </span>
                  <span className="row-side" style={{ width: 120 }}>
                    <div style={{ width: 80 }}>
                      <Progress value={row.accuracy} tone={row.accuracy < 50 ? 'danger' : row.accuracy < 70 ? 'warn' : undefined} />
                    </div>
                    <span className="num small">{Math.round(row.accuracy)}٪</span>
                  </span>
                </div>
              ))
            ) : (
              <p className="muted small" style={{ padding: 12 }}>
                لسه مفيش إجابات مرتبطة بفصول.
              </p>
            )}
          </div>
        </div>

        <aside>
          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>أضعف الموضوعات</div>
            {data.weak.length ? (
              data.weak.map((row) => (
                <div key={row.id} style={{ marginBottom: 10 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="small">{row.title}</span>
                    <span className="small num muted">{Math.round(row.accuracy)}٪</span>
                  </div>
                  <div className="tiny muted">{row.subject_name}</div>
                </div>
              ))
            ) : (
              <p className="panel-note">محتاج إجابتين على الأقل في الفصل عشان يتحسب.</p>
            )}
          </div>
          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 10 }}>الأداء حسب نوع السؤال</div>
            {data.byType.length ? (
              data.byType.map((row) => (
                <div key={row.type} style={{ marginBottom: 10 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="small">{QUESTION_TYPES[row.type] || 'سؤال'}</span>
                    <span className="small num muted">{Math.round(row.accuracy)}٪</span>
                  </div>
                  <div className="bar" style={{ marginTop: 4 }}>
                    <span style={{ width: `${Math.min(100, row.accuracy)}%` }} />
                  </div>
                </div>
              ))
            ) : (
              <p className="panel-note">لا توجد بيانات كافية بعد.</p>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}
