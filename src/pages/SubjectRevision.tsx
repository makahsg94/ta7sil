import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { EXAM_MODES, formatPercent, minutesLabel } from '../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead } from '../components/ui'

type ChapterRef = { id: string; title: string; summary?: string; position: number }
type BankItem = { id: string; text: string; type?: string; answer?: string }
type BankGroup = { topic: string; source: string; items: BankItem[] }
type ExamRow = {
  id: string
  title: string
  description?: string
  mode: string
  duration_minutes: number
  pass_score: number
  question_count: number
  attempts: number
  record_percent?: number
}
type Revision = {
  subject: { id: string; name: string; code?: string; semester_name?: string; year_name?: string }
  revision: { intro?: string; finalNotes: string[]; sourceNote?: string } | null
  parts: { title: string; subtitle?: string; chapters: ChapterRef[] }[]
  chapters: ChapterRef[]
  definitions: { chapter_id: string; chapter_title: string; term: string; def: string }[]
  bank: BankGroup[]
  exams: ExamRow[]
}
type Solution = {
  position: number
  id: string
  text: string
  type: string
  explanation?: string
  source?: string
  chapter_title?: string
  options: { text: string; is_correct: boolean }[]
}

const SECTIONS = [
  { id: 'map', label: 'خريطة المادة' },
  { id: 'board', label: 'السبورة بالصوت' },
  { id: 'definitions', label: 'التعريفات' },
  { id: 'bank', label: 'بنك الأسئلة' },
  { id: 'notes', label: 'المراجعة النهائية' },
  { id: 'exams', label: 'الامتحانات التدريبية' },
]

function Counter({ value, total }: { value: number; total: number }) {
  return (
    <span className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
      {value} / {total}
    </span>
  )
}


/** السبورة بالصوت: تشغيل متتابع لمقاطع الفصل (١، ٢، ٣…) لغاية آخر مقطع موجود. */
function NarratedBoard({ chapters }: { chapters: ChapterRef[] }) {
  const [active, setActive] = useState<{ id: string; clip: number } | null>(null)
  const [heard, setHeard] = useState<Record<string, number>>({})
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const element = audioRef.current
    if (!element || !active) return
    element.src = `/board/${active.id}/${active.clip}.mp3`
    element.load()
    element.play().catch(() => setActive(null))
  }, [active])

  if (!chapters.length) {
    return (
      <div className="panel">
        <EmptyState title="مفيش فصول منشورة" text="السبورة بالصوت بتتولّد من فصول المادة المنشورة." icon="layers" />
      </div>
    )
  }

  return (
    <div className="panel">
      <div className="rows">
        {chapters.map((c) => {
          const playing = active?.id === c.id
          const doneClips = heard[c.id] || 0
          return (
            <div key={c.id} className="row-item board-row">
              <span className="row-index num">{String(c.position).padStart(2, '0')}</span>
              <span className="row-main">
                <span className="row-title">{c.title}</span>
                <span className="row-meta">
                  {playing
                    ? `بيتشغّل دلوقتي — مقطع ${active!.clip}`
                    : doneClips
                      ? `اتسمع بالكامل — ${doneClips} مقطع`
                      : 'شرح صوتي على السبورة'}
                </span>
              </span>
              <span className="row-side" style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${playing ? 'btn-ghost' : ''}`}
                  onClick={() => setActive(playing ? null : { id: c.id, clip: 1 })}
                  aria-pressed={playing}
                >
                  <Icon name={playing ? 'x' : 'play'} />
                  {playing ? 'إيقاف' : 'تشغيل'}
                </button>
                <Link className="btn btn-quiet btn-sm" to={`/chapters/${c.id}/board`}>
                  <Icon name="chevron" />
                  السبورة
                </Link>
              </span>
            </div>
          )
        })}
      </div>
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setActive((a) => (a ? { ...a, clip: a.clip + 1 } : a))}
        onError={() =>
          setActive((a) => {
            if (a) setHeard((h) => ({ ...h, [a.id]: Math.max(a.clip - 1, 0) }))
            return null
          })
        }
        hidden
      />
    </div>
  )
}

function Solutions({ examId }: { examId: string }) {
  const [data, setData] = useState<Solution[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<{ questions: Solution[] }>(`/exams/${examId}/solutions`)
      .then((res) => setData(res.questions))
      .catch((e) => setError(e.message))
  }, [examId])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading label="جارٍ تحميل الحل والشرح…" />

  return (
    <div className="solutions">
      {data.map((q, index) => (
        <div key={q.id} className="solution-item">
          <div className="solution-head">
            <span className="row-index num">{String(index + 1).padStart(2, '0')}</span>
            <span>{q.text}</span>
          </div>
          <ul className="solution-options">
            {q.options.map((o) => (
              <li key={o.text} className={o.is_correct ? 'correct' : ''}>
                {o.is_correct && <Icon name="check" className="opt-check" />}
                <span>{o.text}</span>
              </li>
            ))}
          </ul>
          {q.explanation && <p className="solution-note">{q.explanation}</p>}
          <div className="solution-meta">
            {q.chapter_title && <span>{q.chapter_title}</span>}
            {q.source && <span>المصدر: {q.source}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

export function SubjectRevisionPage() {
  const { id } = useParams()
  const [data, setData] = useState<Revision | null>(null)
  const [error, setError] = useState('')
  const [quizMode, setQuizMode] = useState(false)
  const [answers, setAnswers] = useState<Record<string, 'right' | 'wrong'>>({})
  const [openSolutions, setOpenSolutions] = useState<string>('')
  const [saved, setSaved] = useState<Record<string, boolean>>({})
  const [savedOnly, setSavedOnly] = useState(false)

  useEffect(() => {
    if (!id) return
    try {
      const raw = localStorage.getItem(`tahsil.saved.${id}`)
      if (raw) setSaved(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [id])

  const toggleSaved = (questionId: string) => {
    setSaved((prev) => {
      const next = { ...prev, [questionId]: !prev[questionId] }
      if (!next[questionId]) delete next[questionId]
      try {
        localStorage.setItem(`tahsil.saved.${id}`, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  useEffect(() => {
    if (!id) return
    api
      .get<Revision>(`/subjects/${id}/revision`)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [id])

  const definitionsByChapter = useMemo(() => {
    const map = new Map<string, { title: string; terms: { term: string; def: string }[] }>()
    for (const d of data?.definitions || []) {
      const entry = map.get(d.chapter_id) || { title: d.chapter_title, terms: [] }
      entry.terms.push({ term: d.term, def: d.def })
      map.set(d.chapter_id, entry)
    }
    return [...map.entries()]
  }, [data])

  const bankTotal = (data?.bank || []).reduce((sum, g) => sum + g.items.length, 0)
  const savedCount = Object.keys(saved).length
  const answered = Object.keys(answers).length
  const correct = Object.values(answers).filter((v) => v === 'right').length

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const { subject } = data

  return (
    <>
      <PageHead
        title={`مراجعة المادة — ${subject.name}`}
        sub={[subject.code, subject.semester_name && `${subject.year_name} · ${subject.semester_name}`, 'ملخص شامل، أهم التعريفات، بنك الأسئلة الرسمي، وامتحانات تدريبية بالحل والشرح']
          .filter(Boolean)
          .join(' · ')}
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${subject.id}`}>
            <Icon name="arrow" />
            صفحة المادة
          </Link>
        }
      />

      {data.revision?.intro && (
        <div className="panel revision-intro">
          <p style={{ lineHeight: 1.95 }}>{data.revision.intro}</p>
          {data.revision.sourceNote && <p className="small muted" style={{ marginTop: 10, lineHeight: 1.8 }}>{data.revision.sourceNote}</p>}
        </div>
      )}

      <div className="anchor-nav">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="chip">
            {s.label}
          </a>
        ))}
      </div>

      <section id="map" className="section">
        <SectionHead title="خريطة المادة" meta={`${data.chapters.length} فصل`} />
        {data.parts.length ? (
          data.parts.map((part) => (
            <div key={part.title} className="panel" style={{ marginBottom: 16 }}>
              <div className="part-head">
                <div>
                  <div className="row-title">{part.title}</div>
                  {part.subtitle && <div className="small muted">{part.subtitle}</div>}
                </div>
                <Badge>{part.chapters.length} فصل</Badge>
              </div>
              <div className="rows">
                {part.chapters.map((c) => (
                  <Link key={c.id} to={`/subjects/${subject.id}/chapters/${c.id}`} className="row-item">
                    <span className="row-index num">{String(c.position).padStart(2, '0')}</span>
                    <span className="row-main">
                      <span className="row-title">{c.title}</span>
                      {c.summary && <span className="row-meta" style={{ lineHeight: 1.75 }}>{c.summary}</span>}
                    </span>
                    <span className="row-side">
                      <Icon name="chevron" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="panel">
            <EmptyState title="لا توجد خريطة بعد" text="خريطة المادة تُبنى من فصول المادة المنشورة." icon="layers" />
          </div>
        )}
      </section>

      <section id="board" className="section">
        <SectionHead
          title="السبورة بالصوت"
          meta={`${data.chapters.length} فصل`}
          link={
            <span className="small muted">شرح كل فصل صوتيًا على السبورة، مقطع ورا مقطع</span>
          }
        />
        <NarratedBoard chapters={data.chapters} />
      </section>

      <section id="definitions" className="section">
        <SectionHead title="أهم التعريفات والمفاهيم" meta={`${data.definitions.length} مصطلح`} />
        {definitionsByChapter.length ? (
          definitionsByChapter.map(([chapterId, entry], index) => (
            <details key={chapterId} className="acc" open={index === 0}>
              <summary>
                <span>{entry.title}</span>
                <span className="small muted">{entry.terms.length} مصطلح</span>
              </summary>
              <div className="acc-body">
                {entry.terms.map((t) => (
                  <div key={t.term} className="def-row">
                    <div className="def-term">{t.term}</div>
                    <div className="def-text">{t.def}</div>
                  </div>
                ))}
              </div>
            </details>
          ))
        ) : (
          <p className="muted small">لا توجد تعريفات مسجّلة بعد.</p>
        )}
      </section>

      <section id="bank" className="section">
        <SectionHead
          title="بنك الأسئلة الرسمي"
          meta={<span><Counter value={bankTotal} total={bankTotal} /> عبارة</span>}
          link={
            <div className="row" style={{ gap: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${savedOnly ? '' : 'btn-quiet'}`}
                onClick={() => setSavedOnly((v) => !v)}
                aria-pressed={savedOnly}
                disabled={savedCount === 0 && !savedOnly}
                title={savedCount === 0 ? 'لسه مفيش أسئلة محفوظة' : 'اعرض المحفوظ بس'}
              >
                <Icon name="bookmark" />
                <span className="num">{savedCount}</span> محفوظة
              </button>
              <button
                type="button"
                className={`btn btn-sm ${quizMode ? 'btn-ghost' : ''}`}
                onClick={() => {
                  setQuizMode((v) => !v)
                  setAnswers({})
                }}
              >
                {quizMode ? 'إظهار الإجابات' : 'اختبر نفسك'}
              </button>
            </div>
          }
        />
        <p className="small muted" style={{ marginBottom: 14, lineHeight: 1.8 }}>
          الأسئلة منقولة كما وردت في ملفات المراجعة الرسمية، والإجابة الصحيحة ظاهرة لكل سؤال (صح/خطأ أو الخيار الصحيح). في وضع «اختبر نفسك» كل عبارة صح/خطأ بتتسجّل بإجابتك وتشوف الإجابة الصحيحة.
        </p>
        {quizMode && (
          <div className="quiz-bar">
            <span className="small">أجبت عن <Counter value={answered} total={bankTotal} /></span>
            <span className="small">صح: <span className="num">{correct}</span></span>
            <button
              type="button"
              className="btn btn-quiet btn-sm"
              onClick={() => setAnswers({})}
            >
              إعادة
            </button>
          </div>
        )}
        {data.bank.length ? (
          data.bank
            .map((group) => ({ ...group, items: savedOnly ? group.items.filter((item) => saved[item.id]) : group.items }))
            .filter((group) => group.items.length > 0)
            .map((group, groupIndex) => (
            <details key={group.topic} className="acc" open={groupIndex === 0}>
              <summary>
                <span>{group.topic}</span>
                <span className="small muted">{group.items.length} عبارة</span>
              </summary>
              <div className="acc-body">
                {group.items.map((item, index) => {
                  const state = answers[item.id]
                  const isTF = !item.type || item.type === 'true_false'
                  return (
                    <div key={item.id} className={`bank-row ${state ? (state === 'right' ? 'is-right' : 'is-wrong') : ''}`}>
                      <span className="row-index num">{String(index + 1).padStart(2, '0')}</span>
                      <span className="bank-text">
                        {item.text}
                        {!isTF && !quizMode && <span className="bank-answer">الإجابة: {item.answer}</span>}
                      </span>
                      <button
                        type="button"
                        className={`flag-btn${saved[item.id] ? ' on' : ''}`}
                        onClick={() => toggleSaved(item.id)}
                        aria-pressed={!!saved[item.id]}
                        title="احفظ السؤال للرجوع له"
                      >
                        <Icon name="bookmark" />
                      </button>
                      {isTF && quizMode ? (
                        <span className="bank-actions">
                          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: 'right' }))}>
                            صح
                          </button>
                          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setAnswers((prev) => ({ ...prev, [item.id]: 'wrong' }))}>
                            خطأ
                          </button>
                        </span>
                      ) : isTF ? (
                        <Badge tone={(item.answer || 'صح').includes('صح') ? 'ok' : 'danger'}>{(item.answer || 'صح').includes('صح') ? 'صحيحة' : 'خطأ'}</Badge>
                      ) : null}
                    </div>
                  )
                })}
                <div className="small muted" style={{ marginTop: 10 }}>المصدر: {group.source}</div>
              </div>
            </details>
          ))
        ) : (
          <p className="muted small">بنك الأسئلة لم يُضف لهذه المادة بعد.</p>
        )}
      </section>

      {!!data.revision?.finalNotes?.length && (
        <section id="notes" className="section">
          <SectionHead title="المراجعة النهائية" meta={`${data.revision.finalNotes.length} ملاحظة`} />
          <ol className="notes-list">
            {data.revision.finalNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ol>
        </section>
      )}

      <section id="exams" className="section">
        <SectionHead title="الامتحانات التدريبية" meta={data.exams.length ? `${data.exams.length} امتحان` : undefined} />
        {data.exams.length ? (
          <>
            <p className="small muted" style={{ marginBottom: 14, lineHeight: 1.8 }}>
              الامتحانات دي من إعداد المنصة من أسئلة الفصول، وليست أوراق امتحانات رسمية. الحل والشرح متاح لكل سؤال.
            </p>
            {data.exams.map((exam) => (
              <div key={exam.id} className="panel exam-card">
                <div className="exam-card-head">
                  <div>
                    <div className="row-title">{exam.title}</div>
                    <div className="row-meta" style={{ marginTop: 6 }}>
                      <Badge tone={exam.mode === 'exam' ? 'warn' : 'accent'}>{EXAM_MODES[exam.mode] || 'امتحان'}</Badge>
                      <span>{exam.question_count} سؤال</span>
                      <span>{minutesLabel(exam.duration_minutes)}</span>
                      <span>النجاح {exam.pass_score}٪</span>
                      {exam.attempts > 0 && <span>درجتك المعتمدة {formatPercent(exam.record_percent)}</span>}
                    </div>
                  </div>
                  <div className="exam-card-actions">
                    <Link className="btn btn-sm" to={`/exams/${exam.id}`}>
                      <Icon name="play" />
                      {exam.attempts ? 'إعادة' : 'ابدأ'}
                    </Link>
                    {exam.mode !== 'exam' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setOpenSolutions((v) => (v === exam.id ? '' : exam.id))}
                      >
                        {openSolutions === exam.id ? 'إخفاء الحل' : 'الحل والشرح'}
                      </button>
                    )}
                  </div>
                </div>
                {exam.description && <p className="small muted" style={{ marginTop: 10, lineHeight: 1.8 }}>{exam.description}</p>}
                {openSolutions === exam.id && <Solutions examId={exam.id} />}
              </div>
            ))}
          </>
        ) : (
          <div className="panel">
            <EmptyState title="لا توجد امتحانات تدريبية" text="الامتحانات تُبنى من بنك الأسئلة وتُنشر من لوحة الإدارة." icon="exam" />
          </div>
        )}
      </section>
    </>
  )
}
