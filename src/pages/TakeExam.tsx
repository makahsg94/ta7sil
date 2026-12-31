import { StemText } from '../components/StemText'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { offlineAttempts, offlineContent, isOnline } from '../lib/offline'
import { useAuth } from '../lib/session'
import { QUESTION_TYPES } from '../lib/format'
import { Badge, Icon, Loading, Modal, useToast } from '../components/ui'

type Question = {
  id: string
  type: string
  text: string
  points: number
  position: number
  options: { id: string; text: string }[]
  pairs: { id: string; left_text: string }[]
  rightOptions: string[]
}

type AttemptData = {
  attempt: { id: string; title: string; subjectName: string; mode: string; expiresAt: string; durationMinutes: number; remainingSeconds?: number }
  questions: Question[]
  answers: Record<string, any>
}


export function TakeExamPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const push = useToast()
  const { user } = useAuth()
  const currentUserId = user?.id || ''
  const [data, setData] = useState<AttemptData | null>(null)
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [remaining, setRemaining] = useState('—')
  const [low, setLow] = useState(false)
  const submittedRef = useRef(false)
  /* الإجابات بتتجمّع في دفعة واحدة بدل كتابة لكل سؤال: ٤١ سؤال = كتابة واحدة
     تقريبًا كل ثانية بدل ٤١ رحلة على قاعدة البيانات. */
  const pendingRef = useRef<Record<string, any>>({})
  const flushTimer = useRef<any>(null)
  /* رقم الدفعة بيبدأ من وقت البدء وبيزيد: إعادة المحاولة بعد فشل شبكة بتبعت
     نفس الرقم، فالسيرفر بيعرف إنها نفس الدفعة وما بيكتبهاش مرتين. */
  const seqRef = useRef<number>(Date.now())
  /* الدفعات بتبعت واحدة ورا التانية: مفيش دفعة بتطلع قبل ما اللي قبلها تتأكد.
     من غير ده ممكن دفعة أحدث توصل قبل أقدم، والأقدم تترفض ويضيع محتواها. */
  const inFlightRef = useRef<Promise<any>>(Promise.resolve())

  const timers = useRef<Record<string, any>>({})
  const [flagged, setFlagged] = useState<Record<string, boolean>>({})
  const [active, setActive] = useState(0)
  const [queued, setQueued] = useState(false)

  useEffect(() => {
    if (!id) return
    api
      .get<any>(`/attempts/${id}`)
      .then((res) => {
        if (res.submitted || res.redirect) {
          navigate(`/attempts/${id}/review`, { replace: true })
          return
        }
        if (res.expired) {
          push('انتهى وقت المحاولة وتم تسليمها.', 'error')
          navigate(`/attempts/${id}/review`, { replace: true })
          return
        }
        setData(res)
        setAnswers(res.answers || {})
      })
      .catch(async (e) => {
        /* مفيش نت؟ لو المحاولة دي متسابة على الجهاز بنكملها من نسختها المحفوظة */
        const local = await offlineAttempts.get(id)
        if (local) {
          const cached = await offlineContent.get<{ exam: any; questions: any[] }>(`/exams/${local.examId}/questions`)
          const questions = (cached?.data?.questions || []).map((q: any) => ({ ...q, options: q.options || [] }))
          setData({
            attempt: {
              id: local.id,
              title: local.examTitle,
              subjectName: cached?.data?.exam?.subject_name || '',
              durationMinutes: cached?.data?.exam?.duration_minutes || 0,
              passScore: cached?.data?.exam?.pass_score || 60,
              remainingSeconds: Math.max(0, (cached?.data?.exam?.duration_minutes || 60) * 60 - Math.floor((Date.now() - new Date(local.startedAt).getTime()) / 1000)),
            },
            questions,
            answers: local.answers || {},
          } as any)
          setAnswers(local.answers || {})
          return
        }
        setError(e.message)
      })
  }, [id, navigate, push])

  useEffect(() => {
    if (!id) return
    try {
      const raw = localStorage.getItem(`tahsil.flags.${id}`)
      if (raw) setFlagged(JSON.parse(raw))
    } catch {
      /* ignore */
    }
  }, [id])

  const toggleFlag = useCallback(
    (questionId: string) => {
      setFlagged((prev) => {
        const next = { ...prev, [questionId]: !prev[questionId] }
        if (!next[questionId]) delete next[questionId]
        try {
          localStorage.setItem(`tahsil.flags.${id}`, JSON.stringify(next))
        } catch {
          /* ignore */
        }
        return next
      })
    },
    [id],
  )

  const goTo = useCallback((index: number) => {
    if (!data) return
    const target = Math.max(0, Math.min(data.questions.length - 1, index))
    const el = document.getElementById(`q-${data.questions[target].id}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setActive(target)
  }, [data])

  const flush = useCallback(async (keepalive = false): Promise<boolean> => {
    if (!id || id.startsWith('local-') || !isOnline()) return false
    /* سلسلة واحدة للدفعات: كل نداء بيتسلسل بعد اللي قبله، وبنحجز مكانه في
       السلسلة قبل ما نستنى، فمستحيل يبقى فيه دفعتين شغالين في نفس الوقت */
    const run = inFlightRef.current.then(async (): Promise<boolean> => {
      const batch = pendingRef.current
      pendingRef.current = {}
      const answers = Object.entries(batch).map(([questionId, answer]) => ({ questionId, answer }))
      if (!answers.length) return true
      const seq = ++seqRef.current
      try {
        const res = await api.post<{ expired?: boolean; skipped?: boolean }>(`/attempts/${id}/answers`, { answers, seq }, { keepalive })
        if (res?.expired) {
          push('انتهى وقت المحاولة وتم تسليمها.', 'error')
          navigate(`/attempts/${id}/review`, { replace: true })
          return true
        }
        if (res?.skipped) {
          /* السيرفر ماسجّلش الدفعة دي لأن رقمها بقى قديم: مش نجاح.
             بنرجّعها للطابور والمرة الجاية بتروح برقم أحدث */
          pendingRef.current = { ...batch, ...pendingRef.current }
          return false
        }
        return true
      } catch (e: any) {
        /* فشل الحفظ: بنرجّع الإجابات للطابور وبنرجّع رقم الدفعة، فأي إعادة
           بتبعت نفس الرقم والسيرفر ما بيكتبهاش مرتين */
        pendingRef.current = { ...batch, ...pendingRef.current }
        seqRef.current = Math.max(0, seq - 1)
        push(e?.message || 'تعذر حفظ الإجابة', 'error')
        return false
      }
    })
    inFlightRef.current = run.catch(() => false)
    return await run.catch(() => false)
  }, [id, navigate, push])

  /* الباب بيتقفل أو التاب بيروح للخلفية: بنبعت اللي في الطابور على طول.
     keepalive عشان المتصفح مايلغيش الطلب وهو خارج من الصفحة. */
  useEffect(() => {
    const send = () => {
      if (flushTimer.current) {
        clearTimeout(flushTimer.current)
        flushTimer.current = null
      }
      void flush(true)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') send()
    }
    window.addEventListener('pagehide', send)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', send)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [flush])

  /* اللي على الجهاز ومش على السيرفر بيتبعت تاني: لو دفعة ضاعت (قفل المتصفح
     قبل ما الطلب يوصل) الإجابة مش بتضيع معاها. اللي السيرفر عنده ما بيتلمسش. */
  const reconciled = useRef(false)
  useEffect(() => {
    if (!data || !id || reconciled.current) return
    reconciled.current = true
    void (async () => {
      const attempt = (data as any).attempt || {}
      /* ما بنكتبش بعد التسليم ولا بعد ما الوقت يخلص */
      if (attempt.status && attempt.status !== 'in_progress') return
      if (typeof attempt.remainingSeconds === 'number' && attempt.remainingSeconds <= 0) return
      const local = await offlineAttempts.get(id).catch(() => null)
      if (!local?.answers) return
      if (local.userId && currentUserId && local.userId !== currentUserId) return
      const onServer = (data as any).answers || {}
      /* أي سؤال السيرفر عنده — ولو إجابته اتشالت (null) — ملكه هو، مش بنلمسه */
      const missing = Object.entries(local.answers).filter(
        ([questionId, value]) => value !== null && value !== undefined && value !== '' && !(questionId in (onServer as any)),
      )
      if (!missing.length) return
      for (const [questionId, value] of missing) pendingRef.current[questionId] = value
      void flush()
    })()
  }, [data, id, flush])

  const submit = useCallback(async () => {
    if (!id || submittedRef.current) return
    submittedRef.current = true
    setBusy(true)
    try {
      if (!isOnline() || id.startsWith('local-')) throw { offline: true }
      if (flushTimer.current) {
        clearTimeout(flushTimer.current)
        flushTimer.current = null
      }
      /* التسليم مايسبقش الحفظ: لو آخر دفعة مانزلتش، بنحاول تاني وبنقف
         ونقول للطالب، بدل ما نسلم محاولة ناقصة من غير ما حد يعرف */
      let saved = await flush()
      if (!saved) saved = await flush()
      if (!saved) {
        push('مش قادرين نحفظ آخر إجاباتك. جرّب تسليم تاني بعد لحظة.', 'error')
        submittedRef.current = false
        return
      }
      await api.post(`/attempts/${id}/submit`)
      /* اتسلّمت خلاص: النسخة المحلية مش محتاجة تفضل على الجهاز */
      await offlineAttempts.remove(id).catch(() => undefined)
      navigate(`/attempts/${id}/review`)
    } catch (e: any) {
      if (e?.offline || !isOnline()) {
        const row = await offlineAttempts.get(id)
        if (row) {
          await offlineAttempts.save({ ...row, state: 'queued' })
          push('محاولتك محفوظة على الجهاز، وهتترفع وتتصحح أول ما النت يرجع.', 'ok')
          setQueued(true)
          return
        }
        push('تعذر حفظ المحاولة على الجهاز.', 'error')
      } else {
        push(e.message, 'error')
      }
      submittedRef.current = false
    } finally {
      setBusy(false)
    }
  }, [id, navigate, push])

  /* the clock that counts down is the server's, not the device's: the attempt arrives with the
     seconds it still has, and the page only subtracts the time it has itself been open. A phone
     whose clock is wrong (or ahead by hours) can no longer zero the timer or submit on arrival. */
  useEffect(() => {
    const start = data?.attempt.remainingSeconds
    if (start === undefined || start === null) return
    const openedAt = Date.now()
    const tick = () => {
      const spent = Math.floor((Date.now() - openedAt) / 1000)
      const left = Math.max(0, start - spent)
      setRemaining(`${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`)
      setLow(left < 60)
      if (left <= 0) void submit()
    }
    tick()
    const handle = setInterval(tick, 1000)
    return () => clearInterval(handle)
  }, [data?.attempt.remainingSeconds, submit])

  const persist = useCallback(
    async (questionId: string, answer: any) => {
      if (!id) return
      /* كل إجابة بتتحفظ على الجهاز كمان، عشان تقفل التطبيق وترجع تلاقيها */
      /* بنكتب النسخة المحلية دايمًا — حتى لو الطالب أونلاين — عشان لو الدفعة
         ضاعت وقت القفل تبقى الإجابة موجودة على الجهاز وتترفع عند التحميل */
      const localRow = await offlineAttempts.get(id)
      const merged = { ...(localRow?.answers || {}), [questionId]: answer }
      await offlineAttempts.save(
        localRow
          ? { ...localRow, userId: currentUserId, answers: merged }
          : { id, userId: currentUserId, examId: '', examTitle: '', startedAt: new Date().toISOString(), answers: merged, state: 'draft' },
      ).catch(() => undefined)
      if (!isOnline() || id.startsWith('local-')) return
      pendingRef.current[questionId] = answer
      if (flushTimer.current) return
      flushTimer.current = setTimeout(() => {
        flushTimer.current = null
        void flush()
      }, 3000)
    },
    [id, navigate, push, flush],
  )

  const setAnswer = useCallback(
    (questionId: string, answer: any, debounce = 0) => {
      setAnswers((prev) => ({ ...prev, [questionId]: answer }))
      if (timers.current[questionId]) clearTimeout(timers.current[questionId])
      if (debounce) timers.current[questionId] = setTimeout(() => void persist(questionId, answer), debounce)
      else void persist(questionId, answer)
    },
    [persist],
  )

  useEffect(() => {
    if (!data) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const tag = el?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || el?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const question = data.questions[active]
      if (!question) return
      const key = e.key
      if (/^[1-9]$/.test(key)) {
        const idx = Number(key) - 1
        const option = question.options[idx]
        if (!option) return
        e.preventDefault()
        if (question.type === 'multi_select') {
          const list: string[] = Array.isArray(answers[question.id]?.optionIds) ? answers[question.id].optionIds : []
          const next = list.includes(option.id) ? list.filter((x) => x !== option.id) : [...list, option.id]
          setAnswer(question.id, { optionIds: next })
        } else if (question.type === 'mcq' || question.type === 'true_false') {
          setAnswer(question.id, { optionId: option.id })
        }
        return
      }
      if (key === 'f' || key === 'F' || key === 'ب') {
        e.preventDefault()
        toggleFlag(question.id)
        return
      }
      if (key === 'Enter') {
        e.preventDefault()
        goTo(active + (e.shiftKey ? -1 : 1))
        return
      }
      if (key === 'ArrowDown' || key === 'ArrowLeft') {
        e.preventDefault()
        goTo(active + 1)
      }
      if (key === 'ArrowUp' || key === 'ArrowRight') {
        e.preventDefault()
        goTo(active - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [data, active, answers, setAnswer, toggleFlag, goTo])

  const flagCount = useMemo(() => Object.keys(flagged).length, [flagged])

  const answeredCount = useMemo(() => {
    if (!data) return 0
    return data.questions.filter((q) => {
      const a = answers[q.id]
      if (!a) return false
      if (a.optionId) return true
      if (Array.isArray(a.optionIds)) return a.optionIds.length > 0
      if (typeof a.text === 'string') return a.text.trim().length > 0
      if (a.mapping) return Object.values(a.mapping).some((v) => !!v)
      return false
    }).length
  }, [answers, data])

  if (error) return <div className="error-text">{error}</div>
  if (queued) {
    return (
      <div className="v2-card" style={{ textAlign: 'center', padding: '28px 18px' }}>
        <h2 style={{ margin: '0 0 10px', fontSize: 17 }}>محاولتك اتحفظت على الجهاز</h2>
        <p className="v2-empty" style={{ margin: '0 auto 14px', maxWidth: '36ch' }}>
          الإجابات كلها متسجلة، والمحاولة هتترفع وتتصحح على السيرفر أول ما النت يرجع. مش هتتحسب لك درجة قبل كده،
          ومش هتضيع لو قفلت التطبيق.
        </p>
        <Link className="btn" to="/dashboard">رجوع للرئيسية</Link>
      </div>
    )
  }
  if (!data) return <Loading label="جارٍ تحضير الأسئلة…" />

  const unanswered = data.questions.length - answeredCount

  return (
    <>
      <div className="exam-top">
        <div className="exam-top-title">
          <div className="exam-top-name">{data.attempt.title}</div>
          <div className="tiny muted exam-top-sub">{data.attempt.subjectName}</div>
        </div>
        <div className="exam-top-actions">
          <span className="small muted exam-count">
            <span className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {answeredCount} / {data.questions.length}
            </span>{' '}
            مُجاب
          </span>
          <span className={`timer ${low ? 'low' : ''}`}>{remaining}</span>
          <button className="btn" onClick={() => setConfirm(true)} disabled={busy}>
            تسليم
          </button>
        </div>
      </div>

      <div className="split">
        <div>
          {data.questions.map((question, index) => {
            const answer = answers[question.id] || {}
            return (
              <div className={`q-card${flagged[question.id] ? ' flagged' : ''}`} key={question.id} id={`q-${question.id}`}>
                <div className="q-head">
                  <span className="q-num">سؤال {index + 1}</span>
                  <Badge>{QUESTION_TYPES[question.type] || 'سؤال'}</Badge>
                  <button
                    type="button"
                    className={`flag-btn${flagged[question.id] ? ' on' : ''}`}
                    onClick={() => toggleFlag(question.id)}
                    aria-pressed={!!flagged[question.id]}
                    title="علّم السؤال للرجوع له (F)"
                  >
                    <Icon name="bookmark" />
                    {flagged[question.id] ? 'معلَّم' : 'علّم'}
                  </button>
                  <span className="q-num num" style={{ marginInlineStart: 'auto' }}>
                    {question.points} درجة
                  </span>
                </div>
                <StemText text={question.text} />
                <div style={{ marginTop: 12 }}>
                  {/* صح/غلط ليه شكل مختلف عن الاختيار من متعدد: زرارين واضحين،
                      ونفس الـoptionId ونفس التصحيح. الراديو جوه label فالكيبورد
                      وقارئ الشاشة بيفضلوا شغالين زي أي مجموعة راديو. */}
                  {question.type === 'true_false' && (
                    <div className="tf-row" role="radiogroup" aria-label="الإجابة">
                      {question.options.map((option) => {
                        const selected = answer.optionId === option.id
                        return (
                          <label key={option.id} className={`tf-btn${selected ? ' tf-on' : ''}`}>
                            <input
                              type="radio"
                              className="sr-only"
                              name={question.id}
                              checked={selected}
                              onChange={() => setAnswer(question.id, { optionId: option.id })}
                            />
                            <span>{option.text}</span>
                          </label>
                        )
                      })}
                    </div>
                  )}

                  {question.type === 'mcq' &&
                    question.options.map((option) => {
                      const selected = answer.optionId === option.id
                      const cls = selected ? 'opt selected' : 'opt'
                      return (
                        <label key={option.id} className={cls}>
                          <input type="radio" name={question.id} checked={selected} onChange={() => setAnswer(question.id, { optionId: option.id })} />
                          <span className="opt-text">{option.text}</span>
                        </label>
                      )
                    })}

                  {question.type === 'multi_select' &&
                    question.options.map((option) => {
                      const list: string[] = Array.isArray(answer.optionIds) ? answer.optionIds : []
                      const selected = list.includes(option.id)
                      const cls = selected ? 'opt selected' : 'opt'
                      return (
                        <label key={option.id} className={cls}>
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => {
                              const next = selected ? list.filter((x) => x !== option.id) : [...list, option.id]
                              setAnswer(question.id, { optionIds: next })
                            }}
                          />
                          <span className="opt-text">{option.text}</span>
                        </label>
                      )
                    })}

                  {question.type === 'short_answer' && (
                    <div>
                      <textarea
                        className="textarea"
                        placeholder="اكتب إجابتك هنا…"
                        value={answer.text || ''}
                        onChange={(e) => setAnswer(question.id, { text: e.target.value }, 700)}
                      />
                      <span className="hint">الإجابة المقالية بتتصحح يدويًا من فريق المحتوى، وهتشوف الإجابة النموذجية بعد التسليم.</span>
                    </div>
                  )}

                  {question.type === 'matching' && (
                    <div>
                      {question.pairs.map((pair) => (
                        <div className="match-row" key={pair.id}>
                          <div className="small">{pair.left_text}</div>
                          <select
                            className="select"
                            value={answer.mapping?.[pair.id] || ''}
                            onChange={(e) => setAnswer(question.id, { mapping: { ...(answer.mapping || {}), [pair.id]: e.target.value } })}
                          >
                            <option value="">اختر المطابق…</option>
                            {question.rightOptions.map((right) => (
                              <option key={right} value={right}>
                                {right}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )
          })}
        </div>

        <aside>
          <div className="panel" style={{ position: 'sticky', top: 120 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>الأسئلة</div>
            {/* مفتاح صغير: الحالة الحالية والمعلَّم كانوا بيتشابهوا */}
            <div className="nav-legend">
              <span className="nav-legend-item">
                <i className="nav-dot nav-dot-done" aria-hidden="true" /> مُجاب
              </span>
              <span className="nav-legend-item">
                <i className="nav-dot nav-dot-current" aria-hidden="true" /> الحالي
              </span>
              <span className="nav-legend-item">
                <i className="nav-dot nav-dot-flagged" aria-hidden="true" /> معلَّم
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {data.questions.map((question, index) => {
                const answered = answers[question.id] && (answers[question.id].optionId || answers[question.id].text || (answers[question.id].optionIds || []).length || (answers[question.id].mapping && Object.values(answers[question.id].mapping).some(Boolean)))
                return (
                  <a
                    key={question.id}
                    href={`#q-${question.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      goTo(index)
                    }}
                    className={`num nav-cell${answered ? ' done' : ''}${flagged[question.id] ? ' flagged' : ''}${index === active ? ' current' : ''}`}
                  >
                    {index + 1}
                  </a>
                )
              })}
            </div>
            <div className="divider" />
            <p className="panel-note">
              {unanswered > 0 ? `فاضل ${unanswered} سؤال من غير إجابة.` : 'كل الأسئلة مُجابة.'} الإجابات بتتحفظ تلقائيًا.
            </p>
            {flagCount > 0 && (
              <p className="panel-note" style={{ color: 'var(--amber)' }}>
                <Icon name="bookmark" /> {flagCount} سؤال معلَّم للرجوع له.
              </p>
            )}
            <div className="divider" />
            <div className="kbd-hint">
              <span><kbd>1</kbd>–<kbd>4</kbd> اختيار</span>
              <span><kbd>Enter</kbd> التالي</span>
              <span><kbd>F</kbd> تعليم</span>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        open={confirm}
        title="تسليم الامتحان"
        onClose={() => setConfirm(false)}
        footer={
          <>
            <button
              className="btn"
              disabled={busy}
              onClick={async () => {
                setConfirm(false)
                await submit()
              }}
            >
              {busy ? 'جارٍ التسليم…' : 'تأكيد التسليم'}
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirm(false)}>
              رجوع للأسئلة
            </button>
          </>
        }
      >
        <p>بعد التسليم مش هتقدر تعدّل إجاباتك.</p>
        {unanswered > 0 && (
          <p style={{ marginTop: 8, color: 'var(--danger)' }}>
            <Icon name="alert" /> فيه {unanswered} سؤال من غير إجابة، وهيتحسبوا صفر.
          </p>
        )}
        {flagCount > 0 && (
          <p style={{ marginTop: 8, color: 'var(--amber)' }}>
            <Icon name="bookmark" /> فيه {flagCount} سؤال معلَّم إنك ترجع له. متأكد إنك خلصت؟
          </p>
        )}
      </Modal>
    </>
  )
}
