import { useState } from 'react'

type Block = { html: string; text: string }
type Callout = { head: string; body: string; tone: string } | null

const TONES = ['lilac', 'mint', 'peach', 'amber']

/** يقسّم HTML المحاضرة لفقرات، ويستخرج لكل فقرة كارت تعليق من كلامها نفسه. */
function splitParagraphs(html: string): Block[] {
  const blocks: Block[] = []
  const re = /<p\b[^>]*>([\s\S]*?)<\/p>/gi
  let match: RegExpExecArray | null
  while ((match = re.exec(html))) {
    const inner = match[1]
    const text = inner.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
    if (text.length < 40) continue
    blocks.push({ html: match[0], text })
  }
  return blocks
}

/** العنوان بيتاخد من كلمة موجودة في الفقرة نفسها، والنص اقتباس حرفي منها. */
function calloutFor(block: Block): Callout {
  const t = block.text
  /* ملاحظة: \b مش بيشتغل مع الحروف العربية في JavaScript، فالمطابقة بكلمات مباشرة. */
  const cues: [string[], string][] = [
    [['تعريف', 'التعريف', 'يعني إيه', 'بمعنى'], 'تعريف'],
    [['مثال', 'أمثلة', 'مثلاً', 'مثال المحاضرة'], 'مثال'],
    [['ملاحظة', 'لاحظ', 'خد بالك', 'انتبه'], 'ملاحظة'],
    [['قاعدة', 'القاعدة'], 'قاعدة'],
    [['شروط', 'شرط'], 'شرط'],
    [['أنواع', 'الأنواع'], 'أنواع'],
    [['خصائص', 'الخصائص'], 'خصائص'],
    [['الفرق بين', 'فرق بين'], 'فرق'],
    [['أهمية', 'الأهمية'], 'أهمية'],
    [['مزايا', 'عيوب'], 'مزايا وعيوب'],
  ]
  let head = ''
  let at = -1
  for (const [words, label] of cues) {
    for (const w of words) {
      const i = t.indexOf(w)
      if (i >= 0) {
        head = label
        at = i
        break
      }
    }
    if (head) break
  }
  // فقرة بتبدأ بمصطلح بالخط العريض = نقطة أساسية حتى لو مفيهاش كلمة دالة
  if (!head && /^\s*(<strong>|\*\*)/.test(block.html)) head = 'أهم النقط'
  if (!head) return null
  /* الكارت بيقتبس الجزء اللي فيه الكلمة الدالة بس — مش الفقرة كلها.
     لو الجزء ده هو الفقرة نفسها، الكارت مالوش لازمة وبيتشال. */
  const from = at >= 0 ? at : 0
  const rest = t.slice(from)
  const stop = rest.slice(40).search(/[.؟?!]/)
  let body = stop >= 0 ? rest.slice(0, 40 + stop + 1) : rest
  body = body.trim()
  if (body.length > 170) body = body.slice(0, 170).replace(/[\s،,.-]+$/, '') + '…'
  const clean = (x: string) => x.replace(/[\s.،,؛:()«»"'\-]+/g, '')
  if (body.length < 30) return null
  if (clean(body).length >= clean(t).length * 0.8) return null
  return { head, body, tone: '' }
}

export function AnnotatedProse({ html, className }: { html: string; className?: string }) {
  const [lit, setLit] = useState<number | null>(null)
  const blocks = splitParagraphs(html)
  if (blocks.length < 2) {
    return <article className={className} dangerouslySetInnerHTML={{ __html: html }} />
  }
  let cardIndex = 0
  return (
    <div className={className ? `${className} anno-prose` : 'anno-prose'}>
      {blocks.map((block, i) => {
        const callout = calloutFor(block)
        let side = ''
        let tone = ''
        if (callout && cardIndex < 6) {
          tone = TONES[cardIndex % TONES.length]
          side = cardIndex % 2 === 0 ? 'right' : 'left'
          cardIndex += 1
        } else if (callout) {
          // أكتر من ٦ كروت في القسم يبقى كتير — بنوقف عند ٦
          return <div key={i} className="anno-row" dangerouslySetInnerHTML={{ __html: block.html }} />
        }
        if (!callout) {
          return <div key={i} className="anno-row" dangerouslySetInnerHTML={{ __html: block.html }} />
        }
        return (
          <div key={i} className={`anno-row has-card side-${side} ${lit === i ? 'lit' : ''}`}>
            <div className="anno-main" dangerouslySetInnerHTML={{ __html: block.html }} />
            <button
              type="button"
              className={`anno-card tone-${tone}`}
              onClick={() => setLit(lit === i ? null : i)}
              aria-pressed={lit === i}
            >
              <span className="anno-head">{callout.head}</span>
              <span className="anno-body">{callout.body}</span>
              <svg className="anno-arrow" viewBox="0 0 60 34" aria-hidden="true">
                <path d={side === 'right' ? 'M2 30C18 30 30 20 58 6' : 'M58 30C42 30 30 20 2 6'} />
                <circle cx={side === 'right' ? 58 : 2} cy={6} r="2.6" />
              </svg>
            </button>
          </div>
        )
      })}
    </div>
  )
}
