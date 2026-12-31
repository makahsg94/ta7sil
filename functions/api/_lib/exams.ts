import { Ctx, HttpError, bool, fail, int, json, nowIso, readJson, str, uid } from './http'
import { logActivity, requireUser } from './auth'
import { gradeObjective, loadQuestionDetails, recomputeAttempt } from './grading'
import { notify } from './notify'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

function shuffle<T>(list: T[]): T[] {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function stripQuestion(q: any, options: any[], pairs: any[], randomizeOptions: boolean) {
  const visibleOptions = randomizeOptions ? shuffle(options) : options
  return {
    id: q.id,
    type: q.type,
    text: q.text,
    difficulty: q.difficulty,
    points: q.points,
    position: q.position,
    options: visibleOptions.map((o: any) => ({ id: o.id, text: o.text })),
    pairs: pairs.map((p: any) => ({ id: p.id, left_text: p.left_text })),
    rightOptions: shuffle(pairs.map((p: any) => p.right_text)),
  }
}

export function handleExamRoutes(add: Add) {
  add('GET', 'exams', async (ctx) => {
    const user = requireUser(ctx)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT e.id, e.title, e.mode, e.duration_minutes, e.pass_score, e.chapter_id, e.description,
              sub.name AS subject_name, sub.id AS subject_id, c.title AS chapter_title, c.position AS chapter_position,
              (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
              (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress') AS attempts,
              (SELECT a.percent FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress'
                 ORDER BY COALESCE(a.submitted_at, a.started_at) ASC, a.id ASC LIMIT 1) AS record_percent
         FROM exams e JOIN subjects sub ON sub.id = e.subject_id
         LEFT JOIN chapters c ON c.id = e.chapter_id
        WHERE e.status='published' AND sub.status='published'
        ORDER BY sub.position, COALESCE(c.position, 999999), c.title, e.created_at DESC`,
    )
      .bind(user.id, user.id)
      .all()
    return json({ exams: rows.results || [] })
  })

  add('GET', 'exams/:id', async (ctx) => {
    const user = requireUser(ctx)
    const exam: any = await ctx.env.DB.prepare(
      `SELECT e.*, sub.name AS subject_name, c.title AS chapter_title,
              (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count
         FROM exams e JOIN subjects sub ON sub.id = e.subject_id LEFT JOIN chapters c ON c.id = e.chapter_id
        WHERE e.id = ? AND e.status='published'`,
    )
      .bind(ctx.p.id)
      .first()
    if (!exam) return fail('الامتحان غير موجود', 404)
    const history: any = await ctx.env.DB.prepare(
      `SELECT id, status, score, max_score, percent, passed, started_at, submitted_at
         FROM attempts WHERE exam_id = ? AND user_id = ? ORDER BY started_at DESC LIMIT 20`,
    )
      .bind(exam.id, user.id)
      .all()
    const open: any = await ctx.env.DB.prepare(
      `SELECT id FROM attempts WHERE exam_id = ? AND user_id = ? AND status='in_progress'
         AND (expires_at IS NULL OR expires_at > ?) LIMIT 1`,
    )
      .bind(exam.id, user.id, nowIso())
      .first()
    /* أنواع الأسئلة المتاحة في الامتحان وعدد كل نوع — عشان الطالب يختار قبل ما يبدأ */
    const typeRows: any = await ctx.env.DB.prepare(
      `SELECT q.type, COUNT(*) AS n
         FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
        WHERE eq.exam_id = ? AND q.status='published'
        GROUP BY q.type`,
    )
      .bind(exam.id)
      .all()
    const typeCounts: Record<string, number> = {}
    for (const row of typeRows.results || []) typeCounts[row.type] = Number(row.n) || 0
    /* عدد أسئلة المادة في البنك لكل نوع: السقف الحقيقي للي الطالب يقدر يطلبه */
    const bankRows: any = await ctx.env.DB.prepare(
      `SELECT type, COUNT(*) AS n FROM questions WHERE subject_id = ? AND status='published' GROUP BY type`,
    )
      .bind(exam.subject_id)
      .all()
    const bankCounts: Record<string, number> = {}
    for (const row of bankRows.results || []) bankCounts[row.type] = Number(row.n) || 0
    delete exam.created_by
    return json({ exam, history: history.results || [], openAttemptId: open?.id || null, typeCounts, bankCounts })
  })

  add('POST', 'exams/:id/attempts', async (ctx) => {
    const user = requireUser(ctx)
    const env = ctx.env
    const exam: any = await env.DB.prepare(
      `SELECT e.*, sub.status AS subject_status FROM exams e JOIN subjects sub ON sub.id = e.subject_id WHERE e.id = ?`,
    )
      .bind(ctx.p.id)
      .first()
    if (!exam || exam.status !== 'published' || exam.subject_status !== 'published') return fail('الامتحان غير متاح', 404)

    const clientBody: any = await readJson(ctx.req).catch(() => ({}))
    /* محاولة جاية من الأوفلاين: نفس المعرّف اللي على الجهاز. لو اترفعت قبل كده
       بنرجّعها زي ما هي — فالرفع المتكرر ما بيعملش محاولة تانية. */
    if (typeof clientBody?.attemptId === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(clientBody.attemptId)) {
      const existing: any = await env.DB.prepare('SELECT id, user_id FROM attempts WHERE id = ?').bind(clientBody.attemptId).first()
      if (existing) {
        if (existing.user_id !== user.id) return fail('لا تملك صلاحية', 403)
        return json({ attemptId: existing.id, resumed: true, offline: true })
      }
    }

    const open: any = await env.DB.prepare(
      `SELECT id, expires_at FROM attempts WHERE exam_id = ? AND user_id = ? AND status='in_progress' LIMIT 1`,
    )
      .bind(exam.id, user.id)
      .first()
    if (open) {
      /* only an attempt that still has time is resumed; an old one left open hands the student a
         zero-second clock and an instant zero, so it is closed here and a fresh attempt starts */
      const stale = !!open.expires_at && new Date(open.expires_at).getTime() <= Date.now()
      if (!stale) return json({ attemptId: open.id, resumed: true })
      await submitAttempt(env, open.id)
    }

    /* الفريق كله (المالك والمديرين) مش محدود بعدد محاولات، وكمان أي حساب
       الأدمن فتح له المحاولات من شاشة الصلاحيات — القيد للطلبة الباقيين بس */
    const flag: any = await env.DB.prepare('SELECT attempts_unlimited FROM users WHERE id = ?').bind(user.id).first()
    const staffUser = user.role === 'super_admin' || user.role === 'content_manager' || !!flag?.attempts_unlimited
    if (exam.max_attempts && !staffUser) {
      const used: any = await env.DB.prepare(
        `SELECT COUNT(*) AS n FROM attempts WHERE exam_id = ? AND user_id = ? AND status != 'in_progress'`,
      )
        .bind(exam.id, user.id)
        .first()
      if ((used?.n || 0) >= exam.max_attempts) return fail('استهلكت كل المحاولات المسموح بها لهذا الامتحان', 403)
    }

    /* نوع الأسئلة المطلوب للمحاولة: اختياري / صح وغلط / مقالي / ميكس.
       من غير تحديد (أو mix) بناخد كل أسئلة الامتحان زي الأول. */
    /* الجسم اتقرأ فوق مرة واحدة — قراءته تاني بترجّع فاضي وبتضيّع اختيار الطالب */
    const body: any = clientBody
    const ALLOWED = ['mcq', 'true_false', 'short_answer']
    const wanted = Array.isArray(body?.types)
      ? body.types.filter((t: any) => ALLOWED.includes(t))
      : typeof body?.type === 'string' && ALLOWED.includes(body.type)
        ? [body.type]
        : []
    const typeFilter = wanted.length && wanted.length < ALLOWED.length ? wanted : []

    const questions: any = await env.DB.prepare(
      `SELECT q.id, q.type, q.difficulty, eq.position, eq.points
         FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
        WHERE eq.exam_id = ? AND q.status='published'
          ${typeFilter.length ? `AND q.type IN (${typeFilter.map(() => '?').join(',')})` : ''}
        ORDER BY eq.position`,
    )
      .bind(exam.id, ...typeFilter)
      .all()
    let list = questions.results || []
    /* عدد الأسئلة المطلوب من كل نوع: الطالب بيختار كام سؤال مقالي/اختياري/صح وغلط.
       لو طلب أكتر من المتاح بنقولها صريح بدل ما نقصّها من غير ما يعرف. */
    const rawCounts = body && typeof body.counts === 'object' && body.counts ? body.counts : null
    if (rawCounts) {
      const available: Record<string, number> = {}
      for (const q of list) available[q.type] = (available[q.type] || 0) + 1
      const picked: Record<string, number> = {}
      for (const key of Object.keys(rawCounts)) {
        if (!ALLOWED.includes(key)) continue
        const want = Number(rawCounts[key])
        if (!Number.isFinite(want) || want <= 0) continue
        picked[key] = Math.floor(want)
      }
      const seen: Record<string, number> = {}
      list = list.filter((q: any) => {
        const cap = picked[q.type]
        if (!cap) return false
        seen[q.type] = (seen[q.type] || 0) + 1
        return seen[q.type] <= cap
      })
      /* طلب عدد أكبر من اللي في الامتحان: بنكمّل من بنك أسئلة المادة نفسها.
         مفيش سؤال من الامتحان بيتشال، والطالب شايف العدد الحقيقي. */
      const got: Record<string, number> = {}
      for (const q of list) got[q.type] = (got[q.type] || 0) + 1
      for (const [type, want] of Object.entries(picked)) {
        const gap = want - (got[type] || 0)
        if (gap <= 0) continue
        const extra: any = await env.DB.prepare(
          `SELECT q.id, q.type, q.difficulty, 1 AS points
             FROM questions q
            WHERE q.subject_id = ? AND q.type = ? AND q.status='published'
              AND q.id NOT IN (SELECT question_id FROM exam_questions WHERE exam_id = ?)
            ORDER BY q.created_at, q.id
            LIMIT ?`,
        )
          .bind(exam.subject_id, type, exam.id, gap)
          .all()
        const rows = (extra.results || []).map((r: any) => ({ ...r, position: 9999 }))
        list = list.concat(rows)
      }
      /* بعد الكمّل من البنك: لو لسه العدد أقل من المطلوب، بنقول الرقم الحقيقي */
      const finalCount: Record<string, number> = {}
      for (const q of list) finalCount[q.type] = (finalCount[q.type] || 0) + 1
      for (const [type, want] of Object.entries(picked)) {
        const have = finalCount[type] || 0
        if (have < want) {
          const label = type === 'mcq' ? 'اختياري' : type === 'true_false' ? 'صح وغلط' : 'مقالي'
          return fail(
            `البنك فيه ${have} سؤال ${label} بس للامتحان ده — اختار ${have} أو أقل`,
            400,
          )
        }
      }
    }
    if (!list.length) {
      return fail(
        typeFilter.length ? 'مفيش أسئلة من النوع اللي اخترته في الامتحان ده — جرّب نوع تاني أو الميكس' : 'هذا الامتحان لا يحتوي على أسئلة بعد',
        400,
      )
    }
    const requested: string[] = Array.isArray(clientBody?.questionIds) ? clientBody.questionIds.filter((v: any) => typeof v === 'string') : []
    const byRequested = requested.length
      ? list.filter((q: any) => requested.includes(q.id)).sort((a: any, b: any) => requested.indexOf(a.id) - requested.indexOf(b.id))
      : []
    const ordered = byRequested.length === requested.length && requested.length ? byRequested : exam.randomize_questions ? shuffle(list) : list

    const attemptId = typeof clientBody?.attemptId === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(clientBody.attemptId) ? clientBody.attemptId : uid()
    const started = new Date()
    const expires = new Date(started.getTime() + Number(exam.duration_minutes) * 60_000)
    const statements = [
      env.DB.prepare(
        `INSERT INTO attempts (id, exam_id, user_id, mode, started_at, expires_at, status, score, max_score)
         VALUES (?, ?, ?, ?, ?, ?, 'in_progress', 0, 0)`,
      ).bind(attemptId, exam.id, user.id, exam.mode, started.toISOString(), expires.toISOString()),
      ...ordered.map((q: any, index: number) =>
        env.DB.prepare('INSERT INTO attempt_questions (attempt_id, question_id, position, points) VALUES (?, ?, ?, ?)').bind(
          attemptId,
          q.id,
          index,
          Number(q.points) || 1,
        ),
      ),
    ]
    await env.DB.batch(statements)
    await logActivity(env, user.id, 'start_attempt', { subjectId: exam.subject_id, attemptId, label: exam.title })
    return json({ attemptId, resumed: false, types: typeFilter.length ? typeFilter : ALLOWED, questionCount: ordered.length }, 201)
  })

  /* الأسئلة المقالية للمادة مع نموذج الإجابة والتسجيل الصوتي لو موجود.
     بتُستخدم في «ذاكر وامتحن» عشان الطالب يراجع المقالي قبل الامتحان. */
  add('GET', 'subjects/:id/essays', async (ctx) => {
    requireUser(ctx)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT q.id, q.text, q.explanation, q.explanation_audio, q.image_url, q.source, s.name AS subject_name
         FROM questions q JOIN subjects s ON s.id = q.subject_id
        WHERE q.subject_id = ? AND q.type = 'short_answer' AND q.status = 'published'
        ORDER BY q.id`,
    )
      .bind(ctx.p.id)
      .all()
    const questions = (rows.results || []).map((row: any) => ({
      id: row.id,
      text: row.text,
      answer: row.explanation || null,
      audio: row.explanation_audio || null,
      image: row.image_url || null,
      source: row.source || null,
    }))
    return json({ subject: (rows.results || [])[0]?.subject_name || null, questions })
  })

  /* أسئلة الامتحان لنسخة الأوفلاين: نص واختيارات، من غير أي علامة صح.
     بتُخزن على الجهاز عشان الطالب يبدأ امتحان وهو مش متصل. */
  add('GET', 'exams/:id/questions', async (ctx) => {
    requireUser(ctx)
    const exam: any = await ctx.env.DB.prepare(
      `SELECT e.id, e.title, e.duration_minutes, e.pass_score, e.randomize_questions, sub.name AS subject_name
         FROM exams e JOIN subjects sub ON sub.id = e.subject_id WHERE e.id = ?`,
    )
      .bind(ctx.p.id)
      .first()
    if (!exam) return fail('الامتحان غير موجود', 404)
    const qs: any = await ctx.env.DB.prepare(
      `SELECT q.id, q.type, q.text, eq.position, eq.points
         FROM exam_questions eq JOIN questions q ON q.id = eq.question_id
        WHERE eq.exam_id = ? AND q.status='published' ORDER BY eq.position`,
    )
      .bind(exam.id)
      .all()
    const rows = qs.results || []
    const ids = rows.map((r: any) => r.id)
    const optionsByQuestion = new Map<string, any[]>()
    if (ids.length) {
      const opts: any = await ctx.env.DB.prepare(
        `SELECT question_id, id, position, text FROM question_options WHERE question_id IN (${ids.map(() => '?').join(',')}) ORDER BY position`,
      )
        .bind(...ids)
        .all()
      for (const row of opts.results || []) {
        const list = optionsByQuestion.get(row.question_id) || []
        list.push({ id: row.id, text: row.text })
        optionsByQuestion.set(row.question_id, list)
      }
    }
    return json({
      exam,
      questions: rows.map((r: any) => ({
        id: r.id,
        type: r.type,
        text: r.text,
        position: r.position,
        points: Number(r.points) || 1,
        options: optionsByQuestion.get(r.id) || [],
      })),
    })
  })

  add('GET', 'attempts', async (ctx) => {
    const user = requireUser(ctx)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT a.id, a.status, a.score, a.max_score, a.percent, a.passed, a.started_at, a.submitted_at, a.mode,
              e.title, e.id AS exam_id, sub.name AS subject_name
         FROM attempts a JOIN exams e ON e.id = a.exam_id JOIN subjects sub ON sub.id = e.subject_id
        WHERE a.user_id = ? ORDER BY a.started_at DESC LIMIT 100`,
    )
      .bind(user.id)
      .all()
    return json({ attempts: rows.results || [] })
  })

  add('GET', 'attempts/:id', async (ctx) => {
    const user = requireUser(ctx)
    const attempt: any = await ctx.env.DB.prepare(
      `SELECT a.*, e.title, e.duration_minutes, e.pass_score, e.randomize_options, e.mode AS exam_mode,
              sub.name AS subject_name, sub.id AS subject_id
         FROM attempts a JOIN exams e ON e.id = a.exam_id JOIN subjects sub ON sub.id = e.subject_id
        WHERE a.id = ?`,
    )
      .bind(ctx.p.id)
      .first()
    if (!attempt) return fail('المحاولة غير موجودة', 404)
    const isOwner = attempt.user_id === user.id
    const isStaff = ['super_admin', 'content_manager'].includes(user.role)
    if (!isOwner && !isStaff) return fail('لا تملك صلاحية', 403)
    if (attempt.status === 'in_progress' && isOwner && attempt.expires_at && new Date(attempt.expires_at).getTime() < Date.now()) {
      await submitAttempt(ctx.env, attempt.id)
      return json({ expired: true, attemptId: attempt.id })
    }
    if (attempt.status !== 'in_progress') return json({ attempt, submitted: true, redirect: `/attempts/${attempt.id}/review` })

    const qs: any = await ctx.env.DB.prepare(
      `SELECT q.id, q.type, q.text, q.difficulty, aq.position, aq.points
         FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
        WHERE aq.attempt_id = ? ORDER BY aq.position`,
    )
      .bind(attempt.id)
      .all()
    const ids = (qs.results || []).map((q: any) => q.id)
    const { optionsByQuestion, pairsByQuestion } = await loadQuestionDetails(ctx.env, ids)
    const answers: any = await ctx.env.DB.prepare('SELECT question_id, answer_json FROM answers WHERE attempt_id = ?').bind(attempt.id).all()
    const answerMap: Record<string, any> = {}
    for (const row of answers.results || []) {
      try {
        answerMap[row.question_id] = JSON.parse(row.answer_json || 'null')
      } catch {
        answerMap[row.question_id] = null
      }
    }
    const questions = (qs.results || []).map((q: any) =>
      stripQuestion(q, optionsByQuestion.get(q.id) || [], pairsByQuestion.get(q.id) || [], !!attempt.randomize_options),
    )
    const remainingSeconds = attempt.expires_at
      ? Math.max(0, Math.floor((new Date(attempt.expires_at).getTime() - Date.now()) / 1000))
      : Number(attempt.duration_minutes) * 60
    return json({
      attempt: {
        id: attempt.id,
        examId: attempt.exam_id,
        title: attempt.title,
        subjectName: attempt.subject_name,
        subjectId: attempt.subject_id,
        mode: attempt.mode,
        durationMinutes: attempt.duration_minutes,
        startedAt: attempt.started_at,
        expiresAt: attempt.expires_at,
        remainingSeconds,
        serverNow: nowIso(),
        status: attempt.status,
      },
      questions,
      answers: answerMap,
    })
  })

  add('PUT', 'attempts/:id/answers/:questionId', async (ctx) => {
    const user = requireUser(ctx)
    const env = ctx.env
    const attempt: any = await env.DB.prepare('SELECT * FROM attempts WHERE id = ? AND user_id = ?').bind(ctx.p.id, user.id).first()
    if (!attempt) return fail('المحاولة غير موجودة', 404)
    if (attempt.status !== 'in_progress') return fail('تم تسليم هذه المحاولة', 409)
    if (attempt.expires_at && new Date(attempt.expires_at).getTime() < Date.now()) {
      await submitAttempt(env, attempt.id)
      return json({ expired: true, attemptId: attempt.id })
    }
    const belongs: any = await env.DB.prepare('SELECT points FROM attempt_questions WHERE attempt_id = ? AND question_id = ?')
      .bind(attempt.id, ctx.p.questionId)
      .first()
    if (!belongs) return fail('السؤال لا يخص هذه المحاولة', 400)
    const question: any = await env.DB.prepare('SELECT id, type, explanation FROM questions WHERE id = ?').bind(ctx.p.questionId).first()
    if (!question) return fail('السؤال غير موجود', 404)
    const body = await readJson(ctx.req)
    const answer = body.answer ?? null
    const answerJson = JSON.stringify(answer)
    if (answerJson.length > 20000) return fail('الإجابة طويلة جدًا', 413)

    await env.DB.prepare(
      `INSERT INTO answers (id, attempt_id, question_id, answer_json, answered_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(attempt_id, question_id) DO UPDATE SET answer_json = excluded.answer_json, answered_at = excluded.answered_at`,
    )
      .bind(uid(), attempt.id, question.id, answerJson, nowIso())
      .run()

    /* أثناء الامتحان مفيش أي تعليم: لا صح/غلط ولا الإجابة الصحيحة ولا التفسير.
       كل ده بيظهر في صفحة المراجعة بعد التسليم بس. */
    return json({ ok: true })
  })

  /* حفظ مجموعة إجابات في كتابة واحدة: الامتحان ٤١ سؤال كان بيكتب ٤١ مرة،
     دلوقتي بيكتب مرة واحدة لكل دفعة (العميل بيجمّعها كل ثانية تقريبًا). */
  add('POST', 'attempts/:id/answers', async (ctx) => {
    const user = requireUser(ctx)
    const attempt: any = await ctx.env.DB.prepare('SELECT * FROM attempts WHERE id = ? AND user_id = ?').bind(ctx.p.id, user.id).first()
    if (!attempt) return fail('المحاولة غير موجودة', 404)
    if (attempt.status !== 'in_progress') return fail('تم تسليم هذه المحاولة', 409)
    if (attempt.expires_at && new Date(attempt.expires_at).getTime() < Date.now()) {
      await submitAttempt(ctx.env, attempt.id)
      return json({ expired: true, attemptId: attempt.id })
    }
    const body = await readJson(ctx.req)
    const list = Array.isArray(body.answers) ? body.answers : []
    if (!list.length) return json({ ok: true, saved: 0 })
    /* ترقيم الدفعات: أي دفعة أقدم أو متكررة بتتجاهل، فإعادة المحاولة بعد فشل
       شبكة ما بتكتبش مرتين وما بتلخبطش الترتيب. */
    const seq = Number(body.seq)
    if (!Number.isFinite(seq) || seq <= 0) return fail('رقم الدفعة مطلوب', 422)
    const applied = Number(attempt.answers_seq || 0)
    if (seq <= applied) return json({ ok: true, saved: 0, skipped: true, seq })
    if (list.length > 200) return fail('عدد الإجابات كبير جدًا', 413)
    const rows: any = await ctx.env.DB.prepare('SELECT question_id FROM attempt_questions WHERE attempt_id = ?').bind(attempt.id).all()
    const allowed = new Set((rows.results || []).map((r: any) => r.question_id))
    /* الحارس نفسه جوه المعاملة: أول استعلام بياخد الرقم بس لو لسه أحدث من
       المخزّن، وكل إجابة بتتكتب مشروطة إن الرقم بقى بتاعنا. كده دفعتين
       متزامنتين مستحيل يعدّوا الاتنين، حتى لو قراءة الرقم اللي فوق قديمة. */
    const statements: any[] = [
      ctx.env.DB.prepare('UPDATE attempts SET answers_seq = ? WHERE id = ? AND COALESCE(answers_seq, 0) < ?').bind(seq, attempt.id, seq),
    ]
    const ts = nowIso()
    for (const item of list) {
      const questionId = typeof item?.questionId === 'string' ? item.questionId : ''
      if (!questionId || !allowed.has(questionId)) continue
      const answerJson = JSON.stringify(item.answer ?? null)
      if (answerJson.length > 20000) continue
      statements.push(
        ctx.env.DB.prepare(
          `INSERT INTO answers (id, attempt_id, question_id, answer_json, answered_at)
           SELECT ?, ?, ?, ?, ?
            WHERE (SELECT COALESCE(answers_seq, 0) FROM attempts WHERE id = ?) = ?
           ON CONFLICT(attempt_id, question_id) DO UPDATE SET answer_json = excluded.answer_json, answered_at = excluded.answered_at`,
        ).bind(uid(), attempt.id, questionId, answerJson, ts, attempt.id, seq),
      )
    }
    const results: any = await ctx.env.DB.batch(statements)
    const won = Number(results?.[0]?.meta?.changes || 0) > 0
    return json({ ok: true, saved: won ? statements.length - 1 : 0, skipped: !won, seq })
  })

  add('POST', 'attempts/:id/submit', async (ctx) => {
    const user = requireUser(ctx)
    const attempt: any = await ctx.env.DB.prepare('SELECT * FROM attempts WHERE id = ? AND user_id = ?').bind(ctx.p.id, user.id).first()
    if (!attempt) return fail('المحاولة غير موجودة', 404)
    if (attempt.status !== 'in_progress') return json({ ok: true, alreadySubmitted: true, attemptId: attempt.id })
    const result = await submitAttempt(ctx.env, attempt.id)
    return json({ ok: true, attemptId: attempt.id, result })
  })

  add('GET', 'attempts/:id/review', async (ctx) => {
    const user = requireUser(ctx)
    const attempt: any = await ctx.env.DB.prepare(
      `SELECT a.*, e.title, e.pass_score, sub.name AS subject_name, sub.id AS subject_id
         FROM attempts a JOIN exams e ON e.id = a.exam_id JOIN subjects sub ON sub.id = e.subject_id WHERE a.id = ?`,
    )
      .bind(ctx.p.id)
      .first()
    if (!attempt) return fail('المحاولة غير موجودة', 404)
    const isStaff = ['super_admin', 'content_manager'].includes(user.role)
    if (attempt.user_id !== user.id && !isStaff) return fail('لا تملك صلاحية', 403)
    if (attempt.status === 'in_progress') return fail('لم يتم تسليم المحاولة بعد', 409)
    const isOwnerStudent = attempt.user_id === user.id && !isStaff

    const rows: any = await ctx.env.DB.prepare(
      `SELECT q.id, q.type, q.text, q.explanation, q.explanation_audio, q.difficulty, q.source, aq.position, aq.points,
              a.answer_json, a.is_correct, a.points_awarded, a.feedback
         FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
         LEFT JOIN answers a ON a.attempt_id = aq.attempt_id AND a.question_id = aq.question_id
        WHERE aq.attempt_id = ? ORDER BY aq.position`,
    )
      .bind(attempt.id)
      .all()
    const ids = (rows.results || []).map((q: any) => q.id)
    const { optionsByQuestion, pairsByQuestion } = await loadQuestionDetails(ctx.env, ids)
    const questions = (rows.results || []).map((row: any) => {
      const options = optionsByQuestion.get(row.id) || []
      const pairs = pairsByQuestion.get(row.id) || []
      let answer: any = null
      try {
        answer = JSON.parse(row.answer_json || 'null')
      } catch {
        answer = null
      }
      return {
        id: row.id,
        type: row.type,
        text: row.text,
        explanation: row.explanation,
        explanationAudio: row.explanation_audio || null,
        difficulty: row.difficulty,
        source: row.source,
        position: row.position,
        points: row.points,
        answer,
        isCorrect: row.is_correct,
        pointsAwarded: row.points_awarded,
        feedback: row.feedback,
        options: options.map((o: any) => ({ id: o.id, text: o.text, isCorrect: !!o.is_correct })),
        pairs: pairs.map((p: any) => ({ id: p.id, left_text: p.left_text, right_text: p.right_text })),
      }
    })
    /* الطالب بياخد مراجعة إجاباته بس: الدرجة والنسبة ودرجة النجاح مش بتتبعت أصلًا في الرد،
       عشان ما تبقاش موجودة في الشبكة ولا في أدوات المتصفح. */
    const forStudent = isOwnerStudent
    return json({
      attempt: {
        id: attempt.id,
        title: attempt.title,
        subjectName: attempt.subject_name,
        subjectId: attempt.subject_id,
        mode: attempt.mode,
        score: forStudent ? null : attempt.score,
        maxScore: forStudent ? null : attempt.max_score,
        percent: forStudent ? null : attempt.percent,
        passed: forStudent ? null : attempt.passed,
        needsManual: attempt.needs_manual,
        startedAt: attempt.started_at,
        submittedAt: attempt.submitted_at,
        passScore: forStudent ? null : attempt.pass_score,
      },
      questions: forStudent ? questions.map((q: any) => ({ ...q, pointsAwarded: null })) : questions,
    })
  })
}

async function correctAnswerPayload(env: any, questionId: string) {
  const options: any = await env.DB.prepare('SELECT id, text, is_correct FROM question_options WHERE question_id = ? ORDER BY position').bind(questionId).all()
  const pairs: any = await env.DB.prepare('SELECT id, left_text, right_text FROM question_pairs WHERE question_id = ? ORDER BY position').bind(questionId).all()
  return {
    optionIds: (options.results || []).filter((o: any) => o.is_correct).map((o: any) => o.id),
    accepted: (options.results || []).filter((o: any) => o.is_correct).map((o: any) => o.text),
    pairs: (pairs.results || []).map((p: any) => ({ id: p.id, left: p.left_text, right: p.right_text })),
  }
}

export async function submitAttempt(env: any, attemptId: string, isRetry = false) {
  const attempt: any = await env.DB.prepare('SELECT * FROM attempts WHERE id = ?').bind(attemptId).first()
  if (!attempt) throw new HttpError('المحاولة غير موجودة', 404)

  /* مقارنة-وتبديل: طلب تسليم واحد بس بيكسب. اللي يخسر بيستنى النتيجة
     اللي كسب بدل ما يصحّح تاني. الالتقاط بيتم بواحد في نفس الجملة،
     فمستحيل اتنين يعدّوا الفحص مع بعض. */
  const claim = uid()
  /* قفل التسليم بيتفك بعد ١٠ ثواني — التصحيح نفسه بياخد ثانيتين أو تلاتة،
     وأي طالب واقف قدام امتحانه مش هيستنى دقيقة. */
  const staleBefore = new Date(Date.now() - 10_000).toISOString()
  const won: any = await env.DB.prepare(
    "UPDATE attempts SET submit_claim = ? WHERE id = ? AND status = 'in_progress' AND (submit_claim IS NULL OR submit_claim < ?)",
  )
    .bind(claim, attemptId, staleBefore)
    .run()
  /* تغييرات Turso مش دايمًا بترجع عدد الصفوف، فبنتأكد بالقراءة: القفل اللي
     كتبناه هو اللي في الصف؟ لو أيوه يبقى إحنا اللي كسبنا. */
  const claimedRow: any = await env.DB.prepare('SELECT submit_claim FROM attempts WHERE id = ?').bind(attemptId).first()
  const wonIt = String(claimedRow?.submit_claim || '') === claim
  if (!wonIt) {
    /* خسر: يا اتسلّمت خلاص، يا التسليم التاني شغال. بنستنى لحد ٨ ثواني لحد ما
       النتيجة الحقيقية تبقى موجودة — الطالب مش هيشوف صفر مكانها. */
    for (let i = 0; i < 80; i++) {
      const row: any = await env.DB.prepare('SELECT status, score, max_score, percent, passed FROM attempts WHERE id = ?').bind(attemptId).first()
      /* بنستنى التصحيح يخلص فعلاً: status بتبقى submitted قبل ما الدرجات تتكتب،
         فلو رجعنا وقتها الطالب هيشوف صفر. */
      const finished = row && (row.status === 'graded' || (row.status === 'submitted' && Number(row.max_score) > 0))
      if (finished) return { score: row.score, max_score: row.max_score, percent: row.percent, passed: row.passed, alreadySubmitted: true }
      await new Promise((r) => setTimeout(r, 100))
    }
    /* لسه واقف؟ بنفك القفل ونعيد المحاولة مرة واحدة بس، من غير ما نرجع أصفار */
    if (!isRetry) {
      await env.DB.prepare("UPDATE attempts SET submit_claim = NULL WHERE id = ? AND status = 'in_progress'").bind(attemptId).run().catch(() => null)
      const left: any = await env.DB.prepare('SELECT submit_claim, status FROM attempts WHERE id = ?').bind(attemptId).first()
      if (left && left.status === 'in_progress' && !left.submit_claim) return submitAttempt(env, attemptId, true)
    }
    return { pending: true }
  }

  /* نافذة صغيرة: أي دفعة إجابات كانت في الطريق لحظة الالتقاط بتخلص قبل
     ما نقرا الإجابات، فما تضيعش. وبعد الالتقاط مفيش دفعة جديدة بتتقبل. */
  await new Promise((r) => setTimeout(r, 200))

  const rows: any = await env.DB.prepare(
    `SELECT aq.question_id, aq.points, q.type, a.answer_json, a.id AS answer_id
       FROM attempt_questions aq JOIN questions q ON q.id = aq.question_id
       LEFT JOIN answers a ON a.attempt_id = aq.attempt_id AND a.question_id = aq.question_id
      WHERE aq.attempt_id = ?`,
  )
    .bind(attemptId)
    .all()
  const list = rows.results || []
  const ids = list.map((r: any) => r.question_id)
  const { optionsByQuestion, pairsByQuestion } = await loadQuestionDetails(env, ids)
  const statements: any[] = []
  for (const row of list) {
    let answer: any = null
    try {
      answer = JSON.parse(row.answer_json || 'null')
    } catch {
      answer = null
    }
    const graded = gradeObjective(
      row.type,
      answer,
      optionsByQuestion.get(row.question_id) || [],
      pairsByQuestion.get(row.question_id) || [],
      Number(row.points) || 1,
    )
    const isCorrect = graded.isCorrect === null ? null : graded.isCorrect ? 1 : 0
    if (row.answer_id) {
      statements.push(
        env.DB.prepare('UPDATE answers SET is_correct = ?, points_awarded = ? WHERE id = ?').bind(isCorrect, graded.pointsAwarded, row.answer_id),
      )
    } else if (row.type === 'short_answer' || row.type === 'matching') {
      // unanswered objective/subjective question: record a zero-scored empty answer
      statements.push(
        env.DB.prepare('INSERT INTO answers (id, attempt_id, question_id, answer_json, is_correct, points_awarded, answered_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(
          uid(),
          attemptId,
          row.question_id,
          'null',
          row.type === 'matching' ? 0 : null,
          0,
          nowIso(),
        ),
      )
    }
  }
  /* التصحيح وتحويل الحالة في معاملة واحدة: يا الاتنين يا ولا حاجة */
  try {
  statements.push(
    env.DB.prepare("UPDATE attempts SET submitted_at = ?, status = 'submitted', submit_claim = NULL WHERE id = ?").bind(nowIso(), attemptId),
  )
  await env.DB.batch(statements)
  } catch (error) {
    /* لو التصحيح وقع، بنفك القفل عشان المحاولة ما تعلقش */
    await env.DB.prepare('UPDATE attempts SET submit_claim = NULL WHERE id = ?').bind(attemptId).run().catch(() => null)
    throw error
  }
  const result = await recomputeAttempt(env, attemptId)
  await logActivity(env, attempt.user_id, 'submit_attempt', { attemptId, label: null })
  try {
    /* الإشعار مرة واحدة بس: القفل على العمود نفسه */
    const stamp = nowIso()
    await env.DB.prepare('UPDATE attempts SET notified_at = ? WHERE id = ? AND notified_at IS NULL').bind(stamp, attemptId).run()
    const noteRow: any = await env.DB.prepare('SELECT notified_at FROM attempts WHERE id = ?').bind(attemptId).first()
    if (String(noteRow?.notified_at || '') !== stamp) return result
    const info: any = await env.DB.prepare('SELECT e.title FROM attempts a JOIN exams e ON e.id = a.exam_id WHERE a.id = ?').bind(attemptId).first()
    const percent = Number((result as any)?.percent ?? 0)
    await notify(env, {
      userId: attempt.user_id,
      kind: 'result',
      title: `نتيجتك نزلت: ${Math.round(percent)}%`,
      body: info?.title ? `${info.title} — الدرجة ظهرت في «أدائي» و«المتصدرين».` : null,
      link: '/analytics',
    })
  } catch {
    /* الإشعار مش حرج */
  }
  return result
}
