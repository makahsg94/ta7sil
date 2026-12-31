import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, qs } from '../lib/api'
import { formatPercent } from '../lib/format'
import { useAuth } from '../lib/session'
import { EmptyState, Loading, PageHead, SectionHead } from '../components/ui'

type Entry = {
  rank: number
  id: string
  name: string
  username: string
  attempts: number
  avgPercent: number
  doneResources: number
  points: number
  isMe: boolean
  photo?: string | null
}

type Board = { entries: Entry[]; me: Entry | null; rule: string; total: number }

export function LeaderboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<Board | null>(null)
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([])
  const [subject, setSubject] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<{ subjects: { id: string; name: string }[] }>('/subjects').then((res) => setSubjects(res.subjects)).catch(() => {})
  }, [])

  useEffect(() => {
    setData(null)
    api
      .get<Board>(`/leaderboard${qs({ subject })}`)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [subject])

  return (
    <>
      <PageHead
        title="المتصدرون"
        sub="ترتيب الطلاب بالنقاط — نسبة كل امتحان مسلّم، و5 نقاط لكل ملف تنهيه."
        actions={
          <select className="select" style={{ maxWidth: 220 }} value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">كل المواد</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        }
      />

      {error && <div className="error-text">{error}</div>}
      {!data && !error && <Loading />}

      {data && (
        <>
          {data.me && (
            <div className="panel" style={{ marginBottom: 18 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="eyebrow">ترتيبك</div>
                  <div style={{ fontSize: 22, fontWeight: 500 }} className="num">
                    #{data.me.rank} <span className="muted small">من {data.total}</span>
                  </div>
                </div>
                <div className="row" style={{ gap: 24 }}>
                  <div>
                    <div className="eyebrow">النقاط</div>
                    <div className="num" style={{ fontSize: 18 }}>{data.me.points}</div>
                  </div>
                  <div>
                    <div className="eyebrow">امتحانات</div>
                    <div className="num" style={{ fontSize: 18 }}>{data.me.attempts}</div>
                  </div>
                  <div>
                    <div className="eyebrow">متوسط</div>
                    <div className="num" style={{ fontSize: 18 }}>{data.me.attempts ? formatPercent(data.me.avgPercent) : '—'}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <SectionHead title="الترتيب" meta={`${data.total} طالب`} />
          {data.entries.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>#</th>
                    <th>الطالب</th>
                    <th>النقاط</th>
                    <th>امتحانات</th>
                    <th>المتوسط</th>
                    <th>ملفات أنهيتها</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.map((entry) => (
                    <tr key={entry.id} style={entry.isMe ? { background: 'var(--accent-tint)' } : undefined}>
                      <td className="num">{entry.rank}</td>
                      <td>
                        <span className="leader-name">
                          <span className="avatar avatar-sm">
                            {entry.photo ? (
                              <img src={entry.photo} alt="" width={28} height={28} loading="lazy" decoding="async" />
                            ) : (
                              (entry.name || '؟').trim().slice(0, 1)
                            )}
                          </span>
                          <span>
                            {entry.name}
                            {entry.isMe && <span className="tiny muted"> (أنت)</span>}
                          </span>
                        </span>
                      </td>
                      <td className="num">{entry.points}</td>
                      <td className="num">{entry.attempts}</td>
                      <td className="num">{entry.attempts ? formatPercent(entry.avgPercent) : '—'}</td>
                      <td className="num">{entry.doneResources}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="مفيش ترتيب لسه" text="الترتيب بيبدأ يظهر لما الطلاب يسلّموا امتحانات أو ينهوا ملفات." icon="flag" />
            </div>
          )}

          <p className="panel-note" style={{ marginTop: 14 }}>
            {data.rule} لو مش عايز اسمك يظهر، اقدر تخفيه من <Link to="/profile" style={{ color: 'var(--accent)' }}>حسابي</Link>.
          </p>
          {!data.me && data.entries.length > 0 && (
            <p className="panel-note" style={{ marginTop: 6 }}>
              اسمك مخفي من الترتيب حاليًا{user?.role !== 'student' ? ' أو إن حسابك مش حساب طالب' : ''}.
            </p>
          )}
        </>
      )}
    </>
  )
}
