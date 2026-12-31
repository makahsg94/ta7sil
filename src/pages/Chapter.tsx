import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { offlineContent } from '../lib/offline'
import { api } from '../lib/api'
import { EXAM_MODES, RESOURCE_KINDS, minutesLabel } from '../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, Progress, useToast } from '../components/ui'
import { SubjectNav, subjectNavItems } from '../components/SubjectNav'
import { openResource } from './Subjects'
import { FloatingList } from '../components/FloatingList'
import { FloatingAssistant } from '../components/FloatingAssistant'
import { AnnotatedProse } from '../components/AnnotatedProse'
import { decorateSayable, speakEnglish } from '../lib/say'
import { clearLecture, downloadLecture, isSaved, readChapterPayload, useOnline } from '../lib/offline'

function escapeHtml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function inline(text: string) {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\s)\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
}

export function renderMarkdown(source: string): string {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let listType: 'ul' | 'ol' | null = null
  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`)
      listType = null
    }
  }
  for (const raw of lines) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      closeList()
      continue
    }
    if (/^---+$/.test(line.trim())) {
      closeList()
      out.push('<hr />')
      continue
    }
    const heading = line.match(/^(#{3,4})\s+(.*)$/)
    if (heading) {
      closeList()
      const level = Math.min(4, heading[1].length)
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`)
      continue
    }
    if (/^[-*]\s+/.test(line)) {
      if (listType !== 'ul') {
        closeList()
        out.push('<ul>')
        listType = 'ul'
      }
      out.push(`<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`)
      continue
    }
    if (/^\d+[.)]\s+/.test(line)) {
      if (listType !== 'ol') {
        closeList()
        out.push('<ol>')
        listType = 'ol'
      }
      out.push(`<li>${inline(line.replace(/^\d+[.)]\s+/, ''))}</li>`)
      continue
    }
    if (/^>\s?/.test(line)) {
      closeList()
      out.push(`<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`)
      continue
    }
    closeList()
    out.push(`<p>${inline(line)}</p>`)
  }
  closeList()
  return out.join('\n')
}

type Section = { key: string; title: string; markdown: string }

export function splitSections(content: string): Section[] {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n')
  const sections: Section[] = []
  let current: Section = { key: 'intro', title: '', markdown: '' }
  const buffer: string[] = []

  const flush = () => {
    if (!current) return
    current.markdown = buffer.join('\n').trim()
    if (current.markdown) sections.push(current)
    buffer.length = 0
  }

  for (const line of lines) {
    const heading = line.match(/^##\s+(.*)$/)
    if (heading) {
      flush()
      const title = heading[1].trim()
      current = { key: `s${sections.length + 1}-${title.slice(0, 24)}`, title, markdown: '' }
      continue
    }
    buffer.push(line)
  }
  flush()
  return sections
}

function highlightTerms(html: string, glossary: { term: string; def: string }[]) {
  let out = html
  const used = new Set<string>()
  for (const item of glossary) {
    if (!item.term || used.has(item.term)) continue
    const safe = escapeHtml(item.term)
    if (out.includes(safe)) {
      out = out.replace(safe, `<button type="button" class="term" data-term="${escapeHtml(item.term)}">${safe}</button>`)
      used.add(item.term)
    }
  }
  return out
}

type QuizItem = { id: string; section: string | null; q: string; options: string[] }

type ChapterData = {
  chapter: { id: string; title: string; summary?: string; content?: string; source_note?: string }
  subject: { id: string; name: string }
  prev: { id: string; title: string } | null
  next: { id: string; title: string } | null
  resources: { id: string; title: string; kind: string; source_attribution?: string; done: number }[]
  exams: { id: string; title: string; mode: string; duration_minutes: number; question_count: number }[]
  quiz: QuizItem[]
  glossary: { term: string; def: string }[]
  progress: { sections: string[]; quizCorrect: number; quizTotal: number }
}

function QuizCard({ item, onAnswer }: { item: QuizItem; onAnswer: (itemId: string, index: number) => Promise<{ correct: boolean; correctIndex: number; explain: string | null }> }) {
  const [chosen, setChosen] = useState<number | null>(null)
  const [result, setResult] = useState<{ correct: boolean; correctIndex: number; explain: string | null } | null>(null)
  const [busy, setBusy] = useState(false)

  const answer = async (index: number) => {
    if (chosen !== null || busy) return
    setBusy(true)
    setChosen(index)
    try {
      const res = await onAnswer(item.id, index)
      setResult(res)
    } catch {
      setChosen(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="quiz-card">
      <div className="quiz-q">{item.q}</div>
      <div>
        {item.options.map((option, index) => {
          const isChosen = chosen === index
          const isCorrect = result ? result.correctIndex === index : false
          const cls = result ? (isCorrect ? 'quiz-opt correct' : isChosen ? 'quiz-opt wrong' : 'quiz-opt') : isChosen ? 'quiz-opt chosen' : 'quiz-opt'
          return (
            <button key={index} type="button" className={cls} onClick={() => answer(index)} disabled={chosen !== null}>
              <span className="label">{['أ', 'ب', 'ج', 'د', 'هـ'][index] || index + 1}</span>
              <span className="text">{option}</span>
              {result && isCorrect && <Icon name="check" />}
              {result && isChosen && !isCorrect && <Icon name="x" />}
            </button>
          )
        })}
      </div>
      {result && (
        <div className={`quiz-feedback ${result.correct ? 'ok' : 'bad'}`}>
          {result.correct ? 'إجابة صحيحة' : 'إجابة غير صحيحة'}
          {result.explain && <p>{result.explain}</p>}
        </div>
      )}
    </div>
  )
}

export function ChapterPage() {
  const { subjectId, chapterId } = useParams()
  const push = useToast()
  const [data, setData] = useState<ChapterData | null>(null)
  const [error, setError] = useState('')
  const [offlineCopy, setOfflineCopy] = useState(false)
  const [saved, setSaved] = useState(() => (chapterId ? isSaved(chapterId) : false))
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const online = useOnline()
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [done, setDone] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)
  const noteTimer = useRef<any>(null)
  const [term, setTerm] = useState<{ term: string; def: string } | null>(null)
  const [answered, setAnswered] = useState<Record<string, boolean>>({})
  const [score, setScore] = useState(0)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [scrollPercent, setScrollPercent] = useState(0)

  useEffect(() => {
    if (!chapterId) return
    setData(null)
    api
      .get<ChapterData>(`/chapters/${chapterId}`)
      .then((res) => {
        setData(res)
        setDone(res.progress.sections || [])
        try {
          setNote(localStorage.getItem(`tahsil.note.${chapterId}`) || '')
        } catch {
          /* ignore */
        }
        setScore(res.progress.quizCorrect || 0)
        const first = splitSections(res.chapter.content || '')[0]
        setOpen(first ? { [first.key]: true } : {})
      })
      .catch(async (e) => {
        const cached = chapterId ? await readChapterPayload<ChapterData>(chapterId) : null
        if (cached) {
          setData(cached)
          setOfflineCopy(true)
          const first = splitSections(cached.chapter.content || '')[0]
          setOpen(first ? { [first.key]: true } : {})
          return
        }
        setError('المحاضرة دي مش متاحة أوفلاين — حمّلها الأول من صفحة المحاضرة وانت متصل بالإنترنت.')
      })
  }, [chapterId])

  const sections = useMemo(() => splitSections(data?.chapter.content || ''), [data?.chapter.content])
  const quickChecks = useMemo(() => {
    const map = new Map<string, QuizItem[]>()
    for (const item of data?.quiz || []) {
      if (!item.section) continue
      const list = map.get(item.section) || []
      list.push(item)
      map.set(item.section, list)
    }
    return map
  }, [data?.quiz])
  const finalQuiz = useMemo(() => (data?.quiz || []).filter((item) => !item.section), [data?.quiz])
  const glossaryMap = useMemo(() => new Map((data?.glossary || []).map((item) => [item.term, item.def])), [data?.glossary])
  const articleRef = useRef<HTMLElement | null>(null)
  const onSayTap = (event: React.MouseEvent<HTMLElement>) => {
    const target = (event.target as HTMLElement).closest('.say, .term') as HTMLElement | null
    if (!target) return
    const word = target.dataset.say || target.dataset.term || target.textContent || ''
    speakEnglish(word)
  }
  useEffect(() => {
    const host = containerRef.current
    if (!host) return
    const run = () => decorateSayable(host)
    run()
    const observer = new MutationObserver(() => window.requestAnimationFrame(run))
    observer.observe(host, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [data?.chapter.content, data?.glossary])

  const onSayKey = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const target = (event.target as HTMLElement).closest('.say, .term') as HTMLElement | null
    if (!target) return
    event.preventDefault()
    speakEnglish(target.dataset.say || target.dataset.term || target.textContent || '')
  }

  const answerItem = useCallback(
    async (itemId: string, index: number) => {
      const res = await api.post<{ correct: boolean; correctIndex: number; explain: string | null }>(`/chapters/${chapterId}/quiz/${itemId}`, { optionIndex: index })
      if (res.correct) {
        setAnswered((prev) => {
          if (prev[itemId]) return prev
          setScore((current) => current + 1)
          return { ...prev, [itemId]: true }
        })
      } else {
        setAnswered((prev) => ({ ...prev, [itemId]: true }))
      }
      return res
    },
    [chapterId],
  )

  const toggleSection = useCallback(
    async (section: Section, next: boolean) => {
      setDone((prev) => (next ? [...prev, section.key] : prev.filter((key) => key !== section.key)))
      try {
        await api.post(`/chapters/${chapterId}/sections/${encodeURIComponent(section.key)}`, { done: next })
      } catch (e: any) {
        push(e.message, 'error')
        setDone((prev) => (next ? prev.filter((key) => key !== section.key) : [...prev, section.key]))
      }
    },
    [chapterId, push],
  )

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const total = doc.scrollHeight - window.innerHeight
      setScrollPercent(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [data])

  useEffect(() => {
    if (!data) return
    const blocks = Array.from(document.querySelectorAll('.section-block'))
    if (!('IntersectionObserver' in window)) {
      blocks.forEach((block) => block.classList.add('in'))
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement
            window.setTimeout(() => el.classList.add('in'), index * 40)
            observer.unobserve(el)
          }
        })
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    )
    blocks.forEach((block) => observer.observe(block))
    return () => observer.disconnect()
  }, [data, open])

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const handler = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      const el = target.closest('.term') as HTMLElement | null
      if (!el) return
      const word = el.getAttribute('data-term') || ''
      const def = glossaryMap.get(word)
      if (def) setTerm({ term: word, def })
    }
    node.addEventListener('click', handler)
    return () => node.removeEventListener('click', handler)
  }, [glossaryMap, data])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const percent = sections.length ? Math.round((done.filter((key) => sections.some((s) => s.key === key)).length / sections.length) * 100) : 0
  const quizTotal = finalQuiz.length

  return (
    <>
      <div className="row" style={{ marginBottom: 8, gap: 6 }}>
        <Link className="small muted" to={`/subjects/${subjectId || data.subject.id}`}>
          {data.subject.name}
        </Link>
        <span className="small muted">/</span>
        <span className="small muted">الفصول</span>
      </div>

      <SubjectNav
        items={subjectNavItems({
          subjectId: subjectId || data.subject.id,
          chapters: 0,
          resources: 0,
          exams: (data.exams || []).length,
          active: 'chapters',
        }).map((item) => ({ ...item, count: undefined }))}
      />

      {offlineCopy && (
        <div className="offline-note">
          بتقرا النسخة المحفوظة على الجهاز — آخر تحديث للمحتوى وقت التنزيل. الأسئلة والامتحانات محتاجة إنترنت.
        </div>
      )}

      <PageHead
        title={data.chapter.title}
        sub={data.chapter.source_note ? (data.chapter.source_note.startsWith('المصدر') ? data.chapter.source_note : `المصدر: ${data.chapter.source_note}`) : undefined}
        actions={
          <>
            {sections.length > 0 && (
              <Link className="btn" to={`/chapters/${data.chapter.id}/board`}>
                <Icon name="book" />
                السبورة
              </Link>
            )}
            <span className="offline-chip" title="الصفحة دي محفوظة على الجهاز وتفتح بدون نت">محفوظ على الجهاز</span>
            <Link className="btn btn-quiet" to={`/studio/${subjectId || data.subject.id}?chapter=${data.chapter.id}`}>
              <Icon name="file" />
              ملف المحاضرة
            </Link>
            {chapterId && (
              <button
                type="button"
                className="btn"
                disabled={!!progress}
                onClick={async () => {
                  const clips = sections.length
                  if (!clips) return
                  setProgress({ done: 0, total: clips })
                  try {
                    await downloadLecture({
                      chapterId,
                      title: data.chapter.title,
                      subject: data.subject.name,
                      clips,
                      payload: data,
                      onProgress: (done, total) => setProgress({ done, total }),
                    })
                    setSaved(true)
                    push('المحاضرة اتحفظت للاستخدام أوفلاين', 'ok')
                  } catch {
                    push('الصوت مش جاهز للمحاضرة دي، فمقدرتش أحفظها كاملة', 'error')
                  } finally {
                    setProgress(null)
                  }
                }}
              >
                <Icon name="download" />
                {progress
                  ? `جارٍ التنزيل ${progress.done}/${progress.total}`
                  : saved
                    ? 'محفوظة أوفلاين'
                    : 'نزّل المحاضرة'}
              </button>
            )}
            {saved && chapterId && (
              <button
                type="button"
                className="btn btn-quiet"
                onClick={async () => {
                  await clearLecture(chapterId, sections.length)
                  setSaved(false)
                  push('اتمسحت من التخزين', 'ok')
                }}
              >
                امسح من التخزين
              </button>
            )}
            <Link className="btn btn-quiet" to={`/subjects/${subjectId || data.subject.id}`}>
              رجوع للمادة
            </Link>
          </>
        }
      />

      <div className="reading-bar" aria-hidden="true">
        <span style={{ width: `${scrollPercent}%` }} />
      </div>

      {sections.length > 0 && (
        <div className="chapter-meta">
          <div className="stat-mini">
            <span className="tiny muted">الأقسام المكتملة</span>
            <b dir="ltr">
              {done.filter((key) => sections.some((s) => s.key === key)).length} / {sections.length}
            </b>
          </div>
          <div className="stat-mini">
            <span className="tiny muted">نتيجة المراجعة</span>
            <b dir="ltr">
              {score} / {quizTotal || 0}
            </b>
          </div>
          <div className="stat-mini grow-bar">
            <span className="tiny muted">تقدّم الفصل</span>
            <div style={{ marginTop: 4 }}>
              <Progress value={percent} />
            </div>
          </div>
        </div>
      )}


      <div className="split" ref={containerRef}>
        <div>
          {sections.map((section, index) => {
            const isOpen = !!open[section.key]
            const sectionDone = done.includes(section.key)
            const checks = quickChecks.get(section.title) || []
            return (
              <div className={`section-block ${isOpen ? 'open' : ''}`} key={section.key} id={`sec-${section.key}`}>
                <button
                  type="button"
                  className="section-toggle"
                  onClick={() => {
                    setOpen((prev) => ({ ...prev, [section.key]: !isOpen }))
                    if (!isOpen) {
                      window.setTimeout(() => {
                        document.getElementById(`sec-${section.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }, 60)
                    }
                  }}
                  aria-expanded={isOpen}
                >
                  <span className="section-index">{index + 1}</span>
                  <span className="section-title">{section.title || 'مقدمة'}</span>
                  {sectionDone && <Badge tone="ok">خلصته</Badge>}
                  <svg className="section-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                <div className="section-collapse">
                  <div>
                    <div className="section-body">
                      <div ref={articleRef} onClick={onSayTap} onKeyDown={onSayKey} role="presentation">
                        <AnnotatedProse className="prose prose-flat" html={highlightTerms(renderMarkdown(section.markdown), data.glossary)} />
                      </div>
                      {checks.length > 0 && (
                        <div className="quick-check">
                          <div className="quick-check-label">تحقق سريع</div>
                          {checks.map((item) => (
                            <QuizCard key={item.id} item={item} onAnswer={answerItem} />
                          ))}
                        </div>
                      )}
                      <label className="checkline" style={{ marginTop: 14 }}>
                        <input type="checkbox" checked={sectionDone} onChange={(e) => toggleSection(section, e.target.checked)} />
                        خلّصت القسم ده
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {finalQuiz.length > 0 && (
            <div className="section-block open" style={{ marginTop: 18 }}>
              <div className="section-toggle" style={{ cursor: 'default' }}>
                <span className="section-index num">✓</span>
                <span className="section-title">راجع نفسك</span>
                <span className="small muted num" dir="ltr" style={{ marginInlineStart: 'auto' }}>
                  {score} / {quizTotal}
                </span>
              </div>
              <div className="section-body">
                {finalQuiz.map((item) => (
                  <QuizCard key={item.id} item={item} onAnswer={answerItem} />
                ))}
                {Object.keys(answered).length >= quizTotal && quizTotal > 0 && (
                  <div className="success-text" style={{ marginTop: 10 }}>
                    خلصت الأسئلة: {score} من {quizTotal} صح.
                  </div>
                )}
              </div>
            </div>
          )}

          {!data.chapter.content && (
            <div className="panel">
              <EmptyState title="الشرح لسه مش مكتوب" text="الفصل ده متسجل في المادة لكن الشرح المنظم لسه ما اتنشرش." icon="book" />
            </div>
          )}

          <div className="row" style={{ justifyContent: 'space-between', marginTop: 28 }}>
            {data.prev ? (
              <Link className="btn btn-ghost btn-sm" to={`/subjects/${subjectId || data.subject.id}/chapters/${data.prev.id}`}>
                <Icon name="arrow" />
                {data.prev.title}
              </Link>
            ) : (
              <span />
            )}
            {data.next && (
              <Link className="btn btn-ghost btn-sm" to={`/subjects/${subjectId || data.subject.id}/chapters/${data.next.id}`}>
                {data.next.title}
                <Icon name="chevron" />
              </Link>
            )}
          </div>
        </div>

        <aside>
          <div className="rail-slot">
        <FloatingList
          title="محتويات الفصل"
          storageKey="tahsil:rail:chapter"
          sheetOnPhone
          items={sections.map((section) => ({ id: `sec-${section.key}`, label: section.title || 'مقدمة' }))}
          onPick={(item) => {
            const key = item.id.replace('sec-', '')
            setOpen((prev) => ({ ...prev, [key]: true }))
            window.setTimeout(() => {
              document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }, 80)
          }}
        />
          </div>

          {data.glossary.length > 0 && (
            <div className="panel" style={{ marginBottom: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>مصطلحات الفصل</div>
              {data.glossary.map((item) => (
                <div key={item.term} style={{ marginBottom: 8 }}>
                  <div className="small" style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button type="button" className="speak-btn" aria-label={`اسمع ${item.term}`} title="اسمع الكلمة" onClick={() => speakEnglish(item.term)}>
                      <Icon name="volume" />
                    </button>
                    {item.term}
                  </div>
                  <div className="tiny muted" style={{ lineHeight: 1.6 }}>{item.def}</div>
                </div>
              ))}
            </div>
          )}

          {data.resources.length > 0 && (
          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 10 }}>ملفات هذا الفصل</div>
            {data.resources.map((resource) => (
                <div key={resource.id} style={{ paddingBottom: 8, marginBottom: 8, borderBottom: '1px solid var(--line)' }}>
                  <button
                    type="button"
                    onClick={() => openResource(resource.id, push)}
                    style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'inherit' }}
                  >
                    <span className="small">{resource.title}</span>
                  </button>
                  <div className="row" style={{ gap: 6, marginTop: 2 }}>
                    <Badge>{RESOURCE_KINDS[resource.kind] || 'ملف'}</Badge>
                    {resource.done ? <Badge tone="ok">تمت المذاكرة</Badge> : null}
                  </div>
                </div>
              ))}
          </div>
          )}

          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>ملاحظاتي على المحاضرة</div>
            <textarea
              className="textarea"
              style={{ minHeight: 110, fontSize: 13 }}
              placeholder="اكتب هنا أي حاجة عايز تفتكرها من المحاضرة… بتتحفظ تلقائيًا على جهازك."
              value={note}
              onChange={(e) => {
                const value = e.target.value
                setNote(value)
                if (noteTimer.current) clearTimeout(noteTimer.current)
                noteTimer.current = setTimeout(() => {
                  try {
                    localStorage.setItem(`tahsil.note.${chapterId}`, value)
                    setNoteSaved(true)
                    setTimeout(() => setNoteSaved(false), 1500)
                  } catch {
                    /* ignore */
                  }
                }, 500)
              }}
            />
            <div className="tiny muted" style={{ marginTop: 6, minHeight: 16 }}>
              {noteSaved ? 'اتحفظت.' : 'ملاحظاتك محفوظة على جهازك بس، ومش بتظهر لأي حد تاني.'}
            </div>
          </div>

          {data.exams.length > 0 && (
            <div className="panel">
              <div className="eyebrow" style={{ marginBottom: 10 }}>امتحانات الفصل</div>
              {data.exams.map((exam) => (
                <Link key={exam.id} to={`/exams/${exam.id}`} className="row-item" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
                  <span className="row-main">
                    <span className="row-title" style={{ fontSize: 13.5 }}>{exam.title}</span>
                    <span className="row-meta">
                      <span>{EXAM_MODES[exam.mode]}</span>
                      <span>{exam.question_count} سؤال</span>
                      <span>{minutesLabel(exam.duration_minutes)}</span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </aside>
      </div>

      {sections.length > 0 && (
        <div className="chapter-foot">
          <div className="cf-row">
            <span className="cf-title">{data.chapter.title}</span>
            <span className="cf-meta num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {done.filter((key) => sections.some((section) => section.key === key)).length} / {sections.length}
            </span>
          </div>
          <div className="cf-bar" aria-hidden="true">
            <i style={{ width: `${percent}%` }} />
          </div>
          <div className="cf-note">
            {percent >= 100 ? 'خلصت أقسام المحاضرة كلها.' : `فاضل ${sections.length - done.filter((key) => sections.some((section) => section.key === key)).length} أقسام على ما تخلص المحاضرة.`}
          </div>
        </div>
      )}

      <FloatingAssistant chapterId={data.chapter.id} content={data.chapter.content || ''} />

      {term && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && setTerm(null)}>
          <div className="modal" style={{ maxWidth: 420 }} role="dialog" aria-label={term.term}>
            <div className="modal-head">
              <h3>{term.term}</h3>
              <button type="button" className="btn btn-quiet btn-sm close" onClick={() => setTerm(null)} aria-label="إغلاق">
                <Icon name="x" />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ lineHeight: 1.8 }}>{term.def}</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
