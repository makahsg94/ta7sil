#!/usr/bin/env node
/* يبني ملخصات المواد من محتوى فصولها نفسه (استخراجي: عنوان الفكرة + أول جملة من شرحها).
   مش بيكتب ولا فكرة من بره المحاضرة. المخرجات: /tmp/summaries-gen.json */
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const SUBJECTS = [
  { id: '0a3a37bf-2716-4bcc-91f1-49c8193cfba3', name: 'حاسب آلي' },
  { id: 'fad5754d-17a7-4db9-856d-fa526944e69a', name: 'محاسبة مالية' },
  { id: '0b46f5c8-0fb0-4169-a6b5-4674685b61f3', name: 'إدارة أعمال' },
]

const rows = JSON.parse(
  execFileSync('node', ['docs/_turso-sql.mjs', `SELECT id, subject_id, title, summary, position, content, source_note FROM chapters WHERE status='published' AND subject_id IN (${SUBJECTS.map((s) => `'${s.id}'`).join(',')}) ORDER BY subject_id, position`], { encoding: 'utf8', maxBuffer: 1 << 28 }),
)

const clean = (s) =>
  s
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()

const META = /^(المحاضرة|المحاضره|قبل أي كلام|في البداية|في البدايه|النهارده|دلوقتي|هنبدأ|هنبدا|تعال|خلينا|بص|عايزين|عاوزين|السؤال|سؤال)\b/

const firstSentences = (text, limit = 200) => {
  const t = clean(text)
  if (!t) return ''
  const parts = t.split(/(?<=[.!؟?])\s+/).filter(Boolean)
  // نتخطى الجمل الافتتاحية اللي بتتكلم عن المحاضرة نفسها، ونمسك أول جملة فيها مضمون
  let start = parts.findIndex((p) => p.length >= 55 && !META.test(p))
  if (start < 0) start = 0
  let out = parts[start] || ''
  if (out.length < 90 && parts[start + 1]) out += ' ' + parts[start + 1]
  if (out.length > limit) out = out.slice(0, limit).replace(/[\s،,.-]+$/, '') + '…'
  return out
}

const skipHeading = /تمرين|أسئلة|الواجب|نشاط|حل|امتحان/i

const out = []
for (const subject of SUBJECTS) {
  const chapters = rows.filter((r) => r.subject_id === subject.id)
  const lectures = chapters.map((ch, idx) => {
    const content = ch.content || ''
    const blocks = content.split(/\n(?=##\s)/)
    const sections = []
    for (const block of blocks) {
      const m = block.match(/^##\s+(.+)\n([\s\S]*)$/)
      if (!m) continue
      const title = clean(m[1]).replace(/^[\d٠-٩]+[).\-]\s*/, '')
      if (!title || skipHeading.test(title)) continue
      const body = m[2].split(/\n(?=##\s|###\s)/)[0]
      const gist = firstSentences(body)
      if (!gist || gist.length < 40) continue
      sections.push({ title, gist })
    }
    return {
      id: ch.id,
      title: ch.title,
      source: ch.source_note || `الفصل ${idx + 1} — ${subject.name}`,
      sections: sections.length ? sections : [{ title: ch.title, gist: firstSentences(ch.summary || content, 200) }],
    }
  })
  out.push({ id: subject.id, name: subject.name, lectures })
}
writeFileSync('/tmp/summaries-gen.json', JSON.stringify({ subjects: out }, null, 2), 'utf8')
for (const s of out) {
  const secs = s.lectures.reduce((n, l) => n + l.sections.length, 0)
  console.log(`${s.name}: ${s.lectures.length} محاضرة / ${secs} فكرة`)
  console.log('   sample:', JSON.stringify(s.lectures[0].sections[0], null, 0).slice(0, 220))
}
