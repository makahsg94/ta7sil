import { Ctx, HttpError, fail, json, nowIso, readJson, str, uid } from './http'
import { hashPassword, passwordProblem, requireUser } from './auth'
import { PERMISSION_KEYS, PERMISSION_LABELS, parsePermissions, requireOwner } from './permissions'
import { audit } from './security'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,20}$/

const FIELD_LABELS: Record<string, string> = {
  username: 'اسم المستخدم',
  name: 'الاسم',
  permissions: 'الصلاحيات',
  status: 'الحالة',
  password: 'كلمة المرور',
  role: 'الدور',
}
function permLabel(key: string): string {
  return (PERMISSION_LABELS as Record<string, string>)[key] || 'صلاحية أخرى'
}
function fieldLabel(key: string): string {
  return FIELD_LABELS[key] || 'حقل آخر'
}

function usernameValue(value: any): string {
  const username = str(value, 'اسم المستخدم', { min: 3, max: 20 })
  if (!USERNAME_RE.test(username)) throw new HttpError('اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو .', 422)
  return username
}

function cleanPermissions(value: any): string[] {
  const list = Array.isArray(value) ? value : []
  return list.filter((k: any) => (PERMISSION_KEYS as readonly string[]).includes(k))
}

export function handleSupervisorRoutes(add: Add) {
  add('GET', 'admin/supervisors', async (ctx) => {
    const user = requireUser(ctx)
    requireOwner(user)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT id, username, name, status, permissions, created_at, last_login_at
         FROM users WHERE role = 'content_manager' ORDER BY created_at DESC`,
    ).all()
    return json({
      supervisors: (rows.results || []).map((row: any) => ({
        ...row,
        permissions: parsePermissions(row.permissions),
      })),
      permissionKeys: PERMISSION_KEYS,
      permissionLabels: PERMISSION_LABELS,
    })
  })

  add('POST', 'admin/supervisors', async (ctx) => {
    const owner = requireUser(ctx)
    requireOwner(owner)
    const body = await readJson(ctx.req)
    const name = str(body.name, 'الاسم', { min: 3, max: 80 })
    const username = usernameValue(body.username)
    const problem = passwordProblem(body.password)
    if (problem) throw new HttpError(problem, 422)
    const permissions = cleanPermissions(body.permissions)
    const exists: any = await ctx.env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').bind(username).first()
    if (exists) return fail('اسم المستخدم محجوز', 409)
    const { hash, salt } = await hashPassword(body.password)
    const id = uid()
    const ts = nowIso()
    await ctx.env.DB.prepare(
      `INSERT INTO users (id, username, name, role, password_hash, password_salt, status, permissions, created_by, created_at, updated_at)
       VALUES (?, ?, ?, 'content_manager', ?, ?, 'active', ?, ?, ?, ?)`,
    )
      .bind(id, username, name, hash, salt, JSON.stringify(permissions), owner.id, ts, ts)
      .run()
    await audit(ctx.env, owner.id, 'supervisor_created', `أنشأ مشرفًا: ${username} — الصلاحيات: ${permissions.map(permLabel).join('، ') || 'بدون'}`)
    return json({ ok: true, id, permissions }, 201)
  })

  add('PATCH', 'admin/supervisors/:id', async (ctx) => {
    const owner = requireUser(ctx)
    requireOwner(owner)
    const body = await readJson(ctx.req)
    const target: any = await ctx.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(ctx.p.id).first()
    if (!target) return fail('المشرف غير موجود', 404)
    if (target.role === 'super_admin') return fail('لا يمكن تعديل حساب المالك من هنا', 403)
    if (target.role !== 'content_manager') return fail('هذا الحساب ليس مشرفًا', 400)

    const changes: string[] = []
    const params: any[] = []
    if (body.name !== undefined) {
      const name = str(body.name, 'الاسم', { min: 3, max: 80 })
      changes.push('name = ?')
      params.push(name)
    }
    if (body.permissions !== undefined) {
      const permissions = cleanPermissions(body.permissions)
      changes.push('permissions = ?')
      params.push(JSON.stringify(permissions))
    }
    if (body.status !== undefined) {
      const status = body.status === 'suspended' ? 'suspended' : 'active'
      changes.push('status = ?')
      params.push(status)
      if (status === 'suspended') {
        await ctx.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(target.id).run()
      }
    }
    if (body.password !== undefined) {
      const problem = passwordProblem(body.password)
      if (problem) throw new HttpError(problem, 422)
      const { hash, salt } = await hashPassword(body.password)
      changes.push('password_hash = ?', 'password_salt = ?')
      params.push(hash, salt)
      await ctx.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(target.id).run()
    }
    if (!changes.length) return fail('لا يوجد تغيير', 400)
    changes.push('updated_at = ?')
    params.push(nowIso())
    params.push(target.id)
    await ctx.env.DB.prepare(`UPDATE users SET ${changes.join(', ')} WHERE id = ?`).bind(...params).run()
    await audit(ctx.env, owner.id, 'supervisor_updated', `عدّل المشرف: ${target.username} — الحقول: ${Object.keys(body).map(fieldLabel).join('، ')}`)
    return json({ ok: true })
  })

  add('GET', 'admin/audit', async (ctx) => {
    const user = requireUser(ctx)
    requireOwner(user)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT a.id, a.kind, a.label, a.created_at, u.name AS actor, u.username AS actor_username
         FROM activity a LEFT JOIN users u ON u.id = a.user_id
        WHERE a.kind IN ('admin_action', 'supervisor_created', 'supervisor_updated')
        ORDER BY a.created_at DESC LIMIT 200`,
    ).all()
    return json({ entries: rows.results || [] })
  })
}
