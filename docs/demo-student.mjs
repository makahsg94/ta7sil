#!/usr/bin/env node
/**
 * إنشاء حساب طالب مؤقت وحلّ كذا امتحان بنِسَب صح متفاوتة — لتوليد بيانات حقيقية
 * (تصحيح فعلي من الـAPI) عشان نصوّر لوحة الطالب.
 *
 *   node docs/demo-student.mjs --url http://localhost:8788 --exams id1,id2,id3 --acc 0.85,0.6,0.45
 *
 * بيطبع في الآخر JSON فيه اسم المستخدم والباسورد والمعرّف — وبعد التصوير امسحه
 * بـdocs/demo-cleanup.mjs (بيطبع SELECT تأكيد).
 */
import { connect } from '@tursodatabase/serverless'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d }
const base = arg('url', 'http://localhost:8788')
const exams = (arg('exams', '') || '').split(',').filter(Boolean)
const accs = (arg('acc', '0.8,0.6,0.45') || '').split(',').map(Number)
const suffix = Math.random().toString(36).slice(2, 8)
const username = 'demo_' + suffix
const password = 'Demo!' + Math.random().toString(36).slice(2, 10)

const jar = new Map()
async function api(path, { method = 'GET', body } = {}) {
  const headers = { origin: base }
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' })
  for (const c of res.headers.getSetCookie?.() || []) {
    const [pair] = c.split(';'); const i = pair.indexOf('=')
    if (i > 0) jar.set(pair.slice(0, i), pair.slice(i + 1))
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch {}
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text.slice(0, 200)}`)
  return data
}

const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

await api('/api/auth/register', { method: 'POST', body: { name: 'طالب تجريبي ' + suffix, username, password } })

const done = []
for (let e = 0; e < exams.length; e++) {
  const examId = exams[e]
  const target = accs[e] ?? 0.6
  try {
    const started = await api(`/api/exams/${examId}/attempts`, { method: 'POST', body: {} })
    const attemptId = started.attemptId || started.id || started.attempt?.id
    const full = await api(`/api/attempts/${attemptId}`)
    const questions = full.questions || []
    const ids = questions.map((q) => q.id)
    const key = new Map()
    if (ids.length) {
      const rows = await conn.all(
        `SELECT question_id, id, is_correct FROM question_options WHERE question_id IN (${ids.map(() => '?').join(',')})`,
        ...ids,
      )
      for (const r of rows) {
        if (Number(r.is_correct) === 1) key.set(r.question_id, r.id)
      }
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      const opts = (q.options || []).map((o) => o.id)
      if (!opts.length) continue
      const correctId = key.get(q.id)
      const roll = ((i * 2654435761) % 1000) / 1000
      const wantRight = roll < target
      const chosen = wantRight && correctId && opts.includes(correctId)
        ? correctId
        : opts.find((o) => o !== correctId) ?? opts[0]
      await api(`/api/attempts/${attemptId}/answers/${q.id}`, { method: 'PUT', body: { answer: { optionId: chosen } } })
    }
    await sleep(700)
    const submitted = await api(`/api/attempts/${attemptId}/submit`, { method: 'POST', body: {} })
    done.push({ examId, attemptId, percent: submitted?.result?.percent ?? submitted?.percent ?? null })
  } catch (err) {
    done.push({ examId, error: String(err.message).slice(0, 160) })
  }
}

console.log(JSON.stringify({ username, password, attempts: done }, null, 2))
