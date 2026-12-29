import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, qs } from '../lib/api'
import { HeroCard, HeroStats, Ring } from '../components/ProHero'
import { useAuth } from '../lib/session'
import { EXAM_MODES, formatDateTime, formatPercent, minutesLabel, STATUS_LABELS } from '../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead, useToast } from '../components/ui'
import { SubjectGlyph, subjectTone } from '../components/SubjectGlyph'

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
  chapter_position?: number | null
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

  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([])

  useEffect(() => {
    api
      .get<{ subjects: { id: string; name: string }[] }>('/subjects')
      .then((res) => setSubjects(res.subjects))
      .catch(() => setSubjects([]))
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

      {exams && exams.length > 0 && (() => {
        /* قائمة لكل مادة لوحدها: عنوان المادة وعدد امتحاناتها، والمادة اللي لسه
           مفيهاش امتحانات بتظهر «قيد الإعداد» بدل ما تختفي. */
        const order = subjects.map((sub) => sub.name)
        const groups = new Map<string, { name: string; rows: ExamRow[] }>()
        for (const sub of subjects) groups.set(sub.name, { name: sub.name, rows: [] })
        for (const exam of exams) {
          const key = exam.subject_name || 'بدون مادة'
          if (!groups.has(key)) groups.set(key, { name: key, rows: [] })
          groups.get(key)!.rows.push(exam)
        }
        /* ترتيب جوه كل مادة: ترتيب المحاضرة (position) وبعده العنوان، والامتحان
           اللي مش مربوط بمحاضرة بيتحط آخر القائمة بترتيب ثابت. */
        const byChapter = (a: ExamRow, b: ExamRow) => {
          const pa = typeof a.chapter_position === 'number' ? a.chapter_position : 999999
          const pb = typeof b.chapter_position === 'number' ? b.chapter_position : 999999
          if (pa !== pb) return pa - pb
          const ta = a.chapter_title || ''
          const tb = b.chapter_title || ''
          if (ta !== tb) return ta < tb ? -1 : 1
          return a.title < b.title ? -1 : a.title > b.title ? 1 : 0
        }
        for (const group of groups.values()) group.rows.sort(byChapter)
        /* المواد بترتيب عدد امتحاناتها، الأكتر الأول. التساوي بيرجع لترتيب المواد
           نفسه (الترم والعام) عشان الصفحة متتقلبش بين كل تحميل والتاني. */
        const list = [...groups.values()].sort((a, b) => {
          if (b.rows.length !== a.rows.length) return b.rows.length - a.rows.length
          const ia = order.indexOf(a.name)
          const ib = order.indexOf(b.name)
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
        })
        return list.map((group) => (
          <section key={group.name} className="section exam-group">
            <SectionHead
              title={
                <span className="head-subject">
                  <span
                    className="head-glyph"
                    style={{ background: subjectTone(group.name).soft, color: subjectTone(group.name).ink }}
                    aria-hidden="true"
                  >
                    <SubjectGlyph name={group.name} size={18} />
                  </span>
                  {group.name}
                </span>
              }
              meta={group.rows.length ? `${group.rows.length} امتحان` : 'قيد الإعداد'}
            />
            {group.rows.length ? (
              <div className="rows">
                {group.rows.map((exam) => (
                  <Link key={exam.id} to={`/exams/${exam.id}`} className="row-item">
                    <span className="row-main">
                      <span className="row-title">
                        {exam.title}
                        <Badge tone="accent">{EXAM_MODES[exam.mode] || 'امتحان'}</Badge>
                        {user?.role !== 'student' && exam.attempts > 0 && (
                          <Badge tone="ok">درجته {formatPercent(exam.record_percent)}</Badge>
                        )}
                      </span>
                      <span className="row-meta">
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
            ) : (
              <div className="panel exam-pending">
                <span className="small muted">امتحانات المادة دي لسه بتتجهّز — هتظهر هنا أول ما تتنشر.</span>
              </div>
            )}
          </section>
        ))
      })()}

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
  typeCounts?: Record<string, number>
}

export function ExamIntroPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const push = useToast()
  const [data, setData] = useState<ExamDetail | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [examType, setExamType] = useState<'mix' | 'mcq' | 'true_false' | 'short_answer'>('mix')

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
      const res = await api.post<{ attemptId: string }>(
        `/exams/${id}/attempts`,
        examType === 'mix' ? {} : { types: [examType] },
      )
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

      <HeroCard
        eyebrow={EXAM_MODES[data.exam.mode] || 'امتحان'}
        title={data.exam.title}
        sub={data.exam.description || `${data.exam.subject_name}${data.exam.chapter_title ? ' · ' + data.exam.chapter_title : ''}`}
        chips={[
          `${data.exam.question_count} سؤال`,
          minutesLabel(data.exam.duration_minutes),
          `درجة النجاح ${data.exam.pass_score}٪`,
          attemptsLeft === null ? 'محاولات غير محدودة' : attemptsLeft > 0 ? `باقي ${attemptsLeft} محاولة` : 'استهلكت المحاولات',
        ]}
        right={
          <Ring
            percent={data.history.filter((h) => h.status !== 'in_progress').reduce((best, h) => Math.max(best, h.percent || 0), 0)}
            caption="أفضل نتيجة"
          />
        }
        actions={
          data.openAttemptId ? (
            <Link className="btn" to={`/attempts/${data.openAttemptId}`}>
              <Icon name="play" />
              استكمال المحاولة
            </Link>
          ) : attemptsLeft !== null && attemptsLeft <= 0 ? (
            <button className="btn" disabled>
              استهلكت المحاولات المسموح بها
            </button>
          ) : (
            <button className="btn" onClick={start} disabled={busy || data.exam.question_count === 0}>
              {busy ? 'جارٍ التحضير…' : 'ابدأ الامتحان'}
            </button>
          )
        }
        footer={
          <HeroStats
            items={[
              { label: 'أسئلة', value: String(data.exam.question_count) },
              { label: 'المدة', value: minutesLabel(data.exam.duration_minutes) },
              { label: 'درجة النجاح', value: `${data.exam.pass_score}%` },
              { label: 'محاولاتك', value: String(usedAttempts) },
            ]}
          />
        }
      />

      {(() => {
        const counts = data.typeCounts || {}
        const opts = [
          { key: 'mix' as const, label: 'ميكس', hint: 'كل الأنواع', n: Object.values(counts).reduce((a, b) => a + b, 0) },
          { key: 'mcq' as const, label: 'اختياري', hint: 'اختر إجابة', n: counts.mcq || 0 },
          { key: 'true_false' as const, label: 'صح وغلط', hint: 'حكم', n: counts.true_false || 0 },
          { key: 'short_answer' as const, label: 'مقالي', hint: 'إجابة مكتوبة', n: counts.short_answer || 0 },
        ].filter((o) => o.n > 0)
        if (opts.length < 2) return null
        const chosen = opts.find((o) => o.key === examType) || opts[0]
        return (
          <div className="panel" style={{ marginBottom: 14 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="eyebrow">نوع الأسئلة</div>
              <span className="tiny muted num">{chosen.n} سؤال في المحاولة</span>
            </div>
            <div className="type-picker">
              {opts.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  className={o.key === chosen.key ? 'type-opt type-opt-on' : 'type-opt'}
                  onClick={() => setExamType(o.key)}
                >
                  <b>{o.label}</b>
                  <span className="num">{o.n}</span>
                </button>
              ))}
            </div>
            {data.exam.mode === 'exam' && chosen.key !== 'mix' && (
              <p className="panel-note" style={{ marginTop: 8 }}>المدة هتفضل زي ما هي ({minutesLabel(data.exam.duration_minutes)}) مهما كان عدد الأسئلة.</p>
            )}
          </div>
        )
      })()}

      <div className="split">
        <div>
          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 8 }}>قبل ما تبدأ</div>
            <p className="panel-note">
              {data.exam.mode === 'exam'
                ? 'وضع الامتحان: الأسئلة بتظهر مرة واحدة، الإجابات مش بتظهر قبل التسليم، والمؤقت بيبدأ فورًا.'
                : 'وضع التدريب: تقدر تتنقل بين الأسئلة، والإجابة الصحيحة والتفسير بيظهروا في المراجعة بعد التسليم.'}
            </p>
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
