import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { DIFFICULTY, EXAM_MODES, QUESTION_TYPES, STATUS_LABELS, minutesLabel } from '../../lib/format'
import { Badge, EmptyState, Icon, Loading, Modal, PageHead, useToast } from '../../components/ui'

type Question = {
  id: string
  subject_id: string
  chapter_id?: string
  type: string
  text: string
  difficulty: string
  explanation?: string
  source?: string
  objective?: string
  topic?: string
  status: string
  subject_name: string
  chapter_title?: string
  used_in_exams: number
}

const TYPES = Object.entries(QUESTION_TYPES)

function QuestionEditor({ open, onClose, onSaved, subjects, chapters, initial }: any) {
  const push = useToast()
  const [form, setForm] = useState<any>({
    subjectId: subjects[0]?.id || '',
    chapterId: '',
    type: 'mcq',
    text: '',
    difficulty: 'medium',
    explanation: '',
    imageUrl: '',
    source: '',
    objective: '',
    topic: '',
    status: 'published',
    options: [
      { text: '', isCorrect: true },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
    ],
    pairs: [
      { left: '', right: '' },
      { left: '', right: '' },
    ],
    correctTrue: true,
  })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    if (initial) {
      setForm({
        subjectId: initial.subject_id,
        chapterId: initial.chapter_id || '',
        type: initial.type,
        text: initial.text,
        difficulty: initial.difficulty,
        explanation: initial.explanation || '',
        imageUrl: initial.image_url || '',
        source: initial.source || '',
        objective: initial.objective || '',
        topic: initial.topic || '',
        status: initial.status,
        options: (initial.options || []).map((o: any) => ({ text: o.text, isCorrect: !!o.is_correct })),
        pairs: (initial.pairs || []).map((p: any) => ({ left: p.left_text, right: p.right_text })),
        correctTrue: (initial.options || []).find((o: any) => o.is_correct)?.text === 'صح',
      })
    }
  }, [open, initial])

  const save = async () => {
    setBusy(true)
    try {
      const payload: any = { ...form }
      if (form.type === 'true_false') payload.options = []
      if (form.type === 'matching') payload.options = []
      if (initial) await api.patch(`/admin/questions/${initial.id}`, payload)
      else await api.post('/admin/questions', payload)
      push(initial ? 'تم تحديث السؤال' : 'تم إضافة السؤال')
      onSaved()
      onClose()
    } catch (e: any) {
      push(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const filteredChapters = chapters.filter((c: any) => !form.subjectId || c.subject_id === form.subjectId)

  return (
    <Modal
      open={open}
      title={initial ? 'تعديل سؤال' : 'سؤال جديد'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn" onClick={save} disabled={busy}>
            {busy ? 'جارٍ الحفظ…' : 'حفظ'}
          </button>
          <button className="btn btn-ghost" onClick={onClose}>
            إلغاء
          </button>
        </>
      }
    >
      <div className="row">
        <div className="field grow">
          <label className="label">المادة</label>
          <select className="select" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value, chapterId: '' })} disabled={!!initial}>
            {subjects.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field grow">
          <label className="label">الفصل</label>
          <select className="select" value={form.chapterId} onChange={(e) => setForm({ ...form, chapterId: e.target.value })}>
            <option value="">بدون فصل</option>
            {filteredChapters.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="row">
        <div className="field grow">
          <label className="label">نوع السؤال</label>
          <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field grow">
          <label className="label">الصعوبة</label>
          <select className="select" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
            {Object.entries(DIFFICULTY).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label className="label">نص السؤال</label>
        <textarea className="textarea" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
      </div>

      {form.type === 'true_false' && (
        <div className="field">
          <label className="label">الإجابة الصحيحة</label>
          <div className="row">
            <label className="checkline">
              <input type="radio" checked={form.correctTrue === true} onChange={() => setForm({ ...form, correctTrue: true })} /> صح
            </label>
            <label className="checkline">
              <input type="radio" checked={form.correctTrue === false} onChange={() => setForm({ ...form, correctTrue: false })} /> خطأ
            </label>
          </div>
        </div>
      )}

      {(form.type === 'mcq' || form.type === 'multi_select') && (
        <div className="field">
          <label className="label">الخيارات (حدد الصحيح)</label>
          {form.options.map((option: any, index: number) => (
            <div className="row" key={index} style={{ marginBottom: 6 }}>
              <input
                className="input grow"
                value={option.text}
                onChange={(e) => {
                  const next = [...form.options]
                  next[index] = { ...option, text: e.target.value }
                  setForm({ ...form, options: next })
                }}
                placeholder={`خيار ${index + 1}`}
              />
              <label className="checkline">
                <input
                  type={form.type === 'mcq' ? 'radio' : 'checkbox'}
                  checked={option.isCorrect}
                  onChange={() => {
                    const next = form.options.map((o: any, i: number) => ({
                      ...o,
                      isCorrect: form.type === 'mcq' ? i === index : i === index ? !o.isCorrect : o.isCorrect,
                    }))
                    setForm({ ...form, options: next })
                  }}
                />
                صحيح
              </label>
              <button className="btn btn-quiet btn-sm" onClick={() => setForm({ ...form, options: form.options.filter((_: any, i: number) => i !== index) })}>
                <Icon name="x" />
              </button>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, options: [...form.options, { text: '', isCorrect: false }] })}>
            <Icon name="plus" />
            خيار
          </button>
        </div>
      )}

      {form.type === 'short_answer' && (
        <div className="field">
          <label className="label">الإجابات المقبولة (تصحيح تلقائي) — سيبها فاضية لو مقالي</label>
          {form.options.map((option: any, index: number) => (
            <div className="row" key={index} style={{ marginBottom: 6 }}>
              <input
                className="input grow"
                value={option.text}
                onChange={(e) => {
                  const next = [...form.options]
                  next[index] = { text: e.target.value, isCorrect: true }
                  setForm({ ...form, options: next })
                }}
                placeholder="إجابة مقبولة"
              />
              <button className="btn btn-quiet btn-sm" onClick={() => setForm({ ...form, options: form.options.filter((_: any, i: number) => i !== index) })}>
                <Icon name="x" />
              </button>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, options: [...form.options, { text: '', isCorrect: true }] })}>
            <Icon name="plus" />
            إجابة مقبولة
          </button>
          <span className="hint">لو سيبتها فاضية، السؤال يتصحح يدويًا.</span>
        </div>
      )}

      {form.type === 'matching' && (
        <div className="field">
          <label className="label">أزواج المطابقة</label>
          {form.pairs.map((pair: any, index: number) => (
            <div className="row" key={index} style={{ marginBottom: 6 }}>
              <input
                className="input grow"
                value={pair.left}
                onChange={(e) => {
                  const next = [...form.pairs]
                  next[index] = { ...pair, left: e.target.value }
                  setForm({ ...form, pairs: next })
                }}
                placeholder="العنصر"
              />
              <input
                className="input grow"
                value={pair.right}
                onChange={(e) => {
                  const next = [...form.pairs]
                  next[index] = { ...pair, right: e.target.value }
                  setForm({ ...form, pairs: next })
                }}
                placeholder="المطابق"
              />
              <button className="btn btn-quiet btn-sm" onClick={() => setForm({ ...form, pairs: form.pairs.filter((_: any, i: number) => i !== index) })}>
                <Icon name="x" />
              </button>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, pairs: [...form.pairs, { left: '', right: '' }] })}>
            <Icon name="plus" />
            زوج
          </button>
        </div>
      )}

      <div className="field">
        <label className="label">صورة السؤال (سلايد الشرح)</label>
        {form.imageUrl ? (
          <div className="q-image-edit">
            <img src={form.imageUrl} alt="صورة السؤال" />
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setForm({ ...form, imageUrl: '' })}>
              شيل الصورة
            </button>
          </div>
        ) : (
          <input
            className="input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const file = e.target.files && e.target.files[0]
              if (!file) return
              try {
                const dataUrl = await fileToDataUrl(file)
                setForm({ ...form, imageUrl: dataUrl })
              } catch (err: any) {
                push(err.message || 'مش قادر أقرا الصورة', 'error')
              }
            }}
          />
        )}
        <span className="tiny muted">بتظهر مع السؤال في المراجعة، والصورة بتتصغّر تلقائيًا قبل الحفظ.</span>
      </div>

      <div className="field">
        <label className="label">التفسير / الإجابة النموذجية (للأسئلة المقالية)</label>
        <textarea className="textarea" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
      </div>
      <div className="row">
        <div className="field grow">
          <label className="label">المصدر</label>
          <input className="input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
        </div>
        <div className="field grow">
          <label className="label">الهدف التعليمي</label>
          <input className="input" value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} />
        </div>
      </div>
    </Modal>
  )
}

export function AdminQuestionsPage() {
  const [params] = useSearchParams()
  const push = useToast()
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [subjects, setSubjects] = useState<any[]>([])
  const [chapters, setChapters] = useState<any[]>([])
  const [filters, setFilters] = useState({ subject: params.get('subject') || '', type: '', difficulty: '', q: '' })
  const [open, setOpen] = useState(false)
  const [initial, setInitial] = useState<any>(null)

  const load = useCallback(() => {
    api.get<{ questions: Question[] }>(`/admin/questions${qs(filters)}`).then((res) => setQuestions(res.questions))
  }, [filters])

  useEffect(() => {
    api.get<{ subjects: any[] }>('/admin/subjects').then((res) => setSubjects(res.subjects))
    api.get<{ chapters: any[] }>('/admin/chapters').then((res) => setChapters(res.chapters))
  }, [])

  useEffect(load, [load])

  return (
    <>
      <PageHead
        title="بنك الأسئلة"
        sub="خمسة أنواع من الأسئلة: اختيار من متعدد، صح/خطأ، اختيار متعدد، إجابة قصيرة، ومطابقة."
        actions={
          <button
            className="btn"
            onClick={() => {
              setInitial(null)
              setOpen(true)
            }}
          >
            <Icon name="plus" />
            سؤال جديد
          </button>
        }
      />

      <div className="row" style={{ marginBottom: 16 }}>
        <select className="select" style={{ maxWidth: 220 }} value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}>
          <option value="">كل المواد</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select className="select" style={{ maxWidth: 180 }} value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
          <option value="">كل الأنواع</option>
          {TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select className="select" style={{ maxWidth: 150 }} value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}>
          <option value="">كل الصعوبات</option>
          {Object.entries(DIFFICULTY).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <input className="input grow" placeholder="بحث في نص السؤال…" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
      </div>

      {!questions && <Loading />}
      {questions && !questions.length && (
        <div className="panel">
          <EmptyState title="مفيش أسئلة" text="ابدأ بإضافة أسئلة للمادة، وبعدها تقدر تبني امتحان منها." icon="target" />
        </div>
      )}
      {questions && questions.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>السؤال</th>
                <th>النوع</th>
                <th>الصعوبة</th>
                <th>المادة / الفصل</th>
                <th>في امتحانات</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {questions.map((question) => (
                <tr key={question.id}>
                  <td style={{ maxWidth: 420 }}>{question.text}</td>
                  <td>
                    <Badge>{QUESTION_TYPES[question.type] || 'سؤال'}</Badge>
                  </td>
                  <td className="muted small">{DIFFICULTY[question.difficulty] || 'متوسط'}</td>
                  <td className="muted small">
                    {question.subject_name}
                    {question.chapter_title ? ` · ${question.chapter_title}` : ''}
                  </td>
                  <td className="num">{question.used_in_exams}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <button
                        className="btn btn-quiet btn-sm"
                        onClick={async () => {
                          const res = await api.get<{ question: any }>(`/admin/questions/${question.id}`)
                          setInitial(res.question)
                          setOpen(true)
                        }}
                      >
                        تعديل
                      </button>
                      <button
                        className="btn btn-quiet btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={async () => {
                          if (!confirm('حذف السؤال؟')) return
                          await api.del(`/admin/questions/${question.id}`)
                          push('تم الحذف')
                          load()
                        }}
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <QuestionEditor open={open} onClose={() => setOpen(false)} onSaved={load} subjects={subjects} chapters={chapters} initial={initial} />
    </>
  )
}

type Exam = {
  id: string
  subject_id: string
  title: string
  mode: string
  duration_minutes: number
  pass_score: number
  status: string
  question_count: number
  attempt_count: number
  subject_name: string
}

export function AdminExamsPage() {
  const [params] = useSearchParams()
  const push = useToast()
  const [exams, setExams] = useState<Exam[] | null>(null)
  const [subjects, setSubjects] = useState<any[]>([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<any>({ subjectId: params.get('subject') || '', title: '', mode: 'exam', durationMinutes: 30, passScore: 60, status: 'draft', randomizeQuestions: true, randomizeOptions: true })

  const load = useCallback(() => {
    api.get<{ exams: Exam[] }>(`/admin/exams${qs({ subject: params.get('subject') || '' })}`).then((res) => setExams(res.exams))
  }, [params])

  useEffect(() => {
    api.get<{ subjects: any[] }>('/admin/subjects').then((res) => setSubjects(res.subjects))
  }, [])
  useEffect(load, [load])

  return (
    <>
      <PageHead
        title="الامتحانات"
        sub="أنشئ امتحانًا، اختر الأسئلة تلقائيًا بالتصفية أو يدويًا، ثم انشره للطلاب."
        actions={
          <button className="btn" onClick={() => setOpen(true)}>
            <Icon name="plus" />
            امتحان جديد
          </button>
        }
      />

      {!exams && <Loading />}
      {exams && !exams.length && (
        <div className="panel">
          <EmptyState title="مفيش امتحانات" text="ابدأ بإنشاء امتحان واختيار أسئلته من بنك الأسئلة." icon="exam" />
        </div>
      )}
      {exams && exams.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>الامتحان</th>
                <th>المادة</th>
                <th>النمط</th>
                <th>المدة</th>
                <th>أسئلة</th>
                <th>محاولات</th>
                <th>الحالة</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr key={exam.id}>
                  <td>
                    <Link to={`/admin/exams/${exam.id}`}>{exam.title}</Link>
                  </td>
                  <td className="muted small">{exam.subject_name}</td>
                  <td className="small">{EXAM_MODES[exam.mode]}</td>
                  <td className="small">{minutesLabel(exam.duration_minutes)}</td>
                  <td className="num">{exam.question_count}</td>
                  <td className="num">{exam.attempt_count}</td>
                  <td>
                    <Badge tone={exam.status === 'published' ? 'ok' : ''}>{STATUS_LABELS[exam.status] || 'حالة'}</Badge>
                  </td>
                  <td>
                    <Link className="btn btn-quiet btn-sm" to={`/admin/exams/${exam.id}`}>
                      تحرير
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title="امتحان جديد"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  const res = await api.post<{ id: string }>('/admin/exams', form)
                  setOpen(false)
                  push('تم إنشاء الامتحان — أضف الأسئلة الآن')
                  window.location.href = `/admin/exams/${res.id}`
                } catch (e: any) {
                  push(e.message, 'error')
                }
              }}
            >
              إنشاء
            </button>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">المادة</label>
          <select className="select" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
            <option value="">اختر مادة…</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label">العنوان</label>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="row">
          <div className="field grow">
            <label className="label">النمط</label>
            <select className="select" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="exam">امتحان</option>
              <option value="practice">تدريب (إجابة فورية)</option>
              <option value="revision">مراجعة</option>
            </select>
          </div>
          <div className="field grow">
            <label className="label">المدة (دقيقة)</label>
            <input className="input" type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
          </div>
          <div className="field grow">
            <label className="label">النجاح ٪</label>
            <input className="input" type="number" value={form.passScore} onChange={(e) => setForm({ ...form, passScore: Number(e.target.value) })} />
          </div>
        </div>
      </Modal>
    </>
  )
}

export function AdminExamEditorPage() {
  const { id } = useParams()
  const push = useToast()
  const [exam, setExam] = useState<any>(null)
  const [questions, setQuestions] = useState<any[]>([])
  const [auto, setAuto] = useState({ count: 10, difficulty: '', type: '' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    if (!id) return
    api.get<{ exam: any; questions: any[] }>(`/admin/exams/${id}`).then((res) => {
      setExam(res.exam)
      setQuestions(res.questions)
    })
  }, [id])

  useEffect(load, [load])

  if (!exam) return <Loading />

  const patch = async (payload: any) => {
    try {
      await api.patch(`/admin/exams/${id}`, payload)
      push('تم الحفظ')
      load()
    } catch (e: any) {
      push(e.message, 'error')
    }
  }

  return (
    <>
      <PageHead
        title={exam.title}
        sub={`${exam.question_count ?? questions.length} سؤال · ${EXAM_MODES[exam.mode]}`}
        actions={
          <>
            <button className="btn btn-ghost" onClick={() => patch({ status: exam.status === 'published' ? 'draft' : 'published' })}>
              {exam.status === 'published' ? 'إلغاء النشر' : 'نشر الامتحان'}
            </button>
            <Link className="btn btn-quiet" to="/admin/exams">
              رجوع
            </Link>
          </>
        }
      />

      <div className="split">
        <div>
          <div className="section-head">
            <h2>الأسئلة</h2>
            <span className="meta">{questions.length}</span>
          </div>
          {questions.length ? (
            <div className="rows">
              {questions.map((question, index) => (
                <div key={question.id} className="row-item">
                  <span className="row-index num">{index + 1}</span>
                  <span className="row-main">
                    <span className="row-title" style={{ fontWeight: 400 }}>{question.text}</span>
                    <span className="row-meta">
                      <span>{QUESTION_TYPES[question.type] || 'سؤال'}</span>
                      {question.chapter_title && <span>{question.chapter_title}</span>}
                    </span>
                  </span>
                  <span className="row-side">
                    <button
                      className="btn btn-quiet btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => patch({ questionIds: questions.filter((q) => q.id !== question.id).map((q) => q.id) })}
                    >
                      إزالة
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="مفيش أسئلة في الامتحان" text="استخدم الاختيار التلقائي بالتصفية لإضافة أسئلة من بنك أسئلة المادة." icon="target" />
            </div>
          )}
        </div>

        <aside>
          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>اختيار تلقائي</div>
            <div className="field">
              <label className="label">عدد الأسئلة</label>
              <input className="input" type="number" value={auto.count} onChange={(e) => setAuto({ ...auto, count: Number(e.target.value) })} />
            </div>
            <div className="field">
              <label className="label">الصعوبة</label>
              <select className="select" value={auto.difficulty} onChange={(e) => setAuto({ ...auto, difficulty: e.target.value })}>
                <option value="">أي صعوبة</option>
                {Object.entries(DIFFICULTY).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">النوع</label>
              <select className="select" value={auto.type} onChange={(e) => setAuto({ ...auto, type: e.target.value })}>
                <option value="">أي نوع</option>
                {TYPES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="btn btn-block"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  const res = await api.post<{ added: number }>(`/admin/exams/${id}/auto-select`, auto)
                  push(`تمت إضافة ${res.added} سؤال`)
                  load()
                } catch (e: any) {
                  push(e.message, 'error')
                } finally {
                  setBusy(false)
                }
              }}
            >
              أضف أسئلة
            </button>
          </div>

          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 10 }}>إعدادات الامتحان</div>
            <div className="field">
              <label className="label">المدة (دقيقة)</label>
              <input className="input" type="number" defaultValue={exam.duration_minutes} onBlur={(e) => patch({ durationMinutes: Number(e.target.value) })} />
            </div>
            <div className="field">
              <label className="label">درجة النجاح ٪</label>
              <input className="input" type="number" defaultValue={exam.pass_score} onBlur={(e) => patch({ passScore: Number(e.target.value) })} />
            </div>
            <label className="checkline" style={{ marginBottom: 6 }}>
              <input type="checkbox" defaultChecked={!!exam.randomize_questions} onChange={(e) => patch({ randomizeQuestions: e.target.checked })} />
              ترتيب عشوائي للأسئلة
            </label>
            <label className="checkline">
              <input type="checkbox" defaultChecked={!!exam.randomize_options} onChange={(e) => patch({ randomizeOptions: e.target.checked })} />
              ترتيب عشوائي للخيارات
            </label>
            <div className="divider" />
            <Link className="btn btn-ghost btn-block" to={`/exams/${exam.id}`}>
              معاينة كطالب
            </Link>
          </div>
        </aside>
      </div>
    </>
  )
}


/* صورة السؤال: بنصغّرها في المتصفح قبل الحفظ عشان الصف يفضل خفيف —
   من غير أي خدمة تخزين أو رفع خارجي. */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
      reject(new Error('اختار صورة PNG أو JPG أو WebP'))
      return
    }
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('مش قادر أقرا الصورة'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('الصورة مش صالحة'))
      img.onload = () => {
        const max = 1400
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('مش قادر أجهّز الصورة'))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
        if (dataUrl.length > 850_000) {
          reject(new Error('الصورة لسه كبيرة بعد التصغير — جرّب صورة أصغر'))
          return
        }
        resolve(dataUrl)
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}
