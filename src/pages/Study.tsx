import { EssayBoard } from '../components/EssayBoard'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Icon, Loading, PageHead } from '../components/ui'
import law from '../data/law-study.json'

import { STUDY_SUBJECT_IDS, hasLectures } from '../lib/study'
import { AnnotatedProse } from '../components/AnnotatedProse'

export { STUDY_SUBJECT_IDS }

type Review = { title: string; html: string; summary: string }
type TF = { text: string; section: number }
type MCQ = { q: string; options: string[]; correct: number; section: number }
type Essay = { q: string; model: { point: string; weight: number }[]; total: number; section: number }
type Book = { subjectId: string; review: Review[]; tf: TF[]; mcq: MCQ[]; essays: Essay[] }

const BOOK = law as Book

/* the three models of the original file: every third item, and the
   "all statements are true" pool keeps its own sixth-item filter */
const TF_POOL = BOOK.tf.filter((_, index) => index % 6 !== 4)
const tfOf = (model: number) => TF_POOL.filter((_, index) => index % 3 === model - 1)
const mcqOf = (model: number) => BOOK.mcq.filter((_, index) => index % 3 === model - 1)

const STORE_KEY = 'tahsil:study:law:v1'
type Store = { done: string[]; best: Record<string, number> }

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { done: Array.isArray(parsed.done) ? parsed.done : [], best: parsed.best || {} }
    }
  } catch {
    /* ignore a broken store */
  }
  return { done: [], best: {} }
}

function saveStore(store: Store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    /* storage full or blocked: progress stays in memory for this visit */
  }
}

function useSubject(id?: string) {
  const [subject, setSubject] = useState<{ id: string; name: string } | null>(null)
  const [chapters, setChapters] = useState(0)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!id) return
    api
      .get<{ subject: { id: string; name: string }; chapters?: unknown[] }>(`/subjects/${id}`)
      .then((res) => {
        setSubject(res.subject)
        setChapters(Array.isArray(res.chapters) ? res.chapters.length : 0)
      })
      .catch((e) => setError(e.message))
  }, [id])
  return { subject, chapters, error }
}

function Gate({ title }: { title: string }) {
  return (
    <div className="panel">
      <h2>{title}</h2>
      <p className="muted">المادة دي لسه مفيش لها محاضرات منشورة. الصفحة بتفتح لوحدها أول ما ينزل محتوى للمادة.</p>
    </div>
  )
}

/* ---------------------------------------------------------------- hub */


/** Subjects whose own question file has not been added yet still get the study entry:
    review from their real lecture content, and the platform's practice exams. */
function StudyHubFallback({ subject }: { subject: { id: string; name: string } }) {
  return (
    <>
      <PageHead
        title="ذاكر وامتحن"
        sub="المراجعة من محتوى محاضرات المادة، وبعدها امتحانات المنصة التدريبية."
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${subject.id}`}>
            <Icon name="arrow" />
            رجوع للمادة
          </Link>
        }
      />
      <div className="study-list">
        <Link className="study-item" to={`/subjects/${subject.id}/revision`}>
          <span className="study-item-num">📚</span>
          <span className="study-item-main">
            <span className="study-item-title">المراجعة</span>
            <span className="study-item-meta">خريطة المادة، أهم التعريفات، وملخص كل محاضرة</span>
          </span>
          <span className="study-item-side">
            <span className="btn btn-ghost btn-sm">افتح</span>
          </span>
        </Link>
        <Link className="study-item" to="/exams">
          <span className="study-item-num">1</span>
          <span className="study-item-main">
            <span className="study-item-title">الامتحانات التدريبية</span>
            <span className="study-item-meta">امتحانات المنصة على المادة، بتتصحح فورًا</span>
          </span>
          <span className="study-item-side">
            <span className="btn btn-ghost btn-sm">افتح</span>
          </span>
        </Link>
        <Link className="study-item" to="/summaries">
          <span className="study-item-num">2</span>
          <span className="study-item-main">
            <span className="study-item-title">ملخص المادة</span>
            <span className="study-item-meta">أهم فكرة في كل جزء من محاضرات المادة</span>
          </span>
          <span className="study-item-side">
            <span className="btn btn-ghost btn-sm">افتح</span>
          </span>
        </Link>
      </div>
      <p className="small muted" style={{ marginTop: 14, lineHeight: 1.9 }}>
        امتحانات المراجعة الثلاثة (صح وخطأ + اختيار + مقالي) بتتفتح للمواد اللي ليها ملف أسئلة معتمد من المنهج.
      </p>
    </>
  )
}

export function StudyPage() {
  const { id } = useParams()
  const { subject, chapters, error } = useSubject(id)
  const [store] = useState<Store>(() => loadStore())

  if (error) return <div className="error-text">{error}</div>
  if (!subject) return <Loading />
  if (!hasLectures(chapters)) return <Gate title="ذاكر وامتحن" />

  if (BOOK.subjectId !== subject.id) return <StudyHubFallback subject={subject} />

  const doneCount = store.done.length

  return (
    <>
      <PageHead
        title="ذاكر وامتحن"
        sub="المراجعة الأول، وبعدها 3 امتحانات: 20 صح وخطأ + 20 اختيار + سؤال مقالي."
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${subject.id}`}>
            <Icon name="arrow" />
            رجوع للمادة
          </Link>
        }
      />

      <div className="study-list">
        <Link className="study-item" to={`/subjects/${subject.id}/study/review`}>
          <span className="study-item-num">📚</span>
          <span className="study-item-main">
            <span className="study-item-title">المراجعة</span>
            <span className="study-item-meta">
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {doneCount} / {BOOK.review.length}
              </span>{' '}
              أجزاء خلصتها
            </span>
          </span>
          <span className="study-item-side">
            <span className="btn btn-ghost btn-sm">افتح</span>
          </span>
        </Link>

        <Link className="study-item" to={`/subjects/${subject.id}/study/essays`}>
          <span className="study-item-num">✍️</span>
          <span className="study-item-main">
            <span className="study-item-title">مراجعة الأسئلة المقالية</span>
            <span className="study-item-meta">
              <span>السؤال ونموذج الإجابة</span>
              <span>شرح بالصوت لما يكون متاح</span>
            </span>
          </span>
          <span className="study-item-side">
            <span className="btn btn-ghost btn-sm">افتح</span>
          </span>
        </Link>

        {[1, 2, 3].map((model) => {
          const best = store.best[String(model)]
          return (
            <Link key={model} className="study-item" to={`/subjects/${subject.id}/study/exam/${model}`}>
              <span className="study-item-num">{model}</span>
              <span className="study-item-main">
                <span className="study-item-title">امتحان {model}</span>
                <span className="study-item-meta">
                  <span>20 صح وخطأ</span>
                  <span>20 اختيار من متعدد</span>
                  <span>سؤال مقالي</span>
                  <span>الدرجة من 50</span>
                </span>
              </span>
              <span className="study-item-side">
                {typeof best === 'number' ? (
                  <span className="study-best">
                    أعلى درجة:{' '}
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {best} / 50
                    </span>
                  </span>
                ) : (
                  <span className="muted small">لسه ما اتحلش</span>
                )}
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )
}

/* ------------------------------------------------------------- review */

export function StudyReviewPage() {
  const { id } = useParams()
  const { subject, chapters, error } = useSubject(id)
  const [store, setStore] = useState<Store>(() => loadStore())
  const [at, setAt] = useState(() => {
    const match = /section-(\d+)/.exec(window.location.hash)
    const index = match ? Number(match[1]) - 1 : 0
    return index >= 0 && index < BOOK.review.length ? index : 0
  })

  if (error) return <div className="error-text">{error}</div>
  if (!subject) return <Loading />
  if (!hasLectures(chapters)) return <Gate title="المراجعة" />

  const section = BOOK.review[at]
  const key = `review-${at}`
  const isDone = store.done.includes(key)
  const percent = Math.round((store.done.length / BOOK.review.length) * 100)

  const toggle = () => {
    const done = isDone ? store.done.filter((entry) => entry !== key) : [...store.done, key]
    const next = { ...store, done }
    setStore(next)
    saveStore(next)
  }

  const go = (index: number) => {
    const clamped = Math.max(0, Math.min(BOOK.review.length - 1, index))
    setAt(clamped)
    window.history.replaceState(null, '', `#section-${clamped + 1}`)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <PageHead
        title="المراجعة"
        sub={`${subject.name} — ${BOOK.review.length} أجزاء، علّم على كل جزء خلصته.`}
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${subject.id}/study`}>
            <Icon name="arrow" />
            رجوع
          </Link>
        }
      />

      <div className="panel study-head">
        <div>
          <div className="eyebrow">الجزء</div>
          <strong>
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {at + 1} / {BOOK.review.length}
            </span>{' '}
            — {section.title}
          </strong>
        </div>
        <div className="study-meter">
          <span className="small muted">
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {store.done.length} / {BOOK.review.length}
            </span>{' '}
            خلصت
          </span>
          <div className="bar">
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      <article className="panel study-card" id={`section-${at + 1}`}>
        <h2 className="study-section-title">{section.title}</h2>
        <p className="study-summary">{section.summary}</p>
        <AnnotatedProse className="study-html" html={section.html} />
        <div className="study-actions">
          <button type="button" className="btn btn-ghost" onClick={() => go(at - 1)} disabled={at === 0}>
            <Icon name="arrow" />
            السابق
          </button>
          <button type="button" className={isDone ? 'btn btn-ghost' : 'btn'} onClick={toggle}>
            {isDone ? '✓ خلصته' : 'خلصت الجزء ده'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => go(at + 1)} disabled={at === BOOK.review.length - 1}>
            الجزء التالي
          </button>
        </div>
      </article>

      <div className="study-jump">
        {BOOK.review.map((entry, index) => (
          <button
            key={entry.title}
            type="button"
            className={`study-jump-item ${index === at ? 'on' : ''} ${store.done.includes(`review-${index}`) ? 'done' : ''}`}
            onClick={() => go(index)}
          >
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {index + 1}
            </span>
            <span className="study-jump-title">{entry.title}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/* --------------------------------------------------------------- exam */

type Item =
  | { kind: 'tf'; text: string; section: number }
  | { kind: 'mcq'; text: string; options: string[]; correct: number; section: number }

function itemsOf(model: number): Item[] {
  const tf: Item[] = tfOf(model).map((entry) => ({ kind: 'tf', text: entry.text, section: entry.section }))
  const mcq: Item[] = mcqOf(model).map((entry) => ({
    kind: 'mcq',
    text: entry.q,
    options: entry.options,
    correct: entry.correct,
    section: entry.section,
  }))
  return [...tf, ...mcq]
}

function band(score: number, outOf: number) {
  const percent = outOf ? (score / outOf) * 100 : 0
  if (percent >= 90) return '🏆 امتياز! من الأوائل'
  if (percent >= 80) return '🌟 جيد جداً، عاش'
  if (percent >= 70) return '👍 جيد، وتقدر أكتر'
  if (percent >= 50) return '🙂 نجحت، راجع الأخطاء'
  return '💪 ولا يهمك، ذاكر وحاول تاني'
}

export function StudyExamPage() {
  const { id, model } = useParams()
  const { subject, chapters, error } = useSubject(id)
  const modelNumber = Math.max(1, Math.min(3, Number(model) || 1))
  const full = useMemo(() => itemsOf(modelNumber), [modelNumber])

  const [store, setStore] = useState<Store>(() => loadStore())
  const [items, setItems] = useState<Item[]>(full)
  const [retry, setRetry] = useState(false)
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<Item[]>([])
  const [right, setRight] = useState(0)
  const [phase, setPhase] = useState<'questions' | 'essay' | 'result'>('questions')
  const [essayAt, setEssayAt] = useState<number | null>(null)
  const [essayText, setEssayText] = useState('')
  const [showModel, setShowModel] = useState(false)
  const [points, setPoints] = useState<number[]>([])

  useEffect(() => {
    setItems(full)
    setRetry(false)
    setAt(0)
    setPicked(null)
    setWrong([])
    setRight(0)
    setPhase('questions')
    setEssayAt(null)
    setEssayText('')
    setShowModel(false)
    setPoints([])
  }, [full])

  if (error) return <div className="error-text">{error}</div>
  if (!subject) return <Loading />
  if (!hasLectures(chapters)) return <Gate title={`امتحان ${modelNumber}`} />

  const item = items[at]
  const total = items.length
  const isCorrect = (index: number) => {
    if (!item) return false
    return item.kind === 'tf' ? index === 0 : index === item.correct
  }

  const answer = (index: number) => {
    if (picked !== null) return
    setPicked(index)
    if (isCorrect(index)) setRight((value) => value + 1)
    else setWrong((list) => [...list, item])
  }

  const next = () => {
    setPicked(null)
    if (at + 1 < total) setAt(at + 1)
    else if (retry) setPhase('result')
    else setPhase('essay')
  }

  const essay = essayAt === null ? null : BOOK.essays[essayAt]
  const essayScore = essay ? points.reduce((sum, index) => sum + essay.model[index].weight, 0) : 0
  const outOf = retry ? total : 50
  const score = retry ? right : right + essayScore

  const finish = () => {
    if (!retry) {
      const current = store.best[String(modelNumber)] || 0
      if (score > current) {
        const next = { ...store, best: { ...store.best, [String(modelNumber)]: score } }
        setStore(next)
        saveStore(next)
      }
    }
    setPhase('result')
  }

  const restartWrong = () => {
    setItems(wrong)
    setRetry(true)
    setAt(0)
    setPicked(null)
    setWrong([])
    setRight(0)
    setPhase('questions')
    setEssayAt(null)
    setEssayText('')
    setShowModel(false)
    setPoints([])
  }

  return (
    <>
      <PageHead
        title={retry ? 'أعد الأخطاء' : `امتحان ${modelNumber}`}
        sub={`${subject.name} — ${retry ? `${total} أسئلة غلطت فيها` : '20 صح وخطأ + 20 اختيار + سؤال مقالي، الدرجة من 50'}`}
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${subject.id}/study`}>
            <Icon name="arrow" />
            رجوع
          </Link>
        }
      />

      {phase === 'questions' && item && (
        <>
          <div className="exam-progress">
            <span className="small muted">
              سؤال{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {at + 1} / {total}
              </span>
            </span>
            <div className="bar">
              <span style={{ width: `${Math.round((at / total) * 100)}%` }} />
            </div>
          </div>

          <div className="q-card">
            <div className="q-head">
              <span className="q-num">
                {item.kind === 'tf' ? 'صح أم خطأ' : 'اختر الإجابة'}
              </span>
            </div>
            <p className="q-text">{item.text}</p>

            {item.kind === 'tf' ? (
              <div className="tf-row">
                {['✅ صح', '❌ خطأ'].map((label, index) => {
                  const state =
                    picked === null ? '' : index === 0 ? 'correct' : index === picked ? 'wrong' : ''
                  return (
                    <button
                      key={label}
                      type="button"
                      className={`tf-btn ${state}`}
                      onClick={() => answer(index)}
                      disabled={picked !== null}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="quiz-options">
                {item.options.map((option, index) => {
                  const state =
                    picked === null ? '' : index === item.correct ? 'correct' : index === picked ? 'wrong' : ''
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`opt ${state}`}
                      onClick={() => answer(index)}
                      disabled={picked !== null}
                    >
                      <span className="opt-text">{option}</span>
                    </button>
                  )
                })}
              </div>
            )}

            {picked !== null && (
              <div className={`study-feedback ${picked !== null && isCorrect(picked) ? 'ok' : 'no'}`}>
                <strong>{isCorrect(picked) ? 'برافو عليك! 🌟' : 'معلش، المرة الجاية 💪'}</strong>
                {item.kind === 'tf' ? (
                  <p>{picked === 0 ? 'دي عبارة صحيحة بالنص من البنك.' : 'الإجابة الصحيحة: صح.'}</p>
                ) : (
                  <p>الإجابة الصحيحة: {item.options[item.correct]}</p>
                )}
                <Link className="study-review-link" to={`/subjects/${subject.id}/study/review#section-${item.section}`}>
                  راجع الجزء ده ←
                </Link>
              </div>
            )}

            {picked !== null && (
              <div className="study-actions">
                <button type="button" className="btn" onClick={next}>
                  {at + 1 < total ? 'السؤال التالي' : retry ? 'النتيجة' : 'المقالي'}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {phase === 'essay' && (
        <div className="q-card">
          <p className="q-text">✍️ فاضل المقالي (10 درجات). اختار سؤال واحد:</p>
          <div className="essay-list">
            {BOOK.essays.map((entry, index) => (
              <button
                key={entry.q}
                type="button"
                className={`essay-pick ${essayAt === index ? 'on' : ''}`}
                onClick={() => {
                  setEssayAt(index)
                  setShowModel(false)
                  setPoints([])
                }}
              >
                {entry.q}
              </button>
            ))}
          </div>

          {essay && (
            <>
              <label className="label" style={{ marginTop: 16 }} htmlFor="essay-answer">
                اكتب إجابتك
              </label>
              <textarea
                id="essay-answer"
                className="textarea"
                value={essayText}
                onChange={(event) => setEssayText(event.target.value)}
                placeholder="اكتب اللي فاكره، وبعدها قارن بالإجابة النموذجية."
                style={{ minHeight: 160 }}
              />

              {!showModel && (
                <div className="study-actions">
                  <button type="button" className="btn" onClick={() => setShowModel(true)}>
                    خلصت، وريني الإجابة النموذجية
                  </button>
                </div>
              )}

              {showModel && (
                <>
                  <div className="essay-model">
                    <div className="eyebrow">الإجابة النموذجية — {essay.total} درجات</div>
                    <div className="fb w">
                      <strong>صحح لنفسك: علّم على النقط اللي كتبتها فعلاً 👇</strong>
                    </div>
                    {essay.model.map((point, index) => (
                      <label key={point.point} className="essay-point">
                        <input
                          type="checkbox"
                          checked={points.includes(index)}
                          onChange={() =>
                            setPoints((list) =>
                              list.includes(index) ? list.filter((entry) => entry !== index) : [...list, index],
                            )
                          }
                        />
                        <span>{point.point}</span>
                        <span className="essay-weight">
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                            {point.weight}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="study-actions">
                    <button type="button" className="btn" onClick={finish}>
                      اعتمد الدرجة واعرض النتيجة
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {phase === 'result' && (
        <div className="panel study-result">
          <div className="eyebrow">{retry ? 'نتيجة إعادة الأخطاء' : `امتحان ${modelNumber}`}</div>
          <p className="study-score">
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {score} / {outOf}
            </span>
          </p>
          <p className="study-band">{band(score, outOf)}</p>
          <div className="study-result-rows">
            <div>
              <span className="muted small">صح/خطأ واختيار</span>
              <strong>
                <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  {right} / {total}
                </span>
              </strong>
            </div>
            {!retry && (
              <div>
                <span className="muted small">المقالي</span>
                <strong>
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {essayScore} / 10
                  </span>
                </strong>
              </div>
            )}
            {!retry && (
              <div>
                <span className="muted small">أعلى درجة</span>
                <strong>
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {Math.max(store.best[String(modelNumber)] || 0, score)} / 50
                  </span>
                </strong>
              </div>
            )}
          </div>
          <div className="study-actions">
            {wrong.length > 0 && (
              <button type="button" className="btn" onClick={restartWrong}>
                🔁 أعد الأخطاء ({wrong.length})
              </button>
            )}
            <Link className="btn btn-ghost" to={`/subjects/${subject.id}/study`}>
              رجوع للقائمة
            </Link>
          </div>
        </div>
      )}
    </>
  )
}


/* ------------------------------------------- مراجعة الأسئلة المقالية */

type EssayItem = { id: string; text: string; answer: string | null; audio: string | null; image?: string | null; source: string | null }

export function StudyEssaysPage() {
  const { id } = useParams()
  const { subject, chapters, error } = useSubject(id)
  const [items, setItems] = useState<EssayItem[] | null>(null)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!id) return
    api
      .get<{ questions: EssayItem[] }>(`/subjects/${id}/essays`)
      .then((res) => setItems(res.questions))
      .catch((e) => setLoadError(e.message))
  }, [id])

  if (error) return <div className="error-text">{error}</div>
  if (loadError) return <div className="error-text">{loadError}</div>
  if (!subject) return <Loading />

  return (
    <>
      <PageHead
        title="مراجعة الأسئلة المقالية"
        sub={subject.name}
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${id}/study`}>
            <Icon name="arrow" />
            رجوع
          </Link>
        }
      />

      {!items && <Loading />}
      {items && !items.length && (
        <div className="v2-card">
          <p className="v2-empty">مفيش أسئلة مقالية منشورة في المادة دي لسه.</p>
        </div>
      )}

      <div className="essay-list">
        {(items || []).map((item, index) => (
          <article className="v2-card essay-card" key={item.id}>
            <div className="essay-head">
              <span className="eyebrow">سؤال مقالي</span>
              <span className="tiny muted num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {index + 1} / {(items || []).length}
              </span>
            </div>
            <p className="essay-q">{item.text}</p>
            <EssayBoard image={item.image} audioUrl={item.audio} text={item.answer} />
          </article>
        ))}
      </div>
    </>
  )
}
