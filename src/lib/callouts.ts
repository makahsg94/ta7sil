export type Block = { html: string; text: string }
export type Callout = { head: string; body: string; tone: string } | null

export const TONES = ['lilac', 'mint', 'peach', 'amber']

/** يقسّم HTML المحاضرة لفقرات، ويستخرج لكل فقرة كارت تعليق من كلامها نفسه. */
export function splitParagraphs(html: string): Block[] {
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
export function calloutFor(block: Block): Callout {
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
  /* لو الجزء لسه طويل، نقصّ عند آخر فاصلة قبل 150 حرف */
  if (body.length > 150) {
    const cut = body.lastIndexOf('،', 150)
    if (cut > 60) body = body.slice(0, cut + 1)
  }
  body = body.trim()
  if (body.length > 170) body = body.slice(0, 170).replace(/[\s،,.-]+$/, '') + '…'
  const clean = (x: string) => x.replace(/[\s.،,؛:()«»"'\-]+/g, '')
  if (body.length < 30) return null
  if (clean(body).length >= clean(t).length * 0.8) return null
  return { head, body, tone: '' }
}

