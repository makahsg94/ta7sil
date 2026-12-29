import { useMemo, useState } from 'react'
import { api } from '../lib/api'
import { Icon } from './ui'

type Point = { title: string; text: string }

/** نقاط المحاضرة الأساسية — بتتاخد من عناوين المحاضرة نفسها، مش من أي حاجة تانية. */
function keyPoints(content: string): Point[] {
  const blocks = String(content || '').split(/\n(?=##\s)/)
  const out: Point[] = []
  for (const block of blocks) {
    const m = block.match(/^##\s+(.+)\n([\s\S]*)$/)
    if (!m) continue
    const title = m[1].replace(/\*\*/g, '').trim()
    const body = m[2].split(/\n(?=##\s|###\s)/)[0].replace(/\*\*/g, '').replace(/\s+/g, ' ').trim()
    if (!title || !body) continue
    const first = body.split(/(?<=[.!؟?])\s+/)[0] || body
    out.push({ title, text: first.slice(0, 180) })
  }
  return out
}

export function LectureAssistant({ chapterId, content }: { chapterId: string; content: string }) {
  const points = useMemo(() => keyPoints(content), [content])
  const [marked, setMarked] = useState<Record<string, boolean>>({})
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState<number | null>(null)

  const ask = async (text: string) => {
    const q = text.trim()
    if (q.length < 3 || busy) return
    setBusy(true)
    setError('')
    setAnswer('')
    try {
      const res = await api.post<{ answer: string; remaining: number }>(`/chapters/${chapterId}/ask`, { question: q })
      setAnswer(res.answer)
      setLeft(res.remaining)
    } catch (e: any) {
      setError(e?.message || 'المساعد مش متاح دلوقتي')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="assistant" className="section assistant-panel">
      <div className="assistant-head">
        <div>
          <div className="eyebrow">مساعد المحاضرة</div>
          <h2>اسأل في المحاضرة</h2>
        </div>
        <span className="assistant-badge">
          <Icon name="target" />
          إجابته من المحاضرة بس
        </span>
      </div>

      <div className="assistant-grid">
        <div className="assistant-card">
          <div className="assistant-card-head">
            <span>نقاط المحاضرة</span>
            <span className="small muted">{points.length} نقطة</span>
          </div>
          <ul className="assistant-points">
            {points.map((p) => (
              <li key={p.title} className={marked[p.title] ? 'point marked' : 'point'}>
                <button
                  type="button"
                  className="point-mark"
                  aria-pressed={!!marked[p.title]}
                  aria-label="تظليل النقطة"
                  onClick={() => setMarked((m) => ({ ...m, [p.title]: !m[p.title] }))}
                >
                  <Icon name="bookmark" />
                </button>
                <div>
                  <div className="point-title">{p.title}</div>
                  <div className="point-text">{p.text}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="assistant-card assistant-chat">
          <div className="assistant-card-head">
            <span>اسأل عن حاجة في المحاضرة</span>
            {left !== null && <span className="small muted">فاضل {left} سؤال النهارده</span>}
          </div>
          <div className="assistant-thread">
            {!answer && !error && !busy && (
              <p className="small muted">مثال: «إيه الفرق بين البيانات والمعلومات؟» — المساعد بيجاوب من نص المحاضرة، ولو الحتة مش موجودة بيقول كده.</p>
            )}
            {busy && <p className="small muted">بيدوّر في المحاضرة…</p>}
            {error && <p className="error-text">{error}</p>}
            {answer && <div className="assistant-answer">{answer}</div>}
          </div>
          <form
            className="assistant-form"
            onSubmit={(e) => {
              e.preventDefault()
              ask(question)
            }}
          >
            <input
              className="input"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="اكتب سؤالك عن المحاضرة…"
              maxLength={400}
            />
            <button type="submit" className="btn btn-sm" disabled={busy || question.trim().length < 3}>
              <Icon name="arrow" />
              اسأل
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
