import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Icon, Loading, PageHead } from '../components/ui'
import { splitSections } from './Chapter'
import { isSaved, readChapterPayload, useOnline } from '../lib/offline'
import { FloatingList } from '../components/FloatingList'

type ChapterPayload = {
  chapter: { id: string; title: string; summary?: string; content: string; source_note?: string }
  subject: { id: string; name: string }
}

type Step = { section: number; title: boolean; text: string }

/** Markdown inline markers are dropped so the board writes plain lesson text. */
function plain(line: string) {
  return line
    .replace(/^[-*]\s+/, '• ')
    .replace(/^\d+\.\s+/, '')
    .replace(/^>\s*/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|\s)\*([^*]+)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
}

function stepsOf(content: string): Step[] {
  const steps: Step[] = []
  splitSections(content).forEach((section, index) => {
    if (section.title) steps.push({ section: index, title: true, text: section.title })
    for (const raw of section.markdown.split('\n')) {
      const text = plain(raw)
      if (!text) continue
      steps.push({ section: index, title: false, text })
    }
  })
  return steps
}

export function WhiteboardPage() {
  const { id } = useParams()
  const [search] = useSearchParams()
  const roomId = search.get('room')
  const [data, setData] = useState<ChapterPayload | null>(null)
  const [error, setError] = useState('')
  const [offlineCopy, setOfflineCopy] = useState(false)
  const online = useOnline()
  const [step, setStep] = useState(0)
  const [typed, setTyped] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [silent, setSilent] = useState<number[]>([])
  const [retry, setRetry] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const [gesture, setGesture] = useState(0)
  const board = useRef<HTMLDivElement | null>(null)
  const voice = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!id) return
    api
      .get<ChapterPayload>(`/chapters/${id}`)
      .then((res) => setData(res))
      .catch(async (e) => {
        const cached = id ? await readChapterPayload<ChapterPayload>(id) : null
        if (cached) {
          setData(cached)
          setOfflineCopy(true)
          return
        }
        setError('المحاضرة دي مش متاحة أوفلاين — حمّلها الأول من صفحة المحاضرة وانت متصل بالإنترنت.')
      })
  }, [id])

  const steps = useMemo(() => (data ? stepsOf(data.chapter.content) : []), [data])
  const current = steps[step]
  const sections = useMemo(() => {
    const seen: { index: number; title: string; at: number }[] = []
    steps.forEach((entry, at) => {
      if (entry.title && !seen.some((s) => s.index === entry.section)) {
        seen.push({ index: entry.section, title: entry.text, at })
      }
    })
    return seen
  }, [steps])

  useEffect(() => {
    setTyped(0)
  }, [step])

  /* one clip per section: <n>.mp3, n = the section's 1-based order in this lecture */
  const sectionOrder = useMemo(
    () => (current ? sections.findIndex((entry) => entry.index === current.section) : -1),
    [sections, current],
  )
  const sectionSilent = sectionOrder < 0 || silent.includes(sectionOrder)
  const withVoice = !muted && !sectionSilent && !blocked
  const clip =
    data && sectionOrder >= 0
      ? `/board/${data.chapter.id}/${sectionOrder + 1}.mp3${retry ? `?r=${retry}` : ''}`
      : ''

  useEffect(() => {
    setRetry(0)
  }, [sectionOrder])

  useEffect(() => {
    const element = voice.current
    if (!element || !clip) return
    element.src = clip
    element.load()
  }, [clip])

  useEffect(() => {
    const element = voice.current
    if (!element || !clip) return
    if (playing && !muted) {
      const attempt = element.play()
      if (attempt && typeof attempt.catch === 'function') {
        attempt.then(() => setBlocked(false)).catch(() => {
          /* the browser refused to start the clip (usually a gesture policy on a phone):
             keep the board moving without the voice instead of freezing on a blank page */
          setBlocked(true)
        })
      }
    } else element.pause()
  }, [playing, muted, clip, gesture])

  /* while a section's clip plays, the voice drives the board: each step owns a slice of
     the clip's time in proportion to its length, and the line types inside its own slice */
  useEffect(() => {
    if (!playing || !withVoice || sectionOrder < 0) return
    const element = voice.current
    if (!element) return
    const start = sections[sectionOrder].at
    const end = sections[sectionOrder + 1]?.at ?? steps.length
    const slice = steps.slice(start, end)
    if (!slice.length) return
    const lens = slice.map((entry) => Math.max(1, entry.text.length))
    const total = lens.reduce((sum, len) => sum + len, 0)
    let acc = 0
    const bounds = lens.map((len) => {
      const from = acc / total
      acc += len
      return [from, acc / total] as [number, number]
    })
    let frame = 0
    const tick = () => {
      const duration = element.duration || 0
      if (duration > 0) {
        const progress = Math.min(0.9999, Math.max(0, element.currentTime / duration))
        let index = bounds.findIndex(([from, to]) => progress >= from && progress < to)
        if (index < 0) index = progress >= 1 ? bounds.length - 1 : 0
        const [from, to] = bounds[index]
        const share = to > from ? (progress - from) / (to - from) : 1
        const target = start + index
        setStep((value) => (value === target ? value : target))
        setTyped(Math.round(share * slice[index].text.length))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, withVoice, sectionOrder, sections, steps])

  useEffect(() => {
    if (!current || !playing || withVoice) return
    if (typed >= current.text.length) {
      if (withVoice) return
      const handle = setTimeout(() => {
        if (step < steps.length - 1) setStep((value) => value + 1)
        else setPlaying(false)
      }, 850)
      return () => clearTimeout(handle)
    }
    const handle = setTimeout(() => setTyped((value) => value + 1), 16)
    return () => clearTimeout(handle)
  }, [typed, playing, step, current, steps.length, withVoice])

  useEffect(() => {
    const node = board.current
    if (node) node.scrollTop = node.scrollHeight
  }, [step, typed])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />
  if (!steps.length) {
    return (
      <div className="panel">
        <h2>السبورة</h2>
        <p className="muted">المحاضرة دي لسه مفيش لها نص منشور، فالسبورة مفيش عندها حاجة تكتبها.</p>
      </div>
    )
  }

  const percent = steps.length ? Math.round(((step + (typed ? 1 : 0)) / steps.length) * 100) : 0

  return (
    <>
      <PageHead
        title="السبورة"
        sub={`${data.subject.name} — ${data.chapter.title}. الشرح بيتكتب على السبورة خطوة خطوة.`}
        actions={
          <>
            {roomId && (
              <Link className="btn" to={`/rooms/${roomId}`}>
                <Icon name="users" />
                رجوع للغرفة
              </Link>
            )}
            <Link className="btn btn-ghost" to={`/subjects/${data.subject.id}/chapters/${data.chapter.id}`}>
              <Icon name="arrow" />
              رجوع للمحاضرة
            </Link>
          </>
        }
      />

      <div className="board-layout">
        <FloatingList
          title="أجزاء المحاضرة"
          storageKey="tahsil:rail:board"
          items={sections.map((section) => ({ id: `board-sec-${section.index}`, label: section.title }))}
          activeId={sectionOrder >= 0 ? `board-sec-${sections[sectionOrder].index}` : undefined}
          onPick={(item) => {
            const target = sections.find((section) => `board-sec-${section.index}` === item.id)
            if (target) {
              setStep(target.at)
              setTyped(0)
            }
          }}
        />
        <div className="board-shell">
        <div className="board-bar">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const next = !playing
              if (next && voice.current && !muted) {
                /* start the clip inside the tap itself: phones only allow audio from a real gesture */
                const attempt = voice.current.play()
                if (attempt && typeof attempt.catch === 'function') attempt.then(() => setBlocked(false)).catch(() => setBlocked(true))
              }
              setGesture((value) => value + 1)
              setPlaying(next)
            }}
          >
            {playing ? '⏸ إيقاف' : '▶ تشغيل'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMuted((value) => !value)}>
            {muted ? '🔇 الصوت مقفول' : '🔊 الصوت شغال'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setStep((value) => Math.max(0, value - 1))}
            disabled={step === 0}
          >
            السابق
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setStep((value) => Math.min(steps.length - 1, value + 1))}
            disabled={step >= steps.length - 1}
          >
            التالي
          </button>
          <select
            className="select board-jump"
            value={current ? current.section : 0}
            onChange={(event) => {
              const target = sections.find((entry) => entry.index === Number(event.target.value))
              if (target) setStep(target.at)
            }}
            aria-label="انتقل إلى جزء"
          >
            {sections.map((entry) => (
              <option key={entry.index} value={entry.index}>
                {entry.title}
              </option>
            ))}
          </select>
          {sectionSilent && <span className="small muted">الصوت لسه مش جاهز للجزء ده</span>}
          {data && isSaved(data.chapter.id) && (
            <span className="chip chip-saved">محفوظة أوفلاين</span>
          )}
          <span className="board-count small muted">
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {Math.min(step + 1, steps.length)} / {steps.length}
            </span>
          </span>
        </div>

        <div className="board-progress">
          <span style={{ width: `${percent}%` }} />
        </div>

        <div className="board" ref={board}>
          {steps.slice(0, step + 1).map((entry, index) => {
            const text = index < step ? entry.text : entry.text.slice(0, typed)
            if (entry.title) {
              return (
                <div className="board-title" key={index}>
                  {text}
                  {index === step && <span className="caret" />}
                </div>
              )
            }
            return (
              <p className="board-line" key={index}>
                {text}
                {index === step && <span className="caret" />}
              </p>
            )
          })}
        </div>

        {blocked && (
          <div className="offline-note">
            المتصفح منع تشغيل الصوت في الجلسة دي، فالسبورة بتكتب بدون صوت. دوس «▶ تشغيل» تاني وهيتشغّل.
          </div>
        )}
        <audio
          ref={voice}
          src={clip}
          preload="auto"
          playsInline
          onError={() => {
            /* a clip that fails once is usually a stale edge copy: ask again with a fresh URL before giving up */
            if (retry < 2) setRetry((value) => value + 1)
            else setSilent((prev) => (sectionOrder >= 0 && !prev.includes(sectionOrder) ? [...prev, sectionOrder] : prev))
          }}
          onEnded={() => {
            const next = sections[sectionOrder + 1]
            if (next) setStep(next.at)
            else {
              setStep(Math.max(0, steps.length - 1))
              setPlaying(false)
            }
          }}
        />

        <div className="board-caption">
          <span className="eyebrow">الشرح</span>
          <span>{current ? current.text : ''}</span>
        </div>
        </div>
      </div>
    </>
  )
}
