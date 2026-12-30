import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { Icon, Loading, PageHead, SectionHead } from '../components/ui'
import { Avatar, DEFAULT_LOOK, HAIR_COLORS, HAIR_STYLES, SHIRT_COLORS, SKIN_TONES, type AvatarLook } from '../components/Avatar'

type Passage = {
  chapterId: string
  chapterTitle: string
  subjectId: string
  subjectName: string
  sectionIndex: number
  sectionTitle: string
  snippet: string
  boardUrl: string
  lectureUrl: string
}
type AskReply = {
  kind: 'content' | 'help' | 'none'
  answer: string
  passages: Passage[]
  links: { label: string; to: string }[]
  suggestions: { chapterId: string; chapterTitle: string; sectionTitle: string }[]
}
type QuizQuestion = { id: string; text: string; explanation?: string; options: { text: string; correct: number }[] }
type Turn =
  | { role: 'user'; text: string }
  | { role: 'assistant'; reply: AskReply }
  | { role: 'quiz'; chapterTitle: string; questions: QuizQuestion[] }
  | { role: 'recommend'; text: string; lectureUrl?: string | null; boardUrl?: string | null }

export function AssistantPage() {
  const [look, setLook] = useState<AvatarLook>(DEFAULT_LOOK)
  const [savedLook, setSavedLook] = useState<AvatarLook>(DEFAULT_LOOK)
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([])
  const [subjectId, setSubjectId] = useState('')
  const [showLook, setShowLook] = useState(false)
  const streamRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    api
      .get<{ avatar: AvatarLook | null }>('/assistant/me')
      .then((res) => {
        if (res.avatar) {
          setLook({ ...DEFAULT_LOOK, ...res.avatar })
          setSavedLook({ ...DEFAULT_LOOK, ...res.avatar })
        }
      })
      .catch(() => null)
    api
      .get<{ subjects: { id: string; name: string }[] }>('/subjects')
      .then((res) => setSubjects(res.subjects))
      .catch(() => setSubjects([]))
  }, [])

  useEffect(() => {
    const node = streamRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [turns])

  const saveLook = async (next: AvatarLook) => {
    setLook(next)
    try {
      await api.post('/assistant/avatar', { avatar: next })
      setSavedLook(next)
    } catch {
      /* the look stays local if saving fails */
    }
  }

  const ask = async (text: string) => {
    const value = text.trim()
    if (!value || busy) return
    setQuestion('')
    setTurns((prev) => [...prev, { role: 'user', text: value }])
    setBusy(true)
    try {
      const reply = await api.post<AskReply>('/assistant/ask', { question: value, subject_id: subjectId || null })
      setTurns((prev) => [...prev, { role: 'assistant', reply }])
    } catch (e: any) {
      setTurns((prev) => [
        ...prev,
        { role: 'assistant', reply: { kind: 'none', answer: e.message || 'حصلت مشكلة، جرّب تاني.', passages: [], links: [], suggestions: [] } },
      ])
    } finally {
      setBusy(false)
    }
  }

  const quizMe = async (passage: Passage) => {
    if (busy) return
    setBusy(true)
    try {
      const res = await api.post<{ questions: QuizQuestion[]; note?: string }>('/assistant/quiz', {
        chapter_id: passage.chapterId,
        section_title: passage.sectionTitle,
      })
      setTurns((prev) => [...prev, { role: 'quiz', chapterTitle: passage.chapterTitle, questions: res.questions }])
    } catch (e: any) {
      setTurns((prev) => [...prev, { role: 'recommend', text: e.message || 'مفيش أسئلة على الجزء ده.' }])
    } finally {
      setBusy(false)
    }
  }

  const recommend = async () => {
    if (busy) return
    setBusy(true)
    try {
      const res = await api.get<{ recommendation: { text: string; lectureUrl?: string; boardUrl?: string } | null }>('/assistant/next')
      setTurns((prev) => [
        ...prev,
        res.recommendation
          ? { role: 'recommend', text: res.recommendation.text, lectureUrl: res.recommendation.lectureUrl, boardUrl: res.recommendation.boardUrl }
          : { role: 'recommend', text: 'مفيش بيانات كفاية لحد الآن.' },
      ])
    } catch {
      setTurns((prev) => [...prev, { role: 'recommend', text: 'مقدرتش أقرا تقدمك دلوقتي.' }])
    } finally {
      setBusy(false)
    }
  }

  const chips = useMemo(
    () => [
      { label: 'اشرحلي شروط ممارسة الحق', run: () => ask('اشرحلي شروط ممارسة الحق') },
      { label: 'إيه اللي أذاكره بعد كذا؟', run: recommend },
      { label: 'إزاي أنزّل محاضرة أوفلاين؟', run: () => ask('إزاي أنزّل محاضرة أوفلاين؟') },
      { label: 'إزاي أعمل روم مذاكرة؟', run: () => ask('إزاي أعمل روم مذاكرة؟') },
    ],
    [busy, subjectId],
  )

  return (
    <>
      <PageHead
        title="المساعد"
        sub="مساعدك بيجاوب من محتوى المنهج ومن إرشادات المنصة بس — مش من أي حاجة تانية."
        actions={
          <button type="button" className="btn btn-quiet" onClick={() => setShowLook((value) => !value)}>
            <Icon name="users" />
            شكل المساعد
          </button>
        }
      />

      <div className="assistant-layout">
        <section className="panel assistant-chat">
          <div className="assistant-stream" ref={streamRef}>
            {turns.length === 0 && (
              <div className="assistant-empty">
                <Avatar look={look} size={82} />
                <p>اسألني عن أي جزء في محاضراتك، أو عن طريقة استخدام المنصة. لو مش لاقي السؤال في المحتوى هقولك بصراحة.</p>
              </div>
            )}
            {turns.map((turn, index) => {
              if (turn.role === 'user') {
                return (
                  <div key={index} className="assistant-row mine">
                    <div className="assistant-bubble">{turn.text}</div>
                  </div>
                )
              }
              if (turn.role === 'assistant') {
                return (
                  <div key={index} className="assistant-row">
                    <Avatar look={look} size={38} />
                    <div className="assistant-bubble">
                      <p>{turn.reply.answer}</p>
                      {turn.reply.passages.map((passage) => (
                        <div key={`${passage.chapterId}-${passage.sectionIndex}`} className="assistant-passage">
                          <div className="assistant-passage-head">
                            <strong>{passage.sectionTitle}</strong>
                            <span className="small muted">
                              {passage.subjectName} · {passage.chapterTitle}
                            </span>
                          </div>
                          <p className="assistant-snippet">{passage.snippet}</p>
                          <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                            <Link className="chip" to={passage.lectureUrl}>
                              المحاضرة
                            </Link>
                            <Link className="chip" to={passage.boardUrl}>
                              السبورة عند الجزء ده
                            </Link>
                            <button type="button" className="chip" onClick={() => quizMe(passage)}>
                              اختبرني في الجزء ده
                            </button>
                          </div>
                        </div>
                      ))}
                      {turn.reply.links.map((link) => (
                        <Link key={link.to} className="chip" to={link.to} style={{ marginInlineEnd: 6 }}>
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )
              }
              if (turn.role === 'quiz') {
                return (
                  <div key={index} className="assistant-row">
                    <Avatar look={look} size={38} />
                    <div className="assistant-bubble">
                      <p className="small muted">أسئلة من بنك أسئلة المنصة على «{turn.chapterTitle}»:</p>
                      {turn.questions.length === 0 && <p>مفيش أسئلة جاهزة على الجزء ده.</p>}
                      {turn.questions.map((item) => (
                        <QuizBlock key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                )
              }
              return (
                <div key={index} className="assistant-row">
                  <Avatar look={look} size={38} />
                  <div className="assistant-bubble">
                    <p>{turn.text}</p>
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      {turn.lectureUrl && (
                        <Link className="chip" to={turn.lectureUrl}>
                          افتح المحاضرة
                        </Link>
                      )}
                      {turn.boardUrl && (
                        <Link className="chip" to={turn.boardUrl}>
                          السبورة
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            {busy && <div className="small muted">المساعد بيدوّر في المحتوى…</div>}
          </div>

          <div className="assistant-chips">
            {chips.map((chip) => (
              <button key={chip.label} type="button" className="chip" onClick={chip.run} disabled={busy}>
                {chip.label}
              </button>
            ))}
          </div>

          <form
            className="assistant-compose"
            onSubmit={(event) => {
              event.preventDefault()
              ask(question)
            }}
          >
            <select className="select" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} style={{ maxWidth: 130 }}>
              <option value="">كل المواد</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            <input className="input" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="اكتب سؤالك…" maxLength={400} />
            <button className="btn btn-primary" type="submit" disabled={busy || !question.trim()}>
              اسأل
            </button>
          </form>
        </section>

        <aside className={`assistant-side ${showLook ? 'open' : ''}`}>
          <div className="panel assistant-look">
            <SectionHead title="شكل المساعد" />
            <div className="assistant-preview">
              <Avatar look={look} size={112} />
            </div>
            <label className="label">لون البشرة</label>
            <div className="swatches">
              {SKIN_TONES.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`swatch ${look.skin === color ? 'on' : ''}`}
                  style={{ background: color }}
                  aria-label="لون البشرة"
                  onClick={() => saveLook({ ...look, skin: color })}
                />
              ))}
            </div>
            <label className="label">الشعر</label>
            <div className="swatches">
              {HAIR_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  className={`chip ${look.hair === style.id ? 'on' : ''}`}
                  onClick={() => saveLook({ ...look, hair: style.id })}
                >
                  {style.label}
                </button>
              ))}
            </div>
            <label className="label">لون الشعر</label>
            <div className="swatches">
              {HAIR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`swatch ${look.hairColor === color ? 'on' : ''}`}
                  style={{ background: color }}
                  aria-label="لون الشعر"
                  onClick={() => saveLook({ ...look, hairColor: color })}
                />
              ))}
            </div>
            <label className="label">الهدوم</label>
            <div className="swatches">
              {SHIRT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`swatch ${look.shirt === color ? 'on' : ''}`}
                  style={{ background: color }}
                  aria-label="لون الهدوم"
                  onClick={() => saveLook({ ...look, shirt: color })}
                />
              ))}
            </div>
            <label className="label">تفاصيل</label>
            <div className="swatches">
              <button type="button" className={`chip ${look.accessory === 'none' ? 'on' : ''}`} onClick={() => saveLook({ ...look, accessory: 'none' })}>
                من غير نضارة
              </button>
              <button type="button" className={`chip ${look.accessory === 'glasses' ? 'on' : ''}`} onClick={() => saveLook({ ...look, accessory: 'glasses' })}>
                نضارة
              </button>
              <button type="button" className={`chip ${look.face === 'oval' ? 'on' : ''}`} onClick={() => saveLook({ ...look, face: 'oval' })}>
                وجه بيضاوي
              </button>
              <button type="button" className={`chip ${look.face === 'round' ? 'on' : ''}`} onClick={() => saveLook({ ...look, face: 'round' })}>
                وجه دائري
              </button>
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              {JSON.stringify(look) === JSON.stringify(savedLook) ? 'الشكل محفوظ على حسابك.' : 'جارٍ الحفظ…'}
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}

function QuizBlock({ item }: { item: QuizQuestion }) {
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <div className="assistant-quiz">
      <p style={{ fontWeight: 600, marginBottom: 6 }}>{item.text}</p>
      <div className="assistant-quiz-options">
        {item.options.map((option, index) => {
          const correct = Number(option.correct) === 1
          const state = picked === null ? '' : correct ? 'right' : picked === index ? 'wrong' : ''
          return (
            <button key={index} type="button" className={`chip ${state}`} onClick={() => setPicked(index)} disabled={picked !== null}>
              {option.text}
            </button>
          )
        })}
      </div>
      {picked !== null && item.explanation && <p className="small muted" style={{ marginTop: 6 }}>{item.explanation}</p>}
    </div>
  )
}
