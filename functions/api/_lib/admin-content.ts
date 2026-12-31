import { Ctx, HttpError, bool, escapeLike, fail, int, json, nowIso, oneOf, readJson, str, uid } from './http'
import { requireContent } from './auth'
import { requireSection } from './permissions'
import { loadQuestionDetails, recomputeAttempt } from './grading'
import { notifyStudents } from './notify'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

const Q_TYPES = ['mcq', 'true_false', 'multi_select', 'short_answer', 'matching'] as const
const DIFFICULTIES = ['easy', 'medium', 'hard'] as const

/* صورة السؤال: تُحفظ كـ data URL جوه الصف نفسه — مفيش تخزين خارجي ولا خدمة مدفوعة.
   بنرفض أي حاجة أكبر من 900 كيلو عشان الصف يفضل خفيف. */
function imageValue(value: any) {
  if (value === null || value === undefined || value === '') return null
  if (typeof value !== 'string') throw new HttpError('صورة السؤال غير صالحة', 422)
  if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(value)) throw new HttpError('صورة السؤال لازم تكون PNG أو JPG أو WebP', 422)
  if (value.length > 900_000) throw new HttpError('الصورة كبيرة — خليها أقل من ٦٥٠ كيلوبايت', 422)
  return value
}

async function questionPayload(env: any, id: string) {
  const q: any = await env.DB.prepare('SELECT * FROM questions WHERE id = ?').bind(id).first()
  if (!q) return null
  const options: any = await env.DB.prepare('SELECT id, position, text, is_correct FROM question_options WHERE question_id = ? ORDER BY position').bind(id).all()
  const pairs: any = await env.DB.prepare('SELECT id, position, left_text, right_text FROM question_pairs WHERE question_id = ? ORDER BY position').bind(id).all()
  return { ...q, options: options.results || [], pairs: pairs.results || [] }
}

async function saveQuestionBody(env: any, questionId: string, type: string, body: any) {
  const options = Array.isArray(body.options) ? body.options : []
  const pairs = Array.isArray(body.pairs) ? body.pairs : []
  const statements: any[] = [env.DB.prepare('DELETE FROM question_options WHERE question_id = ?').bind(questionId), env.DB.prepare('DELETE FROM question_pairs WHERE question_id = ?').bind(questionId)]

  if (type === 'mcq' || type === 'multi_select' || type === 'short_answer') {
    if (!options.length) throw new HttpError('أضف خيارًا واحدًا على الأقل', 422)
    let correctCount = 0
    options.forEach((opt: any, index: number) => {
      const text = str(opt.text, 'نص الخيار', { min: 1, max: 1000 })
      const isCorrect = opt.isCorrect ? 1 : 0
      if (isCorrect) correctCount++
      statements.push(
        env.DB.prepare('INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES (?, ?, ?, ?, ?)').bind(uid(), questionId, index, text, isCorrect),
      )
    })
    if (!correctCount) throw new HttpError('حدد الإجابة الصحيحة', 422)
    if (type !== 'multi_select' && correctCount > 1) throw new HttpError('هذا النوع يقبل إجابة صحيحة واحدة فقط', 422)
  }

  if (type === 'true_false') {
    const correct = body.correctTrue === true || body.correctTrue === 'true'
    statements.push(env.DB.prepare('INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES (?, ?, 0, ?, ?)').bind(uid(), questionId, 'صح', correct ? 1 : 0))
    statements.push(env.DB.prepare('INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES (?, ?, 1, ?, ?)').bind(uid(), questionId, 'خطأ', correct ? 0 : 1))
  }

  if (type === 'matching') {
    if (pairs.length < 2) throw new HttpError('أسئلة المطابقة تحتاج عنصرين على الأقل', 422)
    pairs.forEach((pair: any, index: number) => {
      statements.push(
        env.DB.prepare('INSERT INTO question_pairs (id, question_id, position, left_text, right_text) VALUES (?, ?, ?, ?, ?)').bind(
          uid(),
          questionId,
          index,
          str(pair.left, 'العنصر', { min: 1, max: 500 }),
          str(pair.right, 'المطابق', { min: 1, max: 500 }),
        ),
      )
    })
  }

  await env.DB.batch(statements)
}

export function handleAdminContentRoutes(add: Add) {
  /* ------------------------------------------------------------ questions */
  add('GET', 'admin/questions', async (ctx) => {
    requireContent(ctx)
    const subject = ctx.query.get('subject') || ''
    const chapter = ctx.query.get('chapter') || ''
    const type = ctx.query.get('type') || ''
    const difficulty = ctx.query.get('difficulty') || ''
    const q = (ctx.query.get('q') || '').trim()
    const params: any[] = []
    let sql = `SELECT qu.id, qu.subject_id, qu.chapter_id, qu.topic, qu.type, qu.text, qu.difficulty, qu.explanation, qu.source, qu.objective,
                      qu.status, qu.created_at, sub.name AS subject_name, c.title AS chapter_title,
                      (SELECT COUNT(*) FROM exam_questions eq WHERE eq.question_id = qu.id) AS used_in_exams
                 FROM questions qu JOIN subjects sub ON sub.id = qu.subject_id LEFT JOIN chapters c ON c.id = qu.chapter_id WHERE 1=1`
    if (subject) {
      sql += ' AND qu.subject_id = ?'
      params.push(subject)
    }
    if (chapter) {
      sql += ' AND qu.chapter_id = ?'
      params.push(chapter)
    }
    if (type) {
      sql += ' AND qu.type = ?'
      params.push(type)
    }
    if (difficulty) {
      sql += ' AND qu.difficulty = ?'
      params.push(difficulty)
    }
    if (q) {
      sql += " AND qu.text LIKE ? ESCAPE '\\'"
      params.push(`%${escapeLike(q)}%`)
    }
    sql += ' ORDER BY qu.created_at DESC LIMIT 300'
    const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
    return json({ questions: rows.results || [] })
  })

  add('GET', 'admin/questions/:id', async (ctx) => {
    requireContent(ctx)
    const question = await questionPayload(ctx.env, ctx.p.id)
    if (!question) return fail('السؤال غير موجود', 404)
    return json({ question })
  })

  add('POST', 'admin/questions', async (ctx) => {
    const user = requireContent(ctx)
    const body = await readJson(ctx.req)
    const type = oneOf(body.type, Q_TYPES, 'نوع السؤال')
    const id = uid()
    await ctx.env.DB.prepare(
      `INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        str(body.subjectId, 'المادة', { min: 3, max: 60 }),
        str(body.chapterId, 'الفصل', { optional: true, max: 60 }) || null,
        str(body.topic, 'الموضوع', { optional: true, max: 120 }) || null,
        type,
        str(body.text, 'نص السؤال', { min: 3, max: 3000 }),
        oneOf(body.difficulty, DIFFICULTIES, 'الصعوبة', 'medium'),
        str(body.explanation, 'التفسير', { optional: true, max: 3000 }) || null,
        str(body.source, 'المصدر', { optional: true, max: 300 }) || null,
        str(body.objective, 'الهدف التعليمي', { optional: true, max: 300 }) || null,
        oneOf(body.status, ['draft', 'published', 'archived'] as const, 'الحالة', 'published'),
        nowIso(),
        user.id,
        imageValue(body.imageUrl),
      )
      .run()
    await saveQuestionBody(ctx.env, id, type, body)
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/questions/:id', async (ctx) => {
    requireContent(ctx)
    const existing: any = await ctx.env.DB.prepare('SELECT * FROM questions WHERE id = ?').bind(ctx.p.id).first()
    if (!existing) return fail('السؤال غير موجود', 404)
    const body = await readJson(ctx.req)
    const type = body.type ? oneOf(body.type, Q_TYPES, 'نوع السؤال') : existing.type
    await ctx.env.DB.prepare(
      'UPDATE questions SET chapter_id = ?, topic = ?, type = ?, text = ?, difficulty = ?, explanation = ?, source = ?, objective = ?, status = ?, image_url = ? WHERE id = ?',
    )
      .bind(
        body.chapterId !== undefined ? str(body.chapterId, 'الفصل', { optional: true, max: 60 }) || null : existing.chapter_id,
        body.topic !== undefined ? str(body.topic, 'الموضوع', { optional: true, max: 120 }) || null : existing.topic,
        type,
        body.text !== undefined ? str(body.text, 'نص السؤال', { min: 3, max: 3000 }) : existing.text,
        body.difficulty !== undefined ? oneOf(body.difficulty, DIFFICULTIES, 'الصعوبة') : existing.difficulty,
        body.explanation !== undefined ? str(body.explanation, 'التفسير', { optional: true, max: 3000 }) || null : existing.explanation,
        body.source !== undefined ? str(body.source, 'المصدر', { optional: true, max: 300 }) || null : existing.source,
        body.objective !== undefined ? str(body.objective, 'الهدف', { optional: true, max: 300 }) || null : existing.objective,
        body.status !== undefined ? oneOf(body.status, ['draft', 'published', 'archived'] as const, 'الحالة') : existing.status,
        body.imageUrl !== undefined ? imageValue(body.imageUrl) : existing.image_url,
        ctx.p.id,
      )
      .run()
    if (body.options || body.pairs || body.correctTrue !== undefined || body.type) await saveQuestionBody(ctx.env, ctx.p.id, type, body)
    return json({ ok: true })
  })

  add('DELETE', 'admin/questions/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM questions WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  /* ---------------------------------------------------------------- exams */
  add('GET', 'admin/exams', async (ctx) => {
    requireContent(ctx)
    const subject = ctx.query.get('subject') || ''
    const params: any[] = []
    let sql = `SELECT e.*, sub.name AS subject_name, c.title AS chapter_title,
                      (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id=e.id) AS question_count,
                      (SELECT COUNT(*) FROM attempts a WHERE a.exam_id=e.id AND a.status != 'in_progress') AS attempt_count
                 FROM exams e JOIN subjects sub ON sub.id=e.subject_id LEFT JOIN chapters c ON c.id=e.chapter_id WHERE 1=1`
    if (subject) {
      sql += ' AND e.subject_id = ?'
      params.push(subject)
    }
    sql += ' ORDER BY e.created_at DESC LIMIT 200'
    const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
    return json({ exams: rows.results || [] })
  })

  add('GET', 'admin/exams/:id', async (ctx) => {
    requireContent(ctx)
    const exam: any = await ctx.env.DB.prepare('SELECT * FROM exams WHERE id = ?').bind(ctx.p.id).first()
    if (!exam) return fail('الامتحان غير موجود', 404)
    const questions: any = await ctx.env.DB.prepare(
      `SELECT eq.id AS exam_question_id, eq.points, eq.position, qu.id, qu.text, qu.type, qu.difficulty, c.title AS chapter_title
         FROM exam_questions eq JOIN questions qu ON qu.id = eq.question_id LEFT JOIN chapters c ON c.id = qu.chapter_id
        WHERE eq.exam_id = ? ORDER BY eq.position`,
    )
      .bind(ctx.p.id)
      .all()
    return json({ exam, questions: questions.results || [] })
  })

  add('POST', 'admin/exams', async (ctx) => {
    const user = requireContent(ctx)
    const body = await readJson(ctx.req)
    const id = uid()
    await ctx.env.DB.prepare(
      `INSERT INTO exams (id, subject_id, chapter_id, title, description, mode, duration_minutes, pass_score, randomize_questions, randomize_options, max_attempts, status, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        str(body.subjectId, 'المادة', { min: 3, max: 60 }),
        str(body.chapterId, 'الفصل', { optional: true, max: 60 }) || null,
        str(body.title, 'عنوان الامتحان', { min: 3, max: 160 }),
        str(body.description, 'الوصف', { optional: true, max: 2000 }) || null,
        oneOf(body.mode, ['exam', 'practice', 'revision'] as const, 'النمط', 'exam'),
        int(body.durationMinutes, 'المدة', { def: 30, min: 1, max: 300 }),
        int(body.passScore, 'درجة النجاح', { def: 60, min: 0, max: 100 }),
        bool(body.randomizeQuestions, true) ? 1 : 0,
        bool(body.randomizeOptions, true) ? 1 : 0,
        body.maxAttempts === null || body.maxAttempts === undefined || body.maxAttempts === '' ? null : int(body.maxAttempts, 'عدد المحاولات', { min: 1, max: 100 }),
        oneOf(body.status, ['draft', 'published', 'archived'] as const, 'الحالة', 'draft'),
        nowIso(),
        user.id,
      )
      .run()
    const ids: string[] = Array.isArray(body.questionIds) ? body.questionIds : []
    if (ids.length) await attachQuestions(ctx.env, id, ids)
    if (body.status === 'published') {
      await notifyStudents(ctx.env, { kind: 'exam', title: `امتحان جديد: ${String(body.title).slice(0, 120)}`, body: 'تقدر تدخله من صفحة الامتحانات.', link: `/exams/${id}` })
    }
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/exams/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const existing: any = await ctx.env.DB.prepare('SELECT * FROM exams WHERE id = ?').bind(ctx.p.id).first()
    if (!existing) return fail('الامتحان غير موجود', 404)
    await ctx.env.DB.prepare(
      `UPDATE exams SET title = ?, description = ?, mode = ?, duration_minutes = ?, pass_score = ?, randomize_questions = ?,
        randomize_options = ?, max_attempts = ?, chapter_id = ?, status = ? WHERE id = ?`,
    )
      .bind(
        body.title !== undefined ? str(body.title, 'العنوان', { min: 3, max: 160 }) : existing.title,
        body.description !== undefined ? str(body.description, 'الوصف', { optional: true, max: 2000 }) || null : existing.description,
        body.mode !== undefined ? oneOf(body.mode, ['exam', 'practice', 'revision'] as const, 'النمط') : existing.mode,
        body.durationMinutes !== undefined ? int(body.durationMinutes, 'المدة', { min: 1, max: 300 }) : existing.duration_minutes,
        body.passScore !== undefined ? int(body.passScore, 'درجة النجاح', { min: 0, max: 100 }) : existing.pass_score,
        body.randomizeQuestions !== undefined ? (bool(body.randomizeQuestions) ? 1 : 0) : existing.randomize_questions,
        body.randomizeOptions !== undefined ? (bool(body.randomizeOptions) ? 1 : 0) : existing.randomize_options,
        body.maxAttempts !== undefined ? (body.maxAttempts === null || body.maxAttempts === '' ? null : int(body.maxAttempts, 'المحاولات', { min: 1, max: 100 })) : existing.max_attempts,
        body.chapterId !== undefined ? str(body.chapterId, 'الفصل', { optional: true, max: 60 }) || null : existing.chapter_id,
        body.status !== undefined ? oneOf(body.status, ['draft', 'published', 'archived'] as const, 'الحالة') : existing.status,
        ctx.p.id,
      )
      .run()
    if (Array.isArray(body.questionIds)) {
      await ctx.env.DB.prepare('DELETE FROM exam_questions WHERE exam_id = ?').bind(ctx.p.id).run()
      await attachQuestions(ctx.env, ctx.p.id, body.questionIds)
    }
    if (body.status === 'published' && existing.status !== 'published') {
      const title = body.title !== undefined ? String(body.title) : existing.title
      await notifyStudents(ctx.env, { kind: 'exam', title: `امتحان جديد: ${title.slice(0, 120)}`, body: 'تقدر تدخله من صفحة الامتحانات.', link: `/exams/${ctx.p.id}` })
    }
    return json({ ok: true })
  })

  add('DELETE', 'admin/exams/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM exams WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  add('POST', 'admin/exams/:id/auto-select', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const count = int(body.count, 'عدد الأسئلة', { min: 1, max: 100 })
    const chapter = str(body.chapterId, 'الفصل', { optional: true, max: 60 })
    const difficulty = body.difficulty ? oneOf(body.difficulty, DIFFICULTIES, 'الصعوبة') : ''
    const type = body.type ? oneOf(body.type, Q_TYPES, 'النوع') : ''
    const params: any[] = [ctx.p.id]
    let sql = `SELECT qu.id FROM questions qu WHERE qu.subject_id = (SELECT subject_id FROM exams WHERE id = ?) AND qu.status='published'
                 AND qu.id NOT IN (SELECT question_id FROM exam_questions WHERE exam_id = ?)`
    params.push(ctx.p.id)
    if (chapter) {
      sql += ' AND qu.chapter_id = ?'
      params.push(chapter)
    }
    if (difficulty) {
      sql += ' AND qu.difficulty = ?'
      params.push(difficulty)
    }
    if (type) {
      sql += ' AND qu.type = ?'
      params.push(type)
    }
    sql += ' ORDER BY RANDOM() LIMIT ?'
    params.push(count)
    const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
    const ids = (rows.results || []).map((r: any) => r.id)
    if (!ids.length) return fail('لا توجد أسئلة مطابقة في البنك', 404)
    await attachQuestions(ctx.env, ctx.p.id, ids)
    return json({ ok: true, added: ids.length })
  })

  /* -------------------------------------------------------------- results */
  add('GET', 'admin/results', async (ctx) => {
    requireSection(ctx.user, 'results')
    const exam = ctx.query.get('exam') || ''
    const subject = ctx.query.get('subject') || ''
    const student = (ctx.query.get('student') || '').trim()
    const pending = ctx.query.get('pending') === '1'
    const params: any[] = []
    let sql = `SELECT a.id, a.status, a.score, a.max_score, a.percent, a.passed, a.needs_manual, a.started_at, a.submitted_at,
                      u.id AS student_id, u.name AS student_name, u.username AS student_username,
                      e.id AS exam_id, e.title AS exam_title, sub.name AS subject_name
                 FROM attempts a JOIN users u ON u.id=a.user_id JOIN exams e ON e.id=a.exam_id JOIN subjects sub ON sub.id=e.subject_id
                WHERE a.status != 'in_progress' AND u.role = 'student'`
    if (exam) {
      sql += ' AND a.exam_id = ?'
      params.push(exam)
    }
    if (subject) {
      sql += ' AND e.subject_id = ?'
      params.push(subject)
    }
    if (student) {
      sql += " AND (u.name LIKE ? ESCAPE '\\' OR u.username LIKE ? ESCAPE '\\')"
      params.push(`%${escapeLike(student)}%`, `%${escapeLike(student)}%`)
    }
    if (pending) sql += ' AND a.needs_manual > 0'
    sql += ' ORDER BY a.submitted_at DESC LIMIT 300'
    const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
    return json({ results: rows.results || [] })
  })

  add('GET', 'admin/results/:id', async (ctx) => {
    requireSection(ctx.user, 'results')
    const attempt: any = await ctx.env.DB.prepare(
      `SELECT a.*, e.title, e.pass_score, u.name AS student_name, u.username AS student_username, sub.name AS subject_name
         FROM attempts a JOIN exams e ON e.id=a.exam_id JOIN users u ON u.id=a.user_id JOIN subjects sub ON sub.id=e.subject_id WHERE a.id = ?`,
    )
      .bind(ctx.p.id)
      .first()
    if (!attempt) return fail('المحاولة غير موجودة', 404)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT aq.question_id, aq.points, aq.position, q.type, q.text, q.explanation, a.id AS answer_id, a.answer_json, a.is_correct, a.points_awarded, a.feedback
         FROM attempt_questions aq JOIN questions q ON q.id=aq.question_id
         LEFT JOIN answers a ON a.attempt_id=aq.attempt_id AND a.question_id=aq.question_id
        WHERE aq.attempt_id = ? ORDER BY aq.position`,
    )
      .bind(ctx.p.id)
      .all()
    const ids = (rows.results || []).map((r: any) => r.question_id)
    const { optionsByQuestion, pairsByQuestion } = await loadQuestionDetails(ctx.env, ids)
    const questions = (rows.results || []).map((row: any) => {
      let answer: any = null
      try {
        answer = JSON.parse(row.answer_json || 'null')
      } catch {
        answer = null
      }
      return {
        ...row,
        answer,
        options: (optionsByQuestion.get(row.question_id) || []).map((o: any) => ({ id: o.id, text: o.text, isCorrect: !!o.is_correct })),
        pairs: pairsByQuestion.get(row.question_id) || [],
      }
    })
    return json({ attempt, questions })
  })

  add('PATCH', 'admin/answers/:id/grade', async (ctx) => {
    const staff = requireContent(ctx)
    const body = await readJson(ctx.req)
    const answer: any = await ctx.env.DB.prepare('SELECT * FROM answers WHERE id = ?').bind(ctx.p.id).first()
    if (!answer) return fail('الإجابة غير موجودة', 404)
    const aq: any = await ctx.env.DB.prepare('SELECT points FROM attempt_questions WHERE attempt_id = ? AND question_id = ?')
      .bind(answer.attempt_id, answer.question_id)
      .first()
    const maxPoints = Number(aq?.points) || 1
    const points = body.pointsAwarded === undefined ? 0 : Number(body.pointsAwarded)
    if (!Number.isFinite(points) || points < 0 || points > maxPoints) throw new HttpError(`الدرجة يجب أن تكون بين 0 و ${maxPoints}`, 422)
    const feedback = str(body.feedback, 'الملاحظة', { optional: true, max: 1000 }) || null
    await ctx.env.DB.prepare('UPDATE answers SET points_awarded = ?, is_correct = ?, feedback = ?, graded_by = ?, graded_at = ? WHERE id = ?')
      .bind(points, points >= maxPoints ? 1 : 0, feedback, staff.id, nowIso(), answer.id)
      .run()
    const result = await recomputeAttempt(ctx.env, answer.attempt_id)
    return json({ ok: true, result })
  })

  /* -------------------------------------------------------- announcements */
  add('GET', 'admin/announcements', async (ctx) => {
    requireContent(ctx)
    const rows: any = await ctx.env.DB.prepare('SELECT * FROM announcements ORDER BY created_at DESC LIMIT 100').all()
    return json({ announcements: rows.results || [] })
  })

  add('POST', 'admin/announcements', async (ctx) => {
    const user = requireContent(ctx)
    const body = await readJson(ctx.req)
    const status = oneOf(body.status, ['draft', 'published'] as const, 'الحالة', 'draft')
    const id = uid()
    await ctx.env.DB.prepare('INSERT INTO announcements (id, title, body, audience, status, published_at, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(
        id,
        str(body.title, 'العنوان', { min: 3, max: 200 }),
        str(body.body, 'النص', { optional: true, max: 4000 }) || null,
        oneOf(body.audience, ['all', 'students'] as const, 'الجمهور', 'all'),
        status,
        status === 'published' ? nowIso() : null,
        nowIso(),
        user.id,
      )
      .run()
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/announcements/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const existing: any = await ctx.env.DB.prepare('SELECT * FROM announcements WHERE id = ?').bind(ctx.p.id).first()
    if (!existing) return fail('الإعلان غير موجود', 404)
    const status = body.status ? oneOf(body.status, ['draft', 'published'] as const, 'الحالة') : existing.status
    await ctx.env.DB.prepare('UPDATE announcements SET title = ?, body = ?, audience = ?, status = ?, published_at = ? WHERE id = ?')
      .bind(
        body.title !== undefined ? str(body.title, 'العنوان', { min: 3, max: 200 }) : existing.title,
        body.body !== undefined ? str(body.body, 'النص', { optional: true, max: 4000 }) || null : existing.body,
        body.audience !== undefined ? oneOf(body.audience, ['all', 'students'] as const, 'الجمهور') : existing.audience,
        status,
        status === 'published' ? existing.published_at || nowIso() : null,
        ctx.p.id,
      )
      .run()
    return json({ ok: true })
  })

  add('DELETE', 'admin/announcements/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM announcements WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })
}

async function attachQuestions(env: any, examId: string, ids: string[]) {
  const startRow: any = await env.DB.prepare('SELECT COALESCE(MAX(position), -1) AS p FROM exam_questions WHERE exam_id = ?').bind(examId).first()
  let position = (startRow?.p ?? -1) + 1
  const statements: any[] = []
  for (const qid of ids.slice(0, 200)) {
    const exists: any = await env.DB.prepare('SELECT id FROM exam_questions WHERE exam_id = ? AND question_id = ?').bind(examId, qid).first()
    if (exists) continue
    statements.push(env.DB.prepare('INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES (?, ?, ?, ?, 1)').bind(uid(), examId, qid, position++))
  }
  if (statements.length) await env.DB.batch(statements)
}
