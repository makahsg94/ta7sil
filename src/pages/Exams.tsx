import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, qs } from '../lib/api'
import { useAuth } from '../lib/session'
import { EXAM_MODES, formatDateTime, formatPercent, minutesLabel, STATUS_LABELS } from '../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead, useToast } from '../components/ui'

type ExamRow = {
  id: string
  title: string
  mode: string
  duration_minutes: number
  pass_score: number
  description?: string
  subject_name: string
  subject_id: string
  chapter_title?: string
  question_count: number
  attempts: number
  record_percent?: number
}

export function ExamsPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const subject = params.get('subject') || ''
  const [exams, setExams] = useState<ExamRow[] | null>(null)
  const [history, setHistory] = useState<any[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<{ exams: ExamRow[] }>(`/exams`)
      .then((res) => setExams(subject ? res.exams.filter((e) => e.subject_id === subject) : res.exams))
      .catch((e) => setError(e.message))
    api.get<{ attempts: any[] }>('/attempts').then((res) => setHistory(res.attempts)).catch(() => {})
  }, [subject])

  const finished = history.filter((h) => h.status !== 'in_progress')

  return (
    <>
      <PageHead title="الامتحانات" sub="امتحانات منشورة وتدريبات، مع سجل محاولاتك ونتائجها." />

      {error && <div className="error-text">{error}</div>}
      {!exams && !error && <Loading />}
      {exams && !exams.length && (
        <div className="panel">
          <EmptyState title="لا توجد امتحانات منشورة" text="الامتحانات تُبنى من بنك الأسئلة وتُنشر من لوحة الإدارة." icon="exam" />
        </div>
      )}

      {exams && exams.length > 0 && (
        <div className="rows">
          {exams.map((exam) => (
            <Link key={exam.id} to={`/exams/${exam.id}`} className="row-item">
              <span className="row-main">
                <span className="row-title">
                  {exam.title}
                  <Badge tone="accent">{EXAM_MODES[exam.mode] || 'امتحان'}</Badge>
                  {user?.role !== 'student' && exam.attempts > 0 && <Badge tone="ok">درجته {formatPercent(exam.record_percent)}</Badge>}
                </span>
                <span className="row-meta">
                  <span>{exam.subject_name}</span>
                  {exam.chapter_title && <span>{exam.chapter_title}</span>}
                  <span>{exam.question_count} سؤال</span>
                  <span>{minutesLabel(exam.duration_minutes)}</span>
                </span>
              </span>
              <span className="row-side">
                <span className="btn btn-ghost btn-sm">{exam.attempts ? 'محاولة أخرى' : 'ابدأ'}</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="section">
        <SectionHead title="سجل المحاولات" meta={finished.length ? `${finished.length} محاولة` : undefined} />
        {finished.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>الامتحان</th>
                  <th>المادة</th>
                  <th>الدرجة</th>
                  <th>النسبة</th>
                  <th>الحالة</th>
                  <th>التاريخ</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {finished.map((row) => (
                  <tr key={row.id}>
                    <td>{row.title}</td>
                    <td className="muted">{row.subject_name}</td>
                    <td className="num">
                      {row.score} / {row.max_score}
                    </td>
                    <td className="num">{formatPercent(row.percent)}</td>
                    <td>
                      {row.needs_manual ? <Badge tone="warn">قيد التصحيح</Badge> : row.passed ? <Badge tone="ok">ناجح</Badge> : <Badge tone="danger">لم ينجح</Badge>}
                    </td>
                    <td className="muted small">{formatDateTime(row.submitted_at)}</td>
                    <td>
                      <Link className="btn btn-quiet btn-sm" to={`/attempts/${row.id}/review`}>
                        مراجعة
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small">لسه مفيش محاولات مسلّمة.</p>
        )}
      </div>
    </>
  )
}

type ExamDetail = {
  exam: {
    id: string
    title: string
    description?: string
    mode: string
    duration_minutes: number
    pass_score: number
    question_count: number
    subject_name: string
    chapter_title?: string
    max_attempts?: number
  }
  history: { id: string; status: string; score: number; max_score: number; percent: number; passed: number; started_at: string; submitted_at?: string }[]
  openAttemptId: string | null
}

export function ExamIntroPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const push = useToast()
  const [data, setData] = useState<ExamDetail | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    api
      .get<ExamDetail>(`/exams/${id}`)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [id])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const usedAttempts = data.history.filter((row) => row.status !== 'in_progress').length
  const attemptsLeft = data.exam.max_attempts ? Math.max(0, data.exam.max_attempts - usedAttempts) : null

  const start = async () => {
    setBusy(true)
    try {
      const res = await api.post<{ attemptId: string }>(`/exams/${id}/attempts`)
      navigate(`/attempts/${res.attemptId}`)
    } catch (e: any) {
      push(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHead
        title={data.exam.title}
        sub={[data.exam.subject_name, data.exam.chapter_title].filter(Boolean).join(' · ')}
        actions={
          <Link className="btn btn-quiet" to="/exams">
            رجوع
          </Link>
        }
      />

      <div className="split">
        <div>
          {data.exam.description && <p style={{ lineHeight: 1.8, marginBottom: 18 }}>{data.exam.description}</p>}
          <div className="panel" style={{ marginBottom: 18 }}>
            <dl className="kv">
              <dt>النمط</dt>
              <dd>{EXAM_MODES[data.exam.mode] || 'امتحان'}</dd>
              <dt>عدد الأسئلة</dt>
              <dd className="num">{data.exam.question_count}</dd>
              <dt>المدة</dt>
              <dd>{minutesLabel(data.exam.duration_minutes)}</dd>
              <dt>درجة النجاح</dt>
              <dd className="num">{data.exam.pass_score}٪</dd>
              <dt>المحاولات المسموحة</dt>
              <dd className="num">
                {data.exam.max_attempts
                  ? usedAttempts >= data.exam.max_attempts
                    ? `${data.exam.max_attempts} (استهلكتها)`
                    : `${data.exam.max_attempts} — باقي ${data.exam.max_attempts - usedAttempts}`
                  : 'غير محدودة'}
              </dd>
            </dl>
            <div className="divider" />
            {data.openAttemptId ? (
              <Link className="btn btn-block btn-lg" to={`/attempts/${data.openAttemptId}`}>
                <Icon name="play" />
                استكمال المحاولة المفتوحة
              </Link>
            ) : attemptsLeft !== null && attemptsLeft <= 0 ? (
              <>
                <button className="btn btn-block btn-lg" disabled>
                  استهلكت المحاولات المسموح بها
                </button>
                <p className="error-text" style={{ marginTop: 10, lineHeight: 1.8 }}>
                  الامتحان ده ليه {data.exam.max_attempts} محاولات، وانت استخدمتهم كلهم. المحاولات القديمة ودرجاتها
                  موجودة في «أدائي» زي ما هي، بس مش هينفع تبدأ محاولة جديدة.
                </p>
              </>
            ) : (
              <button className="btn btn-block btn-lg" onClick={start} disabled={busy || data.exam.question_count === 0}>
                {busy ? 'جارٍ التحضير…' : attemptsLeft === null ? 'ابدأ الامتحان' : `ابدأ الامتحان (باقي ${attemptsLeft} من ${data.exam.max_attempts})`}
              </button>
            )}
            {data.exam.mode === 'practice' && <p className="panel-note" style={{ marginTop: 10 }}>وضع التدريب: الإجابة الصحيحة والتفسير بيظهروا في المراجعة بعد التسليم.</p>}
            {data.exam.mode === 'exam' && <p className="panel-note" style={{ marginTop: 10 }}>وضع الامتحان: لا تظهر الإجابات قبل التسليم، والمؤقت بيبدأ فورًا.</p>}
          </div>
        </div>
        <aside>
          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 10 }}>محاولاتك السابقة</div>
            {data.history.length ? (
              data.history.map((row) => (
                <div key={row.id} style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--line)' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="small">{formatDateTime(row.submitted_at || row.started_at)}</span>
                    <span className="small num">
                      {row.status === 'in_progress' ? STATUS_LABELS.in_progress : user?.role === 'student' ? 'تم التسليم' : formatPercent(row.percent)}
                    </span>
                  </div>
                  {row.status !== 'in_progress' && user?.role !== 'student' && (
                    <Link className="small" style={{ color: 'var(--accent)' }} to={`/attempts/${row.id}/review`}>
                      مراجعة الإجابات
                    </Link>
                  )}
                </div>
              ))
            ) : (
              <p className="panel-note">دي أول محاولة لك في الامتحان ده.</p>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}
