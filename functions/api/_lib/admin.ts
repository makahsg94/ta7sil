import { Ctx, HttpError, bool, fail, int, json, nowIso, oneOf, readJson, str, uid, escapeLike } from './http'
import { canManageContent, hashPassword, passwordProblem, requireAdmin, requireContent, requireUser } from './auth'
import { assertCanTouchUser, isOwner, isProtectedAccount, requireSection } from './permissions'
import { audit, safeUrl } from './security'
import { handleAdminContentRoutes } from './admin-content'
import { notifyStudents } from './notify'
import { LEADERBOARD_ELIGIBLE_SQL } from './leaderboard'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

export function handleAdminRoutes(add: Add) {
  /* ------------------------------------------------------------- overview */
  add('GET', 'admin/overview', async (ctx) => {
    requireContent(ctx)
    const env = ctx.env
    const counts: any = await env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM users WHERE role='student') AS students,
        (SELECT COUNT(*) FROM users WHERE role = 'content_manager') AS staff,
        (SELECT COUNT(*) FROM subjects WHERE status='published') AS subjects_published,
        (SELECT COUNT(*) FROM subjects WHERE status='draft') AS subjects_draft,
        (SELECT COUNT(*) FROM chapters) AS chapters,
        (SELECT COUNT(*) FROM resources) AS resources,
        (SELECT COUNT(*) FROM questions) AS questions,
        (SELECT COUNT(*) FROM exams WHERE status='published') AS exams_published,
        (SELECT COUNT(*) FROM exams WHERE status='draft') AS exams_draft,
        (SELECT COUNT(*) FROM attempts at2 JOIN users u2 ON u2.id = at2.user_id
          WHERE at2.status != 'in_progress' AND u2.status = 'active' AND u2.hide_from_leaderboard = 0
            AND (u2.role = 'student' OR EXISTS (
              SELECT 1 FROM attempts ax2 WHERE ax2.user_id = u2.id AND ax2.status <> 'in_progress'
            ))) AS attempts,
        (SELECT COUNT(*) FROM attempts WHERE needs_manual > 0 AND status != 'in_progress' AND user_id IN (SELECT id FROM users WHERE role='student')) AS pending_grading,
        (SELECT COUNT(*) FROM password_requests WHERE status='pending') AS password_requests`,
    ).first()
    const recent: any = await env.DB.prepare(
      `SELECT a.id, a.status, a.percent, a.submitted_at, u.name AS student_name, e.title AS exam_title
         FROM attempts a JOIN users u ON u.id = a.user_id JOIN exams e ON e.id = a.exam_id
        WHERE a.status != 'in_progress' ORDER BY a.submitted_at DESC LIMIT 8`,
    ).all().catch(() => ({ results: [] }))
    const recentResources: any = await env.DB.prepare(
      `SELECT 'resource' AS kind, r.title AS label, r.created_at, sub.name AS subject_name
         FROM resources r JOIN subjects sub ON sub.id=r.subject_id ORDER BY r.created_at DESC LIMIT 6`,
    ).all().catch(() => ({ results: [] }))
    const recentQuestions: any = await env.DB.prepare(
      `SELECT 'question' AS kind, substr(q.text, 1, 90) AS label, q.created_at, sub.name AS subject_name
         FROM questions q JOIN subjects sub ON sub.id=q.subject_id ORDER BY q.created_at DESC LIMIT 6`,
    ).all().catch(() => ({ results: [] }))
    const recentContent = [...(recentResources.results || []), ...(recentQuestions.results || [])]
      .sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)))
      .slice(0, 8)
    return json({ counts: counts || {}, recentAttempts: recent.results || [], recentContent })
  })

  /* ---------------------------------------------------------------- users */
  add('GET', 'admin/users', async (ctx) => {
    requireSection(ctx.user, 'users')
    const q = (ctx.query.get('q') || '').trim()
    const role = ctx.query.get('role') || ''
    const params: any[] = []
    let sql = `SELECT id, name, username, role, status, phone, student_code, created_at, last_login_at, leaderboard_reset_at, hide_from_leaderboard, bonus_points, attempts_unlimited,
                      (SELECT ph.updated_at FROM user_photos ph WHERE ph.user_id = users.id) AS photo_updated_at
                 FROM users WHERE 1=1`
    if (role) {
      sql += ' AND role = ?'
      params.push(role)
    }
    if (q) {
      sql += " AND (name LIKE ? ESCAPE '\\' OR username LIKE ? ESCAPE '\\')"
      const like = `%${escapeLike(q)}%`
      params.push(like, like)
    }
    sql += ' ORDER BY created_at DESC LIMIT 300'
    const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
    const users = (rows.results || []).map((row: any) => ({
      ...row,
      photo: row.photo_updated_at ? `/api/photos/${row.id}?v=${Date.parse(row.photo_updated_at) || 0}` : null,
    }))
    return json({ users })
  })

  add('POST', 'admin/users', async (ctx) => {
    requireSection(ctx.user, 'users')
    const admin = requireAdmin(ctx)
    const body = await readJson(ctx.req)
    const name = str(body.name, 'الاسم', { min: 3, max: 80 })
    const username = str(body.username, 'اسم المستخدم', { min: 3, max: 20 })
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) throw new HttpError('اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو .', 422)
    const role = oneOf(body.role, ['super_admin', 'content_manager', 'student'] as const, 'الدور', 'student')
    const problem = passwordProblem(body.password)
    if (problem) throw new HttpError(problem, 422)
    const exists: any = await ctx.env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').bind(username).first()
    if (exists) return fail('اسم المستخدم ده محجوز', 409)
    const { hash, salt } = await hashPassword(body.password)
    const id = uid()
    const ts = nowIso()
    await ctx.env.DB.prepare(
      'INSERT INTO users (id, username, name, role, password_hash, password_salt, status, phone, student_code, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(id, username, name, role, hash, salt, 'active', str(body.phone, 'الهاتف', { optional: true, max: 30 }) || null, str(body.studentCode, 'كود الطالب', { optional: true, max: 30 }) || null, ts, ts)
      .run()
    return json({ ok: true, id, createdBy: admin.id }, 201)
  })

  add('PATCH', 'admin/users/:id', async (ctx) => {
    const admin = requireAdmin(ctx)
    const body = await readJson(ctx.req)
    const user: any = await ctx.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(ctx.p.id).first()
    if (!user) return fail('المستخدم غير موجود', 404)
    assertCanTouchUser(admin, user, 'تعديل بيانات الحساب')
    const name = str(body.name ?? user.name, 'الاسم', { min: 3, max: 80 })
    let username = user.username
    if (body.username !== undefined && String(body.username).trim().toLowerCase() !== String(user.username).toLowerCase()) {
      username = str(body.username, 'اسم المستخدم', { min: 3, max: 20 })
      if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) throw new HttpError('اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو .', 422)
      const clash: any = await ctx.env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?').bind(username, user.id).first()
      if (clash) return fail('اسم المستخدم ده محجوز', 409)
    }
    const role = oneOf(body.role ?? user.role, ['super_admin', 'content_manager', 'student'] as const, 'الدور')
    const status = oneOf(body.status ?? user.status, ['active', 'suspended'] as const, 'الحالة')
    if (user.id === admin.id && (role !== 'super_admin' || status !== 'active')) return fail('لا يمكنك تغيير دورك أو إيقاف حسابك', 400)
    if (user.role === 'super_admin' && role !== 'super_admin') {
      const admins: any = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role='super_admin' AND status='active'").first()
      if ((admins?.n || 0) <= 1) return fail('يجب أن يبقى مسؤول عام واحد على الأقل', 400)
    }
    const hidden = body.hideFromLeaderboard === undefined ? !!user.hide_from_leaderboard : bool(body.hideFromLeaderboard)
    const bonus = body.bonusPoints === undefined ? Number(user.bonus_points || 0) : int(body.bonusPoints, 'نقاط البونص', { min: 0, max: 100000 })
    const unlimited = body.attemptsUnlimited === undefined ? Number(user.attempts_unlimited || 0) : (bool(body.attemptsUnlimited) ? 1 : 0)
    await ctx.env.DB.prepare('UPDATE users SET name = ?, username = ?, role = ?, status = ?, hide_from_leaderboard = ?, bonus_points = ?, attempts_unlimited = ?, updated_at = ? WHERE id = ?')
      .bind(name, username, role, status, hidden ? 1 : 0, bonus, unlimited, nowIso(), user.id)
      .run()
    if (body.attemptsUnlimited !== undefined && Number(user.attempts_unlimited || 0) !== unlimited) {
      await audit(ctx.env, admin.id, 'attempts_unlimited', `${unlimited ? 'فتح' : 'قفل'} عدد المحاولات: ${username}`)
    }
    if (body.bonusPoints !== undefined && Number(user.bonus_points || 0) !== bonus) {
      await audit(ctx.env, admin.id, 'bonus_points', `تعديل نقاط بونص: ${username} من ${Number(user.bonus_points || 0)} إلى ${bonus}`)
    }
    if (body.hideFromLeaderboard !== undefined && !!user.hide_from_leaderboard !== hidden) {
      await audit(ctx.env, admin.id, 'leaderboard_visibility', `${hidden ? 'إخفاء' : 'إظهار'} الحساب في المتصدرين: ${username}`)
    }
    if (status === 'suspended') await ctx.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run()
    return json({ ok: true })
  })

  add('POST', 'admin/users/:id/leaderboard-reset', async (ctx) => {
    const actor = requireUser(ctx)
    requireSection(ctx.user, 'users')
    const target: any = await ctx.env.DB.prepare('SELECT id, username, name, role FROM users WHERE id = ?').bind(ctx.p.id).first()
    if (!target) return fail('الحساب غير موجود', 404)
    assertCanTouchUser(actor, target, 'تصفير ترتيب الحساب')
    const ts = nowIso()
    await ctx.env.DB.prepare('UPDATE users SET leaderboard_reset_at = ?, updated_at = ? WHERE id = ?').bind(ts, ts, target.id).run()
    await audit(ctx.env, actor.id, 'leaderboard_reset', `تصفير ترتيب: ${target.username} (${target.name})`)
    return json({ ok: true, resetAt: ts })
  })

  add('DELETE', 'admin/users/:id/leaderboard-reset', async (ctx) => {
    const actor = requireUser(ctx)
    requireSection(ctx.user, 'users')
    const target: any = await ctx.env.DB.prepare('SELECT id, username, name, role FROM users WHERE id = ?').bind(ctx.p.id).first()
    if (!target) return fail('الحساب غير موجود', 404)
    assertCanTouchUser(actor, target, 'إلغاء تصفير ترتيب الحساب')
    await ctx.env.DB.prepare('UPDATE users SET leaderboard_reset_at = NULL, updated_at = ? WHERE id = ?').bind(nowIso(), target.id).run()
    await audit(ctx.env, actor.id, 'leaderboard_reset_undo', `إلغاء تصفير الترتيب: ${target.username} (${target.name})`)
    return json({ ok: true })
  })

  add('POST', 'admin/users/:id/password', async (ctx) => {
    const admin = requireAdmin(ctx)
    const body = await readJson(ctx.req)
    const user: any = await ctx.env.DB.prepare('SELECT id, role FROM users WHERE id = ?').bind(ctx.p.id).first()
    if (!user) return fail('المستخدم غير موجود', 404)
    assertCanTouchUser(admin, user, 'تغيير كلمة مرور الحساب')
    const problem = passwordProblem(body.password)
    if (problem) throw new HttpError(problem, 422)
    const { hash, salt } = await hashPassword(body.password)
    await ctx.env.DB.prepare('UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?').bind(hash, salt, nowIso(), user.id).run()
    await ctx.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run()
    await ctx.env.DB.prepare("UPDATE password_requests SET status='resolved' WHERE user_id = ? AND status='pending'").bind(user.id).run()
    return json({ ok: true, by: admin.id })
  })

  add('DELETE', 'admin/users/:id', async (ctx) => {
    requireSection(ctx.user, 'users')
    const actor: any = ctx.user
    if (ctx.p.id === actor.id) return fail('لا يمكنك حذف حسابك', 400)
    const user: any = await ctx.env.DB.prepare('SELECT id, username, name, role FROM users WHERE id = ?').bind(ctx.p.id).first()
    if (!user) return fail('المستخدم غير موجود', 404)
    if (isProtectedAccount(user)) return fail('حساب المالك محمي — لا يمكن حذفه نهائيًا.', 403)

    // permission ladder: owner may delete anyone but themselves; a supervisor may only delete students
    if (!isOwner(actor)) {
      if (user.role !== 'student') return fail('المشرف يقدر يحذف حسابات الطلاب فقط', 403)
    }
    if (user.role === 'super_admin') {
      const owners: any = await ctx.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role='super_admin'").first()
      if ((owners?.n || 0) <= 1) return fail('لا يمكن حذف آخر مسؤول عام', 400)
    }

    // typed confirmation must name the account exactly
    const body = await readJson(ctx.req).catch(() => ({} as any))
    const typed = String(body.confirmUsername || '').trim()
    if (typed.toLowerCase() !== String(user.username).toLowerCase()) {
      return fail('لتأكيد الحذف اكتب اسم المستخدم بالحرف', 422)
    }

    const db = ctx.env.DB
    const id = user.id
    await db.prepare('DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)').bind(id).run()
    await db.prepare('DELETE FROM attempt_questions WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)').bind(id).run()
    await db.prepare('DELETE FROM attempts WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM activity WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM progress WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM chapter_progress WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM enrollments WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM password_requests WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM support_messages WHERE thread_id IN (SELECT id FROM support_threads WHERE user_id = ?)').bind(id).run()
    await db.prepare('DELETE FROM support_threads WHERE user_id = ?').bind(id).run()
    await db.prepare('DELETE FROM users WHERE id = ?').bind(id).run()

    await audit(ctx.env, actor.id, 'user_deleted', `حذف حسابًا نهائيًا: ${user.username} (${user.name}) — الدور: ${user.role}`)
    return json({ ok: true, deleted: user.username })
  })

  add('GET', 'admin/password-requests', async (ctx) => {
    requireAdmin(ctx)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT pr.id, pr.created_at, pr.status, u.id AS user_id, u.name, u.username FROM password_requests pr
        JOIN users u ON u.id = pr.user_id WHERE pr.status = 'pending' ORDER BY pr.created_at DESC LIMIT 100`,
    ).all()
    return json({ requests: rows.results || [] })
  })

  add('POST', 'admin/password-requests/:id/dismiss', async (ctx) => {
    requireAdmin(ctx)
    await ctx.env.DB.prepare("UPDATE password_requests SET status='dismissed' WHERE id = ?").bind(ctx.p.id).run()
    return json({ ok: true })
  })

  /* ---------------------------------------------------------------- years */
  add('GET', 'admin/years', async (ctx) => {
    requireContent(ctx)
    const years: any = await ctx.env.DB.prepare('SELECT * FROM academic_years ORDER BY position, name').all()
    const semesters: any = await ctx.env.DB.prepare('SELECT * FROM semesters ORDER BY position').all()
    return json({ years: years.results || [], semesters: semesters.results || [] })
  })

  add('POST', 'admin/years', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const name = str(body.name, 'اسم العام الدراسي', { min: 2, max: 60 })
    const id = uid()
    await ctx.env.DB.prepare('INSERT INTO academic_years (id, name, position, status) VALUES (?, ?, ?, ?)')
      .bind(id, name, int(body.position, 'الترتيب', { def: 0, max: 100 }), 'active')
      .run()
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/years/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    await ctx.env.DB.prepare('UPDATE academic_years SET name = COALESCE(?, name), position = COALESCE(?, position) WHERE id = ?')
      .bind(body.name ? str(body.name, 'الاسم', { min: 2, max: 60 }) : null, body.position === undefined ? null : int(body.position, 'الترتيب', { max: 100 }), ctx.p.id)
      .run()
    return json({ ok: true })
  })

  add('DELETE', 'admin/years/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM academic_years WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  /* ------------------------------------------------------------ semesters */
  add('POST', 'admin/semesters', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const yearId = str(body.yearId, 'العام الدراسي', { min: 3, max: 60 })
    const name = str(body.name, 'اسم الترم', { min: 2, max: 60 })
    const isCurrent = bool(body.isCurrent, false)
    const id = uid()
    if (isCurrent) await ctx.env.DB.prepare('UPDATE semesters SET is_current = 0').run()
    await ctx.env.DB.prepare(
      'INSERT INTO semesters (id, year_id, name, term, starts_on, ends_on, is_current, status, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(
        id,
        yearId,
        name,
        str(body.term, 'الفصل', { optional: true, max: 30 }) || null,
        str(body.startsOn, 'تاريخ البداية', { optional: true, max: 20 }) || null,
        str(body.endsOn, 'تاريخ النهاية', { optional: true, max: 20 }) || null,
        isCurrent ? 1 : 0,
        'active',
        int(body.position, 'الترتيب', { def: 0, max: 100 }),
      )
      .run()
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/semesters/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    if (bool(body.isCurrent, false)) await ctx.env.DB.prepare('UPDATE semesters SET is_current = 0').run()
    await ctx.env.DB.prepare(
      `UPDATE semesters SET name = COALESCE(?, name), term = COALESCE(?, term), starts_on = COALESCE(?, starts_on),
        ends_on = COALESCE(?, ends_on), is_current = COALESCE(?, is_current), position = COALESCE(?, position) WHERE id = ?`,
    )
      .bind(
        body.name ? str(body.name, 'الاسم', { min: 2, max: 60 }) : null,
        body.term ?? null,
        body.startsOn ?? null,
        body.endsOn ?? null,
        body.isCurrent === undefined ? null : bool(body.isCurrent, false) ? 1 : 0,
        body.position === undefined ? null : int(body.position, 'الترتيب', { max: 100 }),
        ctx.p.id,
      )
      .run()
    return json({ ok: true })
  })

  add('DELETE', 'admin/semesters/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM semesters WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  /* ------------------------------------------------------------- subjects */
  add('GET', 'admin/subjects', async (ctx) => {
    requireContent(ctx)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT sub.*, sem.name AS semester_name, y.name AS year_name,
              (SELECT COUNT(*) FROM chapters c WHERE c.subject_id=sub.id) AS chapters,
              (SELECT COUNT(*) FROM resources r WHERE r.subject_id=sub.id) AS resources,
              (SELECT COUNT(*) FROM questions q WHERE q.subject_id=sub.id) AS questions,
              (SELECT COUNT(*) FROM exams e WHERE e.subject_id=sub.id) AS exams
         FROM subjects sub LEFT JOIN semesters sem ON sem.id=sub.semester_id LEFT JOIN academic_years y ON y.id=sem.year_id
        ORDER BY y.position, sem.position, sub.position, sub.name`,
    ).all()
    const semesters: any = await ctx.env.DB.prepare(
      'SELECT sem.id, sem.name, y.name AS year_name FROM semesters sem JOIN academic_years y ON y.id=sem.year_id ORDER BY y.position, sem.position',
    ).all()
    return json({ subjects: rows.results || [], semesters: semesters.results || [] })
  })

  add('POST', 'admin/subjects', async (ctx) => {
    const user = requireContent(ctx)
    const body = await readJson(ctx.req)
    const id = uid()
    const ts = nowIso()
    await ctx.env.DB.prepare(
      `INSERT INTO subjects (id, code, name, name_en, description, semester_id, status, position, created_at, updated_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        str(body.code, 'كود المادة', { optional: true, max: 30 }) || null,
        str(body.name, 'اسم المادة', { min: 2, max: 120 }),
        str(body.nameEn, 'الاسم بالإنجليزية', { optional: true, max: 120 }) || null,
        str(body.description, 'الوصف', { optional: true, max: 3000 }) || null,
        str(body.semesterId, 'الترم', { optional: true, max: 60 }) || null,
        oneOf(body.status, ['draft', 'published', 'archived'] as const, 'الحالة', 'draft'),
        int(body.position, 'الترتيب', { def: 0, max: 100 }),
        ts,
        ts,
        user.id,
      )
      .run()
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/subjects/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const existing: any = await ctx.env.DB.prepare('SELECT * FROM subjects WHERE id = ?').bind(ctx.p.id).first()
    if (!existing) return fail('المادة غير موجودة', 404)
    await ctx.env.DB.prepare(
      `UPDATE subjects SET code = ?, name = ?, name_en = ?, description = ?, semester_id = ?, status = ?, position = ?, updated_at = ? WHERE id = ?`,
    )
      .bind(
        body.code !== undefined ? str(body.code, 'الكود', { optional: true, max: 30 }) || null : existing.code,
        body.name !== undefined ? str(body.name, 'اسم المادة', { min: 2, max: 120 }) : existing.name,
        body.nameEn !== undefined ? str(body.nameEn, 'الاسم بالإنجليزية', { optional: true, max: 120 }) || null : existing.name_en,
        body.description !== undefined ? str(body.description, 'الوصف', { optional: true, max: 3000 }) || null : existing.description,
        body.semesterId !== undefined ? str(body.semesterId, 'الترم', { optional: true, max: 60 }) || null : existing.semester_id,
        body.status !== undefined ? oneOf(body.status, ['draft', 'published', 'archived'] as const, 'الحالة') : existing.status,
        body.position !== undefined ? int(body.position, 'الترتيب', { max: 100 }) : existing.position,
        nowIso(),
        ctx.p.id,
      )
      .run()
    return json({ ok: true })
  })

  add('DELETE', 'admin/subjects/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM subjects WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  /* ------------------------------------------------------------- chapters */
  add('GET', 'admin/chapters', async (ctx) => {
    requireContent(ctx)
    const subjectId = ctx.query.get('subject') || ''
    const rows: any = subjectId
      ? await ctx.env.DB.prepare(
          `SELECT c.id, c.subject_id, c.title, c.summary, c.content, c.source_note, c.quiz_json, c.glossary_json, c.position, c.status, c.created_at,
                  (SELECT COUNT(*) FROM resources r WHERE r.chapter_id=c.id) AS resources,
                  (SELECT COUNT(*) FROM questions q WHERE q.chapter_id=c.id) AS questions
             FROM chapters c WHERE c.subject_id = ? ORDER BY c.position, c.title`,
        ).bind(subjectId).all()
      : await ctx.env.DB.prepare(
          `SELECT c.*, sub.name AS subject_name FROM chapters c JOIN subjects sub ON sub.id=c.subject_id ORDER BY sub.name, c.position`,
        ).all()
    return json({ chapters: rows.results || [] })
  })

  add('POST', 'admin/chapters', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const id = uid()
    await ctx.env.DB.prepare('INSERT INTO chapters (id, subject_id, title, summary, content, source_note, position, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(
        id,
        str(body.subjectId, 'المادة', { min: 3, max: 60 }),
        str(body.title, 'عنوان الفصل', { min: 2, max: 160 }),
        str(body.summary, 'ملخص الفصل', { optional: true, max: 8000 }) || null,
        str(body.content, 'شرح الفصل', { optional: true, max: 60000 }) || null,
        str(body.sourceNote, 'المصدر', { optional: true, max: 300 }) || null,
        int(body.position, 'الترتيب', { def: 0, max: 200 }),
        oneOf(body.status, ['draft', 'published'] as const, 'الحالة', 'published'),
        nowIso(),
      )
      .run()
    if ((body.status || 'published') === 'published') {
      const subject: any = await ctx.env.DB.prepare('SELECT name FROM subjects WHERE id = ?').bind(String(body.subjectId)).first()
      await notifyStudents(ctx.env, {
        kind: 'chapter',
        title: `محاضرة جديدة: ${String(body.title).slice(0, 120)}`,
        body: subject?.name ? `اتضافت في ${subject.name}.` : null,
        link: `/subjects/${String(body.subjectId)}`,
      })
    }
    return json({ ok: true, id }, 201)
  })

  add('PATCH', 'admin/chapters/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const existing: any = await ctx.env.DB.prepare('SELECT * FROM chapters WHERE id = ?').bind(ctx.p.id).first()
    if (!existing) return fail('الفصل غير موجود', 404)
    await ctx.env.DB.prepare('UPDATE chapters SET title = ?, summary = ?, content = ?, source_note = ?, quiz_json = COALESCE(?, quiz_json), glossary_json = COALESCE(?, glossary_json), position = ?, status = ? WHERE id = ?')
      .bind(
        body.title !== undefined ? str(body.title, 'العنوان', { min: 2, max: 160 }) : existing.title,
        body.summary !== undefined ? str(body.summary, 'الملخص', { optional: true, max: 8000 }) || null : existing.summary,
        body.content !== undefined ? str(body.content, 'الشرح', { optional: true, max: 60000 }) || null : existing.content,
        body.sourceNote !== undefined ? str(body.sourceNote, 'المصدر', { optional: true, max: 300 }) || null : existing.source_note,
        typeof body.quiz_json === 'string' ? body.quiz_json.slice(0, 40000) : null,
        typeof body.glossary_json === 'string' ? body.glossary_json.slice(0, 20000) : null,
        body.position !== undefined ? int(body.position, 'الترتيب', { max: 200 }) : existing.position,
        body.status !== undefined ? oneOf(body.status, ['draft', 'published'] as const, 'الحالة') : existing.status,
        ctx.p.id,
      )
      .run()
    return json({ ok: true })
  })

  add('DELETE', 'admin/chapters/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM chapters WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  /* ------------------------------------------------------------ resources */
  add('GET', 'admin/resources', async (ctx) => {
    requireContent(ctx)
    const subjectId = ctx.query.get('subject') || ''
    const rows: any = subjectId
      ? await ctx.env.DB.prepare(
          `SELECT r.*, c.title AS chapter_title, sub.name AS subject_name FROM resources r
             JOIN subjects sub ON sub.id=r.subject_id LEFT JOIN chapters c ON c.id=r.chapter_id
            WHERE r.subject_id = ? ORDER BY r.position, r.created_at`,
        ).bind(subjectId).all()
      : await ctx.env.DB.prepare(
          `SELECT r.*, c.title AS chapter_title, sub.name AS subject_name FROM resources r
             JOIN subjects sub ON sub.id=r.subject_id LEFT JOIN chapters c ON c.id=r.chapter_id
            ORDER BY r.position, r.created_at DESC LIMIT 300`,
        ).all()
    return json({ resources: rows.results || [] })
  })

  add('POST', 'admin/resources', async (ctx) => {
    const user = requireContent(ctx)
    const body = await readJson(ctx.req)
    const url = safeUrl(str(body.url, 'رابط الملف', { min: 5, max: 2000 }))
    const id = uid()
    const lastRow: any = await ctx.env.DB.prepare('SELECT COALESCE(MAX(position), 0) AS p FROM resources WHERE subject_id = ?')
      .bind(str(body.subjectId, 'المادة', { min: 3, max: 60 }))
      .first()
    const position = body.position === undefined ? Number(lastRow?.p || 0) + 1 : int(body.position, 'الترتيب', { def: 0, max: 9999 })
    await ctx.env.DB.prepare(
      `INSERT INTO resources (id, subject_id, chapter_id, kind, title, description, url, source_attribution, status, position, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        str(body.subjectId, 'المادة', { min: 3, max: 60 }),
        str(body.chapterId, 'الفصل', { optional: true, max: 60 }) || null,
        oneOf(body.kind, ['summary', 'lecture', 'revision', 'sheet', 'definition', 'example', 'other'] as const, 'نوع الملف', 'summary'),
        str(body.title, 'العنوان', { min: 2, max: 200 }),
        str(body.description, 'الوصف', { optional: true, max: 2000 }) || null,
        url,
        str(body.sourceAttribution, 'المصدر', { optional: true, max: 300 }) || null,
        oneOf(body.status, ['draft', 'published'] as const, 'الحالة', 'published'),
        position,
        nowIso(),
        user.id,
      )
      .run()
    return json({ ok: true, id, position }, 201)
  })

  add('PATCH', 'admin/resources/:id', async (ctx) => {
    requireContent(ctx)
    const body = await readJson(ctx.req)
    const existing: any = await ctx.env.DB.prepare('SELECT * FROM resources WHERE id = ?').bind(ctx.p.id).first()
    if (!existing) return fail('الملف غير موجود', 404)
    const url = body.url !== undefined ? safeUrl(str(body.url, 'الرابط', { min: 5, max: 2000 })) : existing.url
    await ctx.env.DB.prepare(
      'UPDATE resources SET title = ?, description = ?, url = ?, kind = ?, chapter_id = ?, source_attribution = ?, status = ? WHERE id = ?',
    )
      .bind(
        body.title !== undefined ? str(body.title, 'العنوان', { min: 2, max: 200 }) : existing.title,
        body.description !== undefined ? str(body.description, 'الوصف', { optional: true, max: 2000 }) || null : existing.description,
        url,
        body.kind !== undefined ? oneOf(body.kind, ['summary', 'lecture', 'revision', 'sheet', 'definition', 'example', 'other'] as const, 'النوع') : existing.kind,
        body.chapterId !== undefined ? str(body.chapterId, 'الفصل', { optional: true, max: 60 }) || null : existing.chapter_id,
        body.sourceAttribution !== undefined ? str(body.sourceAttribution, 'المصدر', { optional: true, max: 300 }) || null : existing.source_attribution,
        body.status !== undefined ? oneOf(body.status, ['draft', 'published'] as const, 'الحالة') : existing.status,
        ctx.p.id,
      )
      .run()
    return json({ ok: true })
  })

  add('DELETE', 'admin/resources/:id', async (ctx) => {
    requireContent(ctx)
    await ctx.env.DB.prepare('DELETE FROM resources WHERE id = ?').bind(ctx.p.id).run()
    return json({ ok: true })
  })

  handleAdminContentRoutes(add)
}
