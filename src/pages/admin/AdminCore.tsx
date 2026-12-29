import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { formatPercent, relativeTime, RESOURCE_KINDS, STATUS_LABELS } from '../../lib/format'
import { Badge, EmptyState, ErrorNote, Icon, Loading, Modal, PageHead, SectionHead, useToast } from '../../components/ui'

type Overview = {
  counts: Record<string, number>
  recentAttempts: { id: string; status: string; percent: number; submitted_at: string; student_name: string; exam_title: string }[]
  recentContent: { kind: string; label: string; created_at: string; subject_name: string }[]
}

export function AdminOverviewPage() {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<Overview>('/admin/overview')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const c = data.counts

  return (
    <>
      <PageHead
        title="لوحة الإدارة"
        sub="حالة المحتوى والمحاولات، وكل ما يحتاج انتباهك."
        actions={
          <>
            <Link className="btn btn-ghost" to="/admin/questions">
              <Icon name="plus" />
              سؤال جديد
            </Link>
            <Link className="btn" to="/admin/subjects">
              <Icon name="layers" />
              إدارة المحتوى
            </Link>
          </>
        }
      />

      <div className="stat-row">
        <div className="stat">
          <div className="stat-label">مواد منشورة</div>
          <div className="stat-value num">{c.subjects_published || 0}</div>
        </div>
        <div className="stat">
          <div className="stat-label">أسئلة في البنك</div>
          <div className="stat-value num">{c.questions || 0}</div>
        </div>
        <div className="stat">
          <div className="stat-label">امتحانات منشورة</div>
          <div className="stat-value num">{c.exams_published || 0}</div>
        </div>
        <div className="stat">
          <div className="stat-label">محاولات الطلاب</div>
          <div className="stat-value num">{c.attempts || 0}</div>
        </div>
      </div>

      <div className="split" style={{ marginTop: 26 }}>
        <div>
          <SectionHead title="آخر المحاولات" link={<Link to="/admin/results">كل النتائج</Link>} />
          {data.recentAttempts.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>الطالب</th>
                    <th>الامتحان</th>
                    <th>النسبة</th>
                    <th>التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentAttempts.map((row) => (
                    <tr key={row.id}>
                      <td>{row.student_name}</td>
                      <td className="muted">{row.exam_title}</td>
                      <td className="num">{formatPercent(row.percent)}</td>
                      <td className="muted small">{relativeTime(row.submitted_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="لا محاولات بعد" text="أول ما طالب يسلّم امتحان هيظهر هنا." icon="chart" />
            </div>
          )}

          <SectionHead title="أحدث المحتوى" />
          {data.recentContent.length ? (
            <div className="rows">
              {data.recentContent.map((item, index) => (
                <div key={index} className="row-item">
                  <span className="row-main">
                    <span className="row-title" style={{ fontWeight: 400 }}>{item.label}</span>
                    <span className="row-meta">
                      <span>{item.kind === 'question' ? 'سؤال' : 'ملف'}</span>
                      <span>{item.subject_name}</span>
                      <span>{relativeTime(item.created_at)}</span>
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small">لسه مفيش محتوى مرفوع.</p>
          )}
        </div>

        <aside>
          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>يحتاج انتباهك</div>
            <dl className="kv">
              <dt>تصحيح يدوي</dt>
              <dd>
                {c.pending_grading ? (
                  <Link to="/admin/results?pending=1" style={{ color: 'var(--amber)' }}>
                    {c.pending_grading} محاولة
                  </Link>
                ) : (
                  'لا شيء'
                )}
              </dd>
              <dt>مواد كمسودة</dt>
              <dd className="num">{c.subjects_draft || 0}</dd>
              <dt>امتحانات كمسودة</dt>
              <dd className="num">{c.exams_draft || 0}</dd>
              <dt>طلبات كلمة مرور</dt>
              <dd className="num">{c.password_requests || 0}</dd>
              <dt>طلاب</dt>
              <dd className="num">{c.students || 0}</dd>
            </dl>
          </div>
          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 10 }}>اختصارات</div>
            <div style={{ display: 'grid', gap: 8 }}>
              <Link className="btn btn-ghost btn-block" to="/admin/subjects">
                المواد والفصول
              </Link>
              <Link className="btn btn-ghost btn-block" to="/admin/exams">
                بناء امتحان
              </Link>
              <Link className="btn btn-ghost btn-block" to="/admin/announcements">
                نشر إعلان
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}

type Subject = {
  id: string
  name: string
  name_en?: string
  code?: string
  description?: string
  semester_id?: string
  status: string
  chapters: number
  resources: number
  questions: number
  exams: number
  semester_name?: string
  year_name?: string
}

const emptySubject = { name: '', nameEn: '', code: '', description: '', semesterId: '', status: 'draft' }

export function AdminSubjectsPage() {
  const push = useToast()
  const [data, setData] = useState<{ subjects: Subject[]; semesters: { id: string; name: string; year_name: string }[] } | null>(null)
  const [form, setForm] = useState<any>(emptySubject)
  const [editing, setEditing] = useState<Subject | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api
      .get<{ subjects: Subject[]; semesters: { id: string; name: string; year_name: string }[] }>('/admin/subjects')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  useEffect(load, [load])

  const save = async () => {
    try {
      if (editing) await api.patch(`/admin/subjects/${editing.id}`, form)
      else await api.post('/admin/subjects', form)
      setOpen(false)
      setEditing(null)
      setForm(emptySubject)
      push(editing ? 'تم تحديث المادة' : 'تم إنشاء المادة')
      load()
    } catch (e: any) {
      push(e.message, 'error')
    }
  }

  return (
    <>
      <PageHead
        title="المواد والمحتوى"
        sub="أنشئ المواد واربطها بالترم، ثم أضف الفصول والملفات من صفحة كل مادة."
        actions={
          <button
            className="btn"
            onClick={() => {
              setEditing(null)
              setForm(emptySubject)
              setOpen(true)
            }}
          >
            <Icon name="plus" />
            مادة جديدة
          </button>
        }
      />

      {error && <div className="error-text">{error}</div>}
      {!data && !error && <Loading />}
      {data && !data.subjects.length && (
        <div className="panel">
          <EmptyState title="مفيش مواد" text="ابدأ بإنشاء أول مادة، وبعدها الفصول والملفات والأسئلة." icon="book" />
        </div>
      )}
      {data && data.subjects.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>المادة</th>
                <th>الترم</th>
                <th>الحالة</th>
                <th>فصول</th>
                <th>ملفات</th>
                <th>أسئلة</th>
                <th>امتحانات</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.subjects.map((subject) => (
                <tr key={subject.id}>
                  <td>
                    <Link to={`/admin/subjects/${subject.id}`}>{subject.name}</Link>
                    {subject.code && <span className="tiny muted"> · {subject.code}</span>}
                  </td>
                  <td className="muted small">{subject.semester_name ? `${subject.year_name} · ${subject.semester_name}` : '—'}</td>
                  <td>
                    <Badge tone={subject.status === 'published' ? 'ok' : ''}>{STATUS_LABELS[subject.status] || 'حالة'}</Badge>
                  </td>
                  <td className="num">{subject.chapters}</td>
                  <td className="num">{subject.resources}</td>
                  <td className="num">{subject.questions}</td>
                  <td className="num">{subject.exams}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      <Link className="btn btn-quiet btn-sm" to={`/admin/subjects/${subject.id}`}>
                        إدارة
                      </Link>
                      <button
                        className="btn btn-quiet btn-sm"
                        onClick={() => {
                          setEditing(subject)
                          setForm({
                            name: subject.name,
                            nameEn: subject.name_en || '',
                            code: subject.code || '',
                            description: subject.description || '',
                            semesterId: subject.semester_id || '',
                            status: subject.status,
                          })
                          setOpen(true)
                        }}
                      >
                        تعديل
                      </button>
                      <button
                        className="btn btn-quiet btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={async () => {
                          if (!confirm(`حذف «${subject.name}» وكل محتواها؟`)) return
                          try {
                            await api.del(`/admin/subjects/${subject.id}`)
                            push('تم حذف المادة')
                            load()
                          } catch (e: any) {
                            push(e.message, 'error')
                          }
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

      <Modal
        open={open}
        title={editing ? 'تعديل مادة' : 'مادة جديدة'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn" onClick={save}>
              حفظ
            </button>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">اسم المادة</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="row">
          <div className="field grow">
            <label className="label">كود المادة</label>
            <input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="اختياري" />
          </div>
          <div className="field grow">
            <label className="label">الاسم بالإنجليزية</label>
            <input className="input" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} placeholder="اختياري" />
          </div>
        </div>
        <div className="field">
          <label className="label">الوصف</label>
          <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="row">
          <div className="field grow">
            <label className="label">الترم</label>
            <select className="select" value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
              <option value="">بدون ترم</option>
              {(data?.semesters || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.year_name} — {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field grow">
            <label className="label">الحالة</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="draft">مسودة</option>
              <option value="published">منشور</option>
              <option value="archived">مؤرشف</option>
            </select>
          </div>
        </div>
      </Modal>
    </>
  )
}

type Chapter = { id: string; title: string; summary?: string; content?: string; source_note?: string; quiz_json?: string; glossary_json?: string; position: number; status: string; resources: number; questions: number }
type Resource = { id: string; title: string; kind: string; url: string; description?: string; chapter_id?: string; source_attribution?: string; status: string }

export function AdminSubjectWorkspacePage() {
  const { id } = useParams()
  const push = useToast()
  const [subject, setSubject] = useState<any>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [tab, setTab] = useState<'chapters' | 'resources'>('chapters')
  const [error, setError] = useState('')
  const [chapterOpen, setChapterOpen] = useState(false)
  const [chapterForm, setChapterForm] = useState<any>({ title: '', summary: '', content: '', sourceNote: '', quizJson: '', glossaryJson: '', status: 'published', position: 0 })
  const [chapterEditId, setChapterEditId] = useState<string | null>(null)
  const [resourceOpen, setResourceOpen] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [bulkKind, setBulkKind] = useState('lecture')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [resourceForm, setResourceForm] = useState<any>({ title: '', kind: 'summary', url: '', description: '', chapterId: '', sourceAttribution: '', status: 'published' })

  const load = useCallback(async () => {
    if (!id) return
    try {
      const [subjectRes, chaptersRes, resourcesRes] = await Promise.all([
        api.get<any>(`/subjects/${id}`).catch(() => null),
        api.get<{ chapters: Chapter[] }>(`/admin/chapters?subject=${id}`),
        api.get<{ resources: Resource[] }>(`/admin/resources?subject=${id}`),
      ])
      setSubject(subjectRes?.subject || null)
      setChapters(chaptersRes.chapters)
      setResources(resourcesRes.resources)
    } catch (e: any) {
      setError(e.message)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <>
      <PageHead
        title={subject?.name || 'إدارة المادة'}
        sub="الفصول والملفات الخاصة بالمادة."
        actions={
          <>
            <Link className="btn btn-ghost" to={`/admin/questions?subject=${id}`}>
              بنك الأسئلة
            </Link>
            <Link className="btn btn-ghost" to={`/admin/exams?subject=${id}`}>
              الامتحانات
            </Link>
            <Link className="btn btn-quiet" to="/admin/subjects">
              رجوع
            </Link>
          </>
        }
      />

      <div className="tabs">
        <button className={`tab ${tab === 'chapters' ? 'active' : ''}`} onClick={() => setTab('chapters')}>
          الفصول ({chapters.length})
        </button>
        <button className={`tab ${tab === 'resources' ? 'active' : ''}`} onClick={() => setTab('resources')}>
          الملفات ({resources.length})
        </button>
      </div>

      {error && <div className="error-text">{error}</div>}

      {tab === 'chapters' && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <button
              className="btn"
              onClick={() => {
                setChapterForm({ title: '', summary: '', content: '', sourceNote: '', quizJson: '', glossaryJson: '', status: 'published', position: chapters.length })
                setChapterEditId(null)
                setChapterOpen(true)
              }}
            >
              <Icon name="plus" />
              فصل جديد
            </button>
          </div>
          {chapters.length ? (
            <div className="rows">
              {chapters.map((chapter) => (
                <div key={chapter.id} className="row-item">
                  <span className="row-main">
                    <span className="row-title">
                      {chapter.title}
                      <Badge tone={chapter.status === 'published' ? 'ok' : ''}>{STATUS_LABELS[chapter.status] || 'حالة'}</Badge>
                    </span>
                    {chapter.summary && <span className="row-meta"><span>{chapter.summary.slice(0, 140)}</span></span>}
                    <span className="row-meta">
                      <span>{chapter.resources} ملف</span>
                      <span>{chapter.questions} سؤال</span>
                    </span>
                  </span>
                  <span className="row-side">
                    <button
                      className="btn btn-quiet btn-sm"
                      onClick={() => {
                        setChapterForm({
                          title: chapter.title,
                          summary: chapter.summary || '',
                          content: chapter.content || '',
                          sourceNote: chapter.source_note || '',
                          quizJson: chapter.quiz_json || '',
                          glossaryJson: chapter.glossary_json || '',
                          status: chapter.status,
                          position: chapter.position,
                        })
                        setChapterEditId(chapter.id)
                        setChapterOpen(true)
                      }}
                    >
                      تعديل
                    </button>
                    <button
                      className="btn btn-quiet btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={async () => {
                        if (!confirm('حذف الفصل؟')) return
                        await api.del(`/admin/chapters/${chapter.id}`)
                        load()
                      }}
                    >
                      حذف
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="مفيش فصول" text="ضيف الفصول الأول عشان تربط بيها الملفات والأسئلة." icon="layers" />
            </div>
          )}
        </>
      )}

      {tab === 'resources' && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <button
              className="btn"
              onClick={() => {
                setResourceForm({ title: '', kind: 'summary', url: '', description: '', chapterId: '', sourceAttribution: '', status: 'published' })
                setResourceOpen(true)
              }}
            >
              <Icon name="plus" />
              ملف جديد
            </button>
            <button className="btn btn-ghost" onClick={() => setBulkOpen(true)}>
              إضافة محاضرات بالجملة
            </button>
          </div>
          {resources.length ? (
            <div className="rows">
              {resources.map((resource) => (
                <div key={resource.id} className="row-item">
                  <span className="row-main">
                    <span className="row-title">
                      {resource.title}
                      <Badge>{RESOURCE_KINDS[resource.kind] || 'ملف'}</Badge>
                    </span>
                    <span className="row-meta">
                      <span style={{ direction: 'ltr', textAlign: 'right', maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis' }}>{resource.url}</span>
                      {resource.source_attribution && <span>المصدر: {resource.source_attribution}</span>}
                    </span>
                  </span>
                  <span className="row-side">
                    <button
                      className="btn btn-quiet btn-sm"
                      style={{ color: 'var(--danger)' }}
                      onClick={async () => {
                        if (!confirm('حذف الملف؟')) return
                        await api.del(`/admin/resources/${resource.id}`)
                        load()
                      }}
                    >
                      حذف
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="مفيش ملفات" text="أضف روابط الملخصات والمراجعات مع ذكر المصدر." icon="file" />
            </div>
          )}
        </>
      )}

      <Modal
        open={chapterOpen}
        wide
        title={chapterEditId ? 'تعديل الفصل' : 'فصل جديد'}
        onClose={() => setChapterOpen(false)}
        footer={
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  const payload = { ...chapterForm, quiz_json: chapterForm.quizJson, glossary_json: chapterForm.glossaryJson }
                  if (chapterEditId) await api.patch(`/admin/chapters/${chapterEditId}`, payload)
                  else await api.post('/admin/chapters', { ...payload, subjectId: id })
                  setChapterOpen(false)
                  setChapterEditId(null)
                  push(chapterEditId ? 'تم تحديث الفصل' : 'تم إضافة الفصل')
                  load()
                } catch (e: any) {
                  push(e.message, 'error')
                }
              }}
            >
              حفظ
            </button>
            <button className="btn btn-ghost" onClick={() => setChapterOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">عنوان الفصل</label>
          <input className="input" value={chapterForm.title} onChange={(e) => setChapterForm({ ...chapterForm, title: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">ملخص قصير (يظهر في قائمة الفصول)</label>
          <textarea className="textarea" style={{ minHeight: 70 }} value={chapterForm.summary} onChange={(e) => setChapterForm({ ...chapterForm, summary: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">المصدر</label>
          <input className="input" value={chapterForm.sourceNote} onChange={(e) => setChapterForm({ ...chapterForm, sourceNote: e.target.value })} placeholder="مثال: محاضرة 1 — قانون" />
        </div>
        <div className="field">
          <label className="label">شرح الفصل</label>
          <textarea
            className="textarea"
            style={{ minHeight: 260, fontFamily: 'var(--mono)', fontSize: 13.5, direction: 'rtl' }}
            value={chapterForm.content}
            onChange={(e) => setChapterForm({ ...chapterForm, content: e.target.value })}
            placeholder={'## عنوان فرعي\nنص الشرح…\n\n- نقطة أولى\n- نقطة ثانية\n\n### تعريف\n**المصطلح**: المعنى…'}
          />
          <span className="hint">يدعم ## للعناوين، - للقوائم، **غامق**، &gt; للاقتباس.</span>
        </div>
        <div className="field">
          <label className="label">أسئلة الفصل (JSON)</label>
          <textarea
            className="textarea"
            style={{ minHeight: 120, fontFamily: 'var(--mono)', fontSize: 12.5, direction: 'ltr' }}
            value={chapterForm.quizJson}
            onChange={(e) => setChapterForm({ ...chapterForm, quizJson: e.target.value })}
            placeholder={'[{"id":"q1","section":"عنوان القسم","q":"السؤال","options":["أ","ب"],"correct":0,"explain":"التفسير"}]'}
          />
          <span className="hint">section = عنوان القسم لعرض السؤال بعده، أو null لأسئلة «راجع نفسك». الإجابات لا تُرسل للطالب قبل الإجابة.</span>
        </div>
        <div className="field">
          <label className="label">مصطلحات الفصل (JSON)</label>
          <textarea
            className="textarea"
            style={{ minHeight: 80, fontFamily: 'var(--mono)', fontSize: 12.5, direction: 'ltr' }}
            value={chapterForm.glossaryJson}
            onChange={(e) => setChapterForm({ ...chapterForm, glossaryJson: e.target.value })}
            placeholder={'[{"term":"القانون","def":"التعريف"}]'}
          />
        </div>
        <div className="field">
          <label className="label">الترتيب</label>
          <input className="input" type="number" value={chapterForm.position} onChange={(e) => setChapterForm({ ...chapterForm, position: Number(e.target.value) })} />
        </div>
      </Modal>

      <Modal
        open={resourceOpen}
        title="ملف جديد"
        onClose={() => setResourceOpen(false)}
        footer={
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await api.post('/admin/resources', { ...resourceForm, subjectId: id })
                  setResourceOpen(false)
                  push('تم إضافة الملف')
                  load()
                } catch (e: any) {
                  push(e.message, 'error')
                }
              }}
            >
              حفظ
            </button>
            <button className="btn btn-ghost" onClick={() => setResourceOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">العنوان</label>
          <input className="input" value={resourceForm.title} onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">الرابط (PDF أو Drive)</label>
          <input className="input" style={{ direction: 'ltr' }} value={resourceForm.url} onChange={(e) => setResourceForm({ ...resourceForm, url: e.target.value })} placeholder="https://…" />
          <span className="hint">الملفات تُستضاف على رابط خارجي حاليًا، مع ذكر المصدر.</span>
        </div>
        <div className="row">
          <div className="field grow">
            <label className="label">النوع</label>
            <select className="select" value={resourceForm.kind} onChange={(e) => setResourceForm({ ...resourceForm, kind: e.target.value })}>
              {Object.entries(RESOURCE_KINDS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field grow">
            <label className="label">الفصل</label>
            <select className="select" value={resourceForm.chapterId} onChange={(e) => setResourceForm({ ...resourceForm, chapterId: e.target.value })}>
              <option value="">بدون فصل</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="label">المصدر</label>
          <input className="input" value={resourceForm.sourceAttribution} onChange={(e) => setResourceForm({ ...resourceForm, sourceAttribution: e.target.value })} placeholder="مثال: شيت المحاضرة / كتاب المادة" />
        </div>
        <div className="field">
          <label className="label">وصف قصير</label>
          <textarea className="textarea" value={resourceForm.description} onChange={(e) => setResourceForm({ ...resourceForm, description: e.target.value })} />
        </div>
        <ErrorNote>{''}</ErrorNote>
      </Modal>

      <Modal
        open={bulkOpen}
        title="إضافة محاضرات/ملفات بالجملة"
        onClose={() => setBulkOpen(false)}
        wide
        footer={
          <>
            <button
              className="btn"
              disabled={bulkBusy}
              onClick={async () => {
                const lines = bulkText
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean)
                if (!lines.length) {
                  push('الصق سطرًا واحدًا على الأقل', 'error')
                  return
                }
                setBulkBusy(true)
                let added = 0
                const failed: string[] = []
                for (const line of lines) {
                  const [rawTitle, rawUrl] = line.split('|').map((part) => (part || '').trim())
                  const url = rawUrl || rawTitle
                  const title = rawUrl ? rawTitle : rawTitle
                  if (!/^https?:\/\//i.test(url)) {
                    failed.push(title)
                    continue
                  }
                  try {
                    await api.post('/admin/resources', { subjectId: id, kind: bulkKind, title, url, status: 'published' })
                    added++
                  } catch {
                    failed.push(title)
                  }
                }
                setBulkBusy(false)
                setBulkText('')
                setBulkOpen(false)
                push(`تمت إضافة ${added} ملف${failed.length ? ` — فشل ${failed.length}` : ''}`, failed.length ? 'error' : 'ok')
                load()
              }}
            >
              {bulkBusy ? 'جارٍ الإضافة…' : 'إضافة الكل'}
            </button>
            <button className="btn btn-ghost" onClick={() => setBulkOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">النوع</label>
          <select className="select" value={bulkKind} onChange={(e) => setBulkKind(e.target.value)}>
            {Object.entries(RESOURCE_KINDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label">سطر لكل ملف: العنوان | الرابط</label>
          <textarea
            className="textarea"
            style={{ minHeight: 160 }}
            placeholder={'المحاضرة الأولى | https://drive.google.com/...\nالمحاضرة الثانية | https://drive.google.com/...'}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          />
          <span className="hint">لو حطيت الرابط بس، هيستخدم الرابط كعنوان مؤقتًا ويمكن تعديله بعدين.</span>
        </div>
      </Modal>
    </>
  )
}
