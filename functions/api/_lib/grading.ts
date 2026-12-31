import { Env, nowIso } from './http'

export function normalizeAnswer(input: any): string {
  if (input === null || input === undefined) return ''
  return String(input)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '') // diacritics + tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/[.,،؛:!?'"()\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export type Graded = { isCorrect: boolean | null; pointsAwarded: number; needsManual: boolean }

export function gradeObjective(
  type: string,
  answer: any,
  options: { id: string; text: string; is_correct: number }[],
  pairs: { id: string; left_text: string; right_text: string }[],
  points: number,
): Graded {
  const zero = { isCorrect: false, pointsAwarded: 0, needsManual: false }
  if (!answer) return zero

  if (type === 'mcq' || type === 'true_false') {
    const chosen = answer.optionId
    if (!chosen) return zero
    const opt = options.find((o) => o.id === chosen)
    if (!opt) return zero
    return opt.is_correct ? { isCorrect: true, pointsAwarded: points, needsManual: false } : zero
  }

  if (type === 'multi_select') {
    const chosen: string[] = Array.isArray(answer.optionIds) ? answer.optionIds : []
    const correct = options.filter((o) => o.is_correct).map((o) => o.id)
    if (!chosen.length || !correct.length) return zero
    const same = chosen.length === correct.length && correct.every((id) => chosen.includes(id))
    return same ? { isCorrect: true, pointsAwarded: points, needsManual: false } : zero
  }

  if (type === 'matching') {
    const mapping = answer.mapping && typeof answer.mapping === 'object' ? answer.mapping : {}
    if (!pairs.length) return zero
    let ok = 0
    for (const pair of pairs) {
      const given = mapping[pair.id]
      if (given && normalizeAnswer(given) === normalizeAnswer(pair.right_text)) ok++
    }
    const ratio = ok / pairs.length
    const awarded = Math.round(points * ratio * 100) / 100
    return { isCorrect: ok === pairs.length, pointsAwarded: awarded, needsManual: false }
  }

  if (type === 'short_answer') {
    const text = answer.text
    if (!text || !String(text).trim()) return zero
    const accepted = options.filter((o) => o.is_correct).map((o) => normalizeAnswer(o.text)).filter(Boolean)
    if (!accepted.length) return { isCorrect: null, pointsAwarded: 0, needsManual: true }
    const normalized = normalizeAnswer(text)
    const hit = accepted.some((a) => a === normalized)
    return hit ? { isCorrect: true, pointsAwarded: points, needsManual: false } : zero
  }

  return zero
}

export async function loadQuestionDetails(env: Env, questionIds: string[]) {
  if (!questionIds.length) return { optionsByQuestion: new Map<string, any[]>(), pairsByQuestion: new Map<string, any[]>() }
  const placeholders = questionIds.map(() => '?').join(',')
  const opts: any = await env.DB.prepare(
    `SELECT id, question_id, position, text, is_correct FROM question_options WHERE question_id IN (${placeholders}) ORDER BY position`,
  )
    .bind(...questionIds)
    .all()
  const prs: any = await env.DB.prepare(
    `SELECT id, question_id, position, left_text, right_text FROM question_pairs WHERE question_id IN (${placeholders}) ORDER BY position`,
  )
    .bind(...questionIds)
    .all()
  const optionsByQuestion = new Map<string, any[]>()
  for (const row of opts.results || []) {
    const list = optionsByQuestion.get(row.question_id) || []
    list.push(row)
    optionsByQuestion.set(row.question_id, list)
  }
  const pairsByQuestion = new Map<string, any[]>()
  for (const row of prs.results || []) {
    const list = pairsByQuestion.get(row.question_id) || []
    list.push(row)
    pairsByQuestion.set(row.question_id, list)
  }
  return { optionsByQuestion, pairsByQuestion }
}

/** Recompute an attempt's score from its graded answers. */
export async function recomputeAttempt(env: Env, attemptId: string): Promise<any> {
  const rows: any = await env.DB.prepare(
    `SELECT aq.points, a.points_awarded, a.is_correct, q.type, a.answer_json
       FROM attempt_questions aq
       JOIN questions q ON q.id = aq.question_id
       LEFT JOIN answers a ON a.attempt_id = aq.attempt_id AND a.question_id = aq.question_id
      WHERE aq.attempt_id = ?`,
  )
    .bind(attemptId)
    .all()
  let score = 0
  let max = 0
  let needsManual = 0
  for (const row of rows.results || []) {
    max += Number(row.points) || 0
    score += Number(row.points_awarded) || 0
    if (row.is_correct === null || row.is_correct === undefined) {
      const hasAnswer = row.answer_json && row.answer_json !== 'null' && row.answer_json !== '{}'
      if (hasAnswer) needsManual++
    }
  }
  score = Math.round(score * 100) / 100
  const attempt: any = await env.DB.prepare('SELECT * FROM attempts WHERE id = ?').bind(attemptId).first()
  if (!attempt) return null
  const passScore = await env.DB.prepare('SELECT pass_score FROM exams WHERE id = ?').bind(attempt.exam_id).first<any>()
  const percent = max > 0 ? Math.round((score / max) * 1000) / 10 : 0
  const graded = needsManual === 0
  const passed = graded ? percent >= Number(passScore?.pass_score ?? 60) : null
  await env.DB.prepare(
    `UPDATE attempts SET score = ?, max_score = ?, percent = ?, passed = ?, needs_manual = ?, status = ?, graded_at = ? WHERE id = ?`,
  )
    .bind(score, max, graded ? percent : percent, passed, needsManual, graded ? 'graded' : 'submitted', graded ? nowIso() : null, attemptId)
    .run()
  return { score, max_score: max, percent, passed, needs_manual: needsManual, status: graded ? 'graded' : 'submitted' }
}
