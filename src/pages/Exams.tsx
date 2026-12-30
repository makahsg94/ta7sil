import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, qs } from '../lib/api'
import { offlineContent, offlineAttempts, isOnline } from '../lib/offline'
import { useAuth } from '../lib/session'
import { EXAM_MODES, formatDateTime, formatPercent, minutesLabel, STATUS_LABELS } from '../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead, useToast } from '../components/ui'
import { SubjectGlyph, subjectTone, compareSubjects } from '../components/SubjectGlyph'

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
          {subject ? (
            <EmptyState
              title="مفيش امتحانات للمادة دي لسه"
              text="الامتحانات بتتضاف من لوحة الإدارة، وأول ما تنشر بتظهر هنا للطلبة."
              icon="exam"
            />
          ) : (
            <EmptyState title="لا توجد امتحانات منشورة" text="الامتحانات تُبنى من بنك الأسئلة وتُنشر من لوحة الإدارة." icon="exam" />
          )}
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
        const list = [...groups.values()].sort((a, b) =>
          compareSubjects({ name: a.name, exams: a.rows.length }, { name: b.name, exams: b.rows.length }),
        )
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
  bankCounts?: Record<string, number>
}

export function ExamIntroPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const push = useToast()
  const [data, setData] = useState<ExamDetail | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  /* عدد الأسئلة اللي الطالب عايزه من كل نوع — بيبدأ بالمتاح كله (يعني «كل الأنواع») */
  const [counts, setCounts] = useState<Record<string, number> | null>(null)

  useEffect(() => {
    if (!id) return
    api
      .get<ExamDetail>(`/exams/${id}`)
      .then((res) => {
        setData(res)
        const avail = res.typeCounts || {}
        setCounts({ mcq: avail.mcq || 0, true_false: avail.true_false || 0, short_answer: avail.short_answer || 0 })
      })
      .catch((e) => setError(e.message))
    /* بنحفظ نسخة من الأسئلة عشان الطالب يقدر يبدأ أوفلاين لو حب */
    api.get(`/exams/${id}/questions`).catch(() => null)
  }, [id])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const usedAttempts = data.history.filter((row) => row.status !== 'in_progress').length
  /* الفريق مش محدود بمحاولات، فمفيش عدّاد ولا قفل للزرار */
  const staff = user?.role === 'super_admin' || user?.role === 'content_manager' || !!user?.attempts_unlimited
  const attemptsLeft = data.exam.max_attempts && !staff ? Math.max(0, data.exam.max_attempts - usedAttempts) : null

  const start = async () => {
    setBusy(true)
    try {
      const picked = Object.entries(counts || {}).filter(([, n]) => n > 0)
      if (!picked.length) {
        push('اختار سؤال واحد على الأقل قبل ما تبدأ.', 'error')
        return
      }
      const res = await api.post<{ attemptId: string }>(`/exams/${id}/attempts`, {
        types: picked.map(([k]) => k),
        counts: Object.fromEntries(picked),
      })
      navigate(`/attempts/${res.attemptId}`)
    } catch (e: any) {
      /* مفيش نت؟ بنبدأ محاولة على الجهاز من نسخة الأسئلة المحفوظة،
         وبترفع نفسها للسيرفر أول ما النت يرجع. الدرجة مش بتتحسب هنا. */
      if (!isOnline() || e?.offline) {
        const cached = await offlineContent.get<{ exam: any; questions: any[] }>(`/exams/${id}/questions`)
        if (!cached) {
          push('الامتحان ده مش محفوظ على الجهاز — افتحه مرة وأنت متصل الأول.', 'error')
          return
        }
        const localId = 'local-' + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()))
        await offlineAttempts.save({
          id: localId,
          examId: String(id),
          examTitle: data.exam.title,
          startedAt: new Date().toISOString(),
          answers: {},
          state: 'draft',
        })
        navigate(`/attempts/${localId}`)
        return
      }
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

      {/* العنوان فوق في PageHead، فالكارت القديم كان بيكرر نفس العنوان.
          الأرقام والإجراءات بس هما اللي بيتعرضوا هنا. */}
      {(() => {
        const best = data.history.filter((h) => h.status !== 'in_progress').reduce((top, h) => Math.max(top, h.percent || 0), 0)
        return (
          <section className="v2-card v2-exam-head">
            <div className="v2-exam-stats">
              <span>
                <b className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{data.exam.question_count}</b> سؤال
              </span>
              <span>
                <b>{minutesLabel(data.exam.duration_minutes)}</b>
              </span>
              <span>
                <b className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{data.exam.pass_score}%</b> للنجاح
              </span>
              <span>
                <b className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{usedAttempts}</b> محاولاتك
              </span>
              {best > 0 && (
                <span>
                  <b className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{best}%</b> أفضل نتيجة
                </span>
              )}
            </div>
            {data.exam.description && <p className="v2-exam-note">{data.exam.description}</p>}
            <div className="v2-exam-actions">
              {data.openAttemptId ? (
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
              )}
              <span className="v2-exam-hint">
                {staff ? 'محاولات غير محدودة لحسابك' : attemptsLeft === null ? 'محاولات غير محدودة' : attemptsLeft > 0 ? `باقي ${attemptsLeft} ${attemptsLeft >= 3 && attemptsLeft <= 10 ? 'محاولات' : 'محاولة'}` : 'استهلكت المحاولات'}
              </span>
            </div>
          </section>
        )
      })()}

      {(() => {
        const avail = data.typeCounts || {}
        const bank = data.bankCounts || {}
        /* المقالي سقفه بنك المادة، مش الامتحان: الزيادة بتتجيب من البنك */
        const essayMax = Math.max(avail.short_answer || 0, bank.short_answer || 0)
        const parts = [
          { key: 'mcq', label: 'اختياري', n: avail.mcq || 0, max: avail.mcq || 0 },
          { key: 'true_false', label: 'صح وغلط', n: avail.true_false || 0, max: avail.true_false || 0 },
          { key: 'short_answer', label: 'مقالي', n: essayMax, max: essayMax, inExam: avail.short_answer || 0 },
        ].filter((o) => o.n > 0)
        if (!parts.length || !counts) return null
        const total = parts.reduce((sum, o) => sum + (counts[o.key] || 0), 0)
        const allFull = parts.every((o) => (counts[o.key] || 0) === o.n)
        const step = (key: string, delta: number, max: number) =>
          setCounts((prev) => {
            const now = (prev?.[key] || 0) + delta
            return { ...(prev || {}), [key]: Math.max(0, Math.min(max, now)) }
          })
        return (
          <div className="v2-card v2-type-card">
            <div className="v2-type-head">
              <span className="eyebrow">نوع الأسئلة</span>
              <span className="tiny muted">
                المحاولة فيها <b className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{total}</b>{' '}
                {total === 1 ? 'سؤال واحد' : total >= 3 && total <= 10 ? 'أسئلة' : 'سؤال'}
              </span>
            </div>

            <button
              type="button"
              className={allFull ? 'v2-type-mix on' : 'v2-type-mix'}
              onClick={() => setCounts(Object.fromEntries(parts.map((o) => [o.key, o.n])))}
            >
              <b>امتحن كل الأنواع</b>
              <span className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{parts.reduce((a, o) => a + o.n, 0)}</span>
            </button>

            <div className="v2-type-rows">
              {parts.map((o) => (
                <div className={counts[o.key] > 0 ? 'v2-type-row on' : 'v2-type-row'} key={o.key}>
                  <span className="v2-type-name">
                    <b>{o.label}</b>
                    <span className="tiny muted">
                      متاح <span className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{o.n}</span>
                    </span>
                  </span>
                  <span className="v2-type-step">
                    <button
                      type="button"
                      aria-label={`أقل ${o.label}`}
                      onClick={() => step(o.key, -1, o.n)}
                      disabled={(counts[o.key] || 0) <= 0}
                    >
                      −
                    </button>
                    <b className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>{counts[o.key] || 0}</b>
                    <button
                      type="button"
                      aria-label={`أكتر ${o.label}`}
                      onClick={() => step(o.key, 1, o.n)}
                      disabled={(counts[o.key] || 0) >= o.n}
                    >
                      +
                    </button>
                  </span>
                </div>
              ))}
            </div>

            {(() => {
              const essay = parts.find((o) => o.key === 'short_answer')
              const chosen = counts.short_answer || 0
              if (!essay || !essay.inExam || chosen <= essay.inExam) return null
              return (
                <p className="panel-note" style={{ marginTop: 8 }}>
                  الامتحان فيه {essay.inExam} سؤال مقالي، وفيه {essay.n - essay.inExam} كمان في بنك أسئلة المادة —
                  المحاولة هتضم {chosen} مقالي، والزيادة من البنك.
                </p>
              )
            })()}
            <p className="v2-type-note">
              {total === 0
                ? 'اختار عدد الأسئلة اللي عايزها من كل نوع — لازم سؤال واحد على الأقل.'
                : allFull
                  ? 'المحاولة بتضم الأنواع كلها مع بعض.'
                  : 'المحاولة هتضم الأنواع اللي عددها أكتر من صفر بس.'}
            </p>
            {data.exam.mode === 'exam' && (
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
