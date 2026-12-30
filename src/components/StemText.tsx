import type { ReactNode } from 'react'

/* نص السؤال في مواد الحاسب والإنجليزي مخزّن إنجليزي وعربي في نفس السلسلة،
   وبعضه ملزوق ببعضه من الاستيراد. هنا بنفصل اللغتين للعرض بس — النص المخزّن
   ما بيتغيرش. لو الفصل مش نضيف، بنسيب السؤال زي ما هو. */
const AR = /[\u0600-\u06FF]/
const LATIN = /[A-Za-z]/

export function splitStem(text: string): { en: string; ar: string } | null {
  if (!text || !AR.test(text) || !LATIN.test(text)) return null
  const parts: { latin: string[]; arabic: string[] } = { latin: [], arabic: [] }
  let buf = ''
  let kind: 'latin' | 'arabic' | null = null
  const flush = () => {
    if (buf.trim() && kind) parts[kind].push(buf.trim())
    buf = ''
  }
  for (const ch of text) {
    const k: 'latin' | 'arabic' | null = AR.test(ch) ? 'arabic' : LATIN.test(ch) || /[0-9]/.test(ch) ? 'latin' : null
    if (k && kind && k !== kind) flush()
    if (k) kind = k
    buf += ch
  }
  flush()
  const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s،.:؛!؟]+|[\s،.:؛]+$/g, '').trim()
  const dedupeLast = (s: string) => {
    const words = s.split(' ').filter(Boolean)
    if (words.length < 2) return s
    const norm = (w: string) => w.replace(/[^A-Za-z0-9]/g, '').toLowerCase()
    const last = norm(words[words.length - 1])
    if (last && words.slice(0, -1).map(norm).includes(last)) words.pop()
    return words.join(' ')
  }
  const en = dedupeLast(clean(parts.latin.join(' ')))
  const ar = clean(parts.arabic.join(' '))
  if (en.length < 3 || ar.length < 3) return null
  return { en, ar }
}

export function StemText({ text, className = 'q-text' }: { text: string; className?: string }): ReactNode {
  const split = splitStem(text)
  if (!split) return <p className={className}>{text}</p>
  return (
    <p className={className}>
      <span className="stem-en" dir="ltr">
        {split.en}
      </span>
      <span className="stem-ar">{split.ar}</span>
    </p>
  )
}
