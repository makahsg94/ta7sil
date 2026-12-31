import { Ctx, HttpError, json, nowIso, readJson, str, uid } from './http'
import { requireContent, requireUser } from './auth'
import { notify } from './notify'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

const STATUSES = ['open', 'answered', 'closed'] as const

function statusValue(value: any): string {
  const v = String(value || '').trim()
  if (!(STATUSES as readonly string[]).includes(v)) throw new HttpError('حالة الرسالة غير معروفة', 422)
  return v
}

function messageBody(value: any): string {
  const body = str(value, 'الرسالة', { min: 2, max: 4000 })
  return body
}

async function loadThread(env: any, id: string) {
  const row: any = await env.DB.prepare(
    `SELECT t.id, t.user_id, t.subject, t.status, t.created_at, t.updated_at, t.last_author,
            t.unread_for_admin, t.unread_for_student,
            u.name AS student_name, u.username AS student_username
       FROM support_threads t LEFT JOIN users u ON u.id = t.user_id
      WHERE t.id = ?`,
  )
    .bind(id)
    .first()
  if (!row) throw new HttpError('الرسالة غير موجودة', 404)
  return row
}

function threadView(row: any) {
  return {
    id: row.id,
    subject: row.subject,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastAuthor: row.last_author || null,
    unreadForAdmin: row.unread_for_admin || 0,
    unreadForStudent: row.unread_for_student || 0,
    studentName: row.student_name || null,
    studentUsername: row.student_username || null,
  }
}

function messageView(row: any) {
  return {
    id: row.id,
    body: row.body,
    authorRole: row.author_role,
    authorName: row.author_name || (row.author_role === 'staff' ? 'فريق الدعم' : 'طالب'),
    createdAt: row.created_at,
  }
}

async function threadMessages(env: any, threadId: string) {
  const rows: any = await env.DB.prepare(
    'SELECT id, body, author_role, author_name, created_at FROM support_messages WHERE thread_id = ? ORDER BY created_at ASC, id ASC LIMIT 500',
  )
    .bind(threadId)
    .all()
  return (rows.results || []).map(messageView)
}

async function touchThread(env: any, id: string, patch: { status?: string; lastAuthor: string; unreadForAdmin: number; unreadForStudent: number }) {
  const ts = nowIso()
  await env.DB.prepare(
    `UPDATE support_threads
        SET updated_at = ?, last_author = ?, unread_for_admin = ?, unread_for_student = ?,
            status = COALESCE(?, status)
      WHERE id = ?`,
  )
    .bind(ts, patch.lastAuthor, patch.unreadForAdmin, patch.unreadForStudent, patch.status || null, id)
    .run()
  return ts
}

async function staffIds(env: any): Promise<string[]> {
  const rows: any = await env.DB.prepare("SELECT id FROM users WHERE role IN ('super_admin','content_manager') AND status = 'active'").all()
  return (rows.results || []).map((row: any) => row.id)
}

async function notifyStaff(env: any, title: string, body: string, link: string) {
  const ids = await staffIds(env)
  for (const id of ids) await notify(env, { userId: id, kind: 'system', title, body, link })
}

/* ------------------------------------------------------------ student side */

export function handleSupportRoutes(add: Add) {
  add('GET', 'support/threads', async (ctx) => {
    const user = requireUser(ctx)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT t.id, t.subject, t.status, t.created_at, t.updated_at, t.last_author,
              t.unread_for_admin, t.unread_for_student,
              (SELECT m.body FROM support_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_body,
              (SELECT m.author_role FROM support_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_role,
              (SELECT COUNT(*) FROM support_messages m WHERE m.thread_id = t.id) AS message_count
         FROM support_threads t
        WHERE t.user_id = ?
        ORDER BY t.updated_at DESC
        LIMIT 100`,
    )
      .bind(user.id)
      .all()
    const threads = (rows.results || []).map((row: any) => ({
      ...threadView(row),
      lastBody: row.last_body || '',
      lastRole: row.last_role || 'student',
      messageCount: row.message_count || 0,
    }))
    const unread = threads.reduce((sum: number, t: any) => sum + (t.unreadForStudent ? 1 : 0), 0)
    return json({ threads, unread })
  })

  add('POST', 'support/threads', async (ctx) => {
    const user = requireUser(ctx)
    const body = await readJson(ctx.req)
    const subject = str(body.subject, 'الموضوع', { min: 3, max: 120 })
    const text = messageBody(body.body)
    const ts = nowIso()
    const threadId = uid()
    await ctx.env.DB.batch([
      ctx.env.DB.prepare(
        "INSERT INTO support_threads (id, user_id, subject, status, created_at, updated_at, last_author, unread_for_admin, unread_for_student) VALUES (?, ?, ?, 'open', ?, ?, 'student', 1, 0)",
      ).bind(threadId, user.id, subject, ts, ts),
      ctx.env.DB.prepare(
        "INSERT INTO support_messages (id, thread_id, author_id, author_role, author_name, body, created_at) VALUES (?, ?, ?, 'student', ?, ?, ?)",
      ).bind(uid(), threadId, user.id, user.name || 'طالب', text, ts),
    ])
    await notifyStaff(ctx.env, 'رسالة جديدة في المساعدة', `${user.name || 'طالب'}: ${subject}`, '/admin/support')
    const row = await loadThread(ctx.env, threadId)
    return json({ thread: threadView(row), messages: await threadMessages(ctx.env, threadId) })
  })

  add('GET', 'support/threads/:id', async (ctx) => {
    const user = requireUser(ctx)
    const row = await loadThread(ctx.env, ctx.p.id)
    if (row.user_id !== user.id) throw new HttpError('الرسالة غير موجودة', 404)
    if (row.unread_for_student) {
      await ctx.env.DB.prepare('UPDATE support_threads SET unread_for_student = 0 WHERE id = ?').bind(row.id).run()
    }
    return json({ thread: threadView({ ...row, unread_for_student: 0 }), messages: await threadMessages(ctx.env, row.id) })
  })

  add('POST', 'support/threads/:id/messages', async (ctx) => {
    const user = requireUser(ctx)
    const row = await loadThread(ctx.env, ctx.p.id)
    if (row.user_id !== user.id) throw new HttpError('الرسالة غير موجودة', 404)
    if (row.status === 'closed') throw new HttpError('الرسالة مقفولة. افتح رسالة جديدة لو محتاج حاجة تانية.', 409)
    const body = await readJson(ctx.req)
    const text = messageBody(body.body)
    const ts = nowIso()
    await ctx.env.DB.batch([
      ctx.env.DB.prepare(
        "INSERT INTO support_messages (id, thread_id, author_id, author_role, author_name, body, created_at) VALUES (?, ?, ?, 'student', ?, ?, ?)",
      ).bind(uid(), row.id, user.id, user.name || 'طالب', text, ts),
      ctx.env.DB.prepare("UPDATE support_threads SET status = 'open', updated_at = ?, last_author = 'student', unread_for_admin = 1, unread_for_student = 0 WHERE id = ?").bind(ts, row.id),
    ])
    await notifyStaff(ctx.env, 'رد جديد من طالب في المساعدة', `${user.name || 'طالب'}: ${row.subject}`, '/admin/support')
    return json({ ok: true, messages: await threadMessages(ctx.env, row.id) })
  })

  /* -------------------------------------------------------------- admin side */

  add('GET', 'support/admin/threads', async (ctx) => {
    requireContent(ctx)
    const status = String(ctx.query.get('status') || '').trim()
    const q = String(ctx.query.get('q') || '').trim()
    const params: any[] = []
    let sql = `SELECT t.id, t.user_id, t.subject, t.status, t.created_at, t.updated_at, t.last_author,
                      t.unread_for_admin, t.unread_for_student,
                      u.name AS student_name, u.username AS student_username,
                      (SELECT m.body FROM support_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_body,
                      (SELECT m.author_role FROM support_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_role,
                      (SELECT COUNT(*) FROM support_messages m WHERE m.thread_id = t.id) AS message_count
                 FROM support_threads t LEFT JOIN users u ON u.id = t.user_id
                WHERE 1=1`
    if ((STATUSES as readonly string[]).includes(status)) {
      sql += ' AND t.status = ?'
      params.push(status)
    }
    if (q) {
      sql += ' AND (t.subject LIKE ? OR u.name LIKE ? OR u.username LIKE ?)'
      params.push(`%${q}%`, `%${q}%`, `%${q}%`)
    }
    sql += ' ORDER BY t.updated_at DESC LIMIT 200'
    const rows: any = await ctx.env.DB.prepare(sql)
      .bind(...params)
      .all()
    const threads = (rows.results || []).map((row: any) => ({
      ...threadView(row),
      lastBody: row.last_body || '',
      lastRole: row.last_role || 'student',
      messageCount: row.message_count || 0,
    }))
    const counts: any = await ctx.env.DB.prepare(
      `SELECT
         (SELECT COUNT(*) FROM support_threads) AS total,
         (SELECT COUNT(*) FROM support_threads WHERE status = 'open') AS open,
         (SELECT COUNT(*) FROM support_threads WHERE status = 'answered') AS answered,
         (SELECT COUNT(*) FROM support_threads WHERE status = 'closed') AS closed,
         (SELECT COUNT(*) FROM support_threads WHERE unread_for_admin = 1) AS unread`,
    ).first()
    return json({ threads, counts: counts || {} })
  })

  add('GET', 'support/admin/threads/:id', async (ctx) => {
    requireContent(ctx)
    const row = await loadThread(ctx.env, ctx.p.id)
    if (row.unread_for_admin) {
      await ctx.env.DB.prepare('UPDATE support_threads SET unread_for_admin = 0 WHERE id = ?').bind(row.id).run()
    }
    return json({ thread: threadView({ ...row, unread_for_admin: 0 }), messages: await threadMessages(ctx.env, row.id) })
  })

  add('POST', 'support/admin/threads/:id/reply', async (ctx) => {
    const staff = requireContent(ctx)
    const row = await loadThread(ctx.env, ctx.p.id)
    const body = await readJson(ctx.req)
    const text = messageBody(body.body)
    const ts = nowIso()
    await ctx.env.DB.batch([
      ctx.env.DB.prepare(
        "INSERT INTO support_messages (id, thread_id, author_id, author_role, author_name, body, created_at) VALUES (?, ?, ?, 'staff', ?, ?, ?)",
      ).bind(uid(), row.id, staff.id, staff.name || 'فريق الدعم', text, ts),
      ctx.env.DB.prepare("UPDATE support_threads SET status = 'answered', updated_at = ?, last_author = 'staff', unread_for_admin = 0, unread_for_student = 1 WHERE id = ?").bind(ts, row.id),
    ])
    await notify(ctx.env, {
      userId: row.user_id,
      kind: 'system',
      title: 'رد جديد على رسالتك في المساعدة',
      body: `${row.subject}: ${text.slice(0, 120)}`,
      link: `/help?thread=${row.id}`,
    })
    const fresh = await loadThread(ctx.env, row.id)
    return json({ thread: threadView(fresh), messages: await threadMessages(ctx.env, row.id) })
  })

  add('POST', 'support/admin/threads/:id/status', async (ctx) => {
    requireContent(ctx)
    const row = await loadThread(ctx.env, ctx.p.id)
    const body = await readJson(ctx.req)
    const status = statusValue(body.status)
    await ctx.env.DB.prepare('UPDATE support_threads SET status = ?, updated_at = ? WHERE id = ?').bind(status, nowIso(), row.id).run()
    const fresh = await loadThread(ctx.env, row.id)
    return json({ thread: threadView(fresh) })
  })
}
