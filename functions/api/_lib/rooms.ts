import { Ctx, fail, int, json, nowIso, readJson, str, uid } from './http'
import { requireUser } from './auth'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

const WORK_MS = 25 * 60 * 1000
const BREAK_MS = 5 * 60 * 1000
const ACTIVE_MS = 30 * 1000
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function makeCode() {
  let out = ''
  for (let i = 0; i < 6; i += 1) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  return out
}

type Room = {
  id: string
  code: string
  name: string
  subject_id: string | null
  capacity: number
  owner_id: string
  chapter_id: string | null
  timer_phase: string
  timer_ends_at: number | null
  timer_remaining: number | null
  created_at: string
  updated_at: string
}

async function loadRoom(ctx: Ctx & { p: Record<string, string> }, id: string): Promise<Room | null> {
  return (await ctx.env.DB.prepare('SELECT * FROM study_rooms WHERE id = ?').bind(id).first()) as Room | null
}

/** Moves an expired work/break phase forward, so every client sees the same state. */
async function settle(ctx: Ctx, room: Room): Promise<Room> {
  if (!room.timer_ends_at) return room
  if (room.timer_phase !== 'work' && room.timer_phase !== 'break') return room
  let phase = room.timer_phase
  let ends = Number(room.timer_ends_at)
  let changed = false
  let guard = 0
  while (Date.now() >= ends && guard < 8) {
    phase = phase === 'work' ? 'break' : 'work'
    ends += phase === 'work' ? WORK_MS : BREAK_MS
    changed = true
    guard += 1
  }
  if (!changed) return room
  await ctx.env.DB.prepare('UPDATE study_rooms SET timer_phase = ?, timer_ends_at = ?, updated_at = ? WHERE id = ?')
    .bind(phase, ends, nowIso(), room.id)
    .run()
  return { ...room, timer_phase: phase, timer_ends_at: ends }
}

async function state(ctx: Ctx & { p: Record<string, string> }, room: Room) {
  const since = Date.now() - ACTIVE_MS
  const members: any = await ctx.env.DB.prepare(
    `SELECT m.user_id, m.joined_at, m.last_seen, u.name, u.username
       FROM room_members m JOIN users u ON u.id = m.user_id
      WHERE m.room_id = ? AND m.last_seen >= ?
      ORDER BY m.joined_at`,
  )
    .bind(room.id, since)
    .all()
  const messages: any = await ctx.env.DB.prepare(
    `SELECT msg.id, msg.user_id, msg.body, msg.created_at, u.name
       FROM room_messages msg JOIN users u ON u.id = msg.user_id
      WHERE msg.room_id = ? ORDER BY msg.created_at DESC LIMIT 80`,
  )
    .bind(room.id)
    .all()
  const subject: any = room.subject_id
    ? await ctx.env.DB.prepare('SELECT id, name FROM subjects WHERE id = ?').bind(room.subject_id).first()
    : null
  const chapter: any = room.chapter_id
    ? await ctx.env.DB.prepare('SELECT id, title FROM chapters WHERE id = ?').bind(room.chapter_id).first()
    : null
  return {
    room: {
      id: room.id,
      code: room.code,
      name: room.name,
      capacity: room.capacity,
      ownerId: room.owner_id,
      subject,
      chapter,
      timer: {
        phase: room.timer_phase,
        endsAt: room.timer_ends_at,
        remaining: room.timer_remaining,
      },
      createdAt: room.created_at,
    },
    members: (members.results || []).map((row: any) => ({
      id: row.user_id,
      name: row.name,
      username: row.username,
      joinedAt: row.joined_at,
    })),
    messages: (messages.results || []).reverse().map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      body: row.body,
      at: row.created_at,
    })),
    serverNow: Date.now(),
  }
}

export function handleRoomRoutes(add: Add) {
  add('GET', 'rooms', async (ctx) => {
    const user = requireUser(ctx)
    const since = Date.now() - 5 * 60 * 1000
    const rows: any = await ctx.env.DB.prepare(
      `SELECT r.id, r.code, r.name, r.capacity, r.owner_id, r.created_at, s.name AS subject_name,
              (SELECT COUNT(*) FROM room_members m WHERE m.room_id = r.id AND m.last_seen >= ?) AS active
         FROM study_rooms r
         LEFT JOIN subjects s ON s.id = r.subject_id
         JOIN room_members me ON me.room_id = r.id AND me.user_id = ?
        WHERE me.last_seen >= ?
        ORDER BY r.created_at DESC LIMIT 30`,
    )
      .bind(Date.now() - ACTIVE_MS, user.id, since)
      .all()
    return json({ rooms: rows.results || [] })
  })

  add('POST', 'rooms', async (ctx) => {
    const user = requireUser(ctx)
    const body = await readJson(ctx.req)
    const name = str(body.name, 'اسم الغرفة', { max: 60 })
    if (!name) return fail('اسم الغرفة مطلوب', 400)
    const capacity = Math.min(20, Math.max(2, int(body.capacity, 'العدد', { def: 8, min: 2, max: 20 })))
    const subjectId = str(body.subject_id, 'المادة', { optional: true, max: 60 }) || null
    const id = uid()
    let code = makeCode()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const clash: any = await ctx.env.DB.prepare('SELECT id FROM study_rooms WHERE code = ?').bind(code).first()
      if (!clash) break
      code = makeCode()
    }
    const stamp = nowIso()
    await ctx.env.DB.prepare(
      `INSERT INTO study_rooms (id, code, name, subject_id, capacity, owner_id, chapter_id, timer_phase, timer_ends_at, timer_remaining, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, 'idle', NULL, NULL, ?, ?)`,
    )
      .bind(id, code, name, subjectId, capacity, user.id, stamp, stamp)
      .run()
    await ctx.env.DB.prepare('INSERT INTO room_members (room_id, user_id, joined_at, last_seen) VALUES (?, ?, ?, ?)')
      .bind(id, user.id, stamp, Date.now())
      .run()
    return json({ id, code })
  })

  add('POST', 'rooms/join', async (ctx) => {
    const user = requireUser(ctx)
    const body = await readJson(ctx.req)
    const code = (str(body.code, 'الكود', { max: 12 }) || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!code) return fail('اكتب كود الغرفة', 400)
    const room = (await ctx.env.DB.prepare('SELECT * FROM study_rooms WHERE code = ?').bind(code).first()) as Room | null
    if (!room) return fail('مفيش غرفة بالكود ده', 404)
    const active: any = await ctx.env.DB.prepare(
      'SELECT COUNT(*) AS count FROM room_members WHERE room_id = ? AND last_seen >= ?',
    )
      .bind(room.id, Date.now() - ACTIVE_MS)
      .first()
    const mine: any = await ctx.env.DB.prepare('SELECT user_id FROM room_members WHERE room_id = ? AND user_id = ?')
      .bind(room.id, user.id)
      .first()
    if (!mine && Number(active?.count || 0) >= room.capacity) return fail('الغرفة اتملت', 409)
    await ctx.env.DB.prepare(
      `INSERT INTO room_members (room_id, user_id, joined_at, last_seen) VALUES (?, ?, ?, ?)
       ON CONFLICT(room_id, user_id) DO UPDATE SET last_seen = excluded.last_seen`,
    )
      .bind(room.id, user.id, nowIso(), Date.now())
      .run()
    return json({ id: room.id })
  })

  add('GET', 'rooms/:id', async (ctx) => {
    const user = requireUser(ctx)
    const room = await loadRoom(ctx, ctx.p.id)
    if (!room) return fail('الغرفة اتقفلت', 404)
    const member: any = await ctx.env.DB.prepare('SELECT user_id FROM room_members WHERE room_id = ? AND user_id = ?')
      .bind(room.id, user.id)
      .first()
    if (!member) return fail('انت مش في الغرفة دي', 403)
    await ctx.env.DB.prepare('UPDATE room_members SET last_seen = ? WHERE room_id = ? AND user_id = ?')
      .bind(Date.now(), room.id, user.id)
      .run()
    const settled = await settle(ctx, room)
    const payload = await state(ctx, settled)
    return json({ ...payload, me: user.id })
  })

  add('POST', 'rooms/:id/messages', async (ctx) => {
    const user = requireUser(ctx)
    const room = await loadRoom(ctx, ctx.p.id)
    if (!room) return fail('الغرفة اتقفلت', 404)
    const body = await readJson(ctx.req)
    const text = str(body.body, 'الرسالة', { max: 600 })
    if (!text) return fail('الرسالة فاضية', 400)
    await ctx.env.DB.prepare('INSERT INTO room_messages (id, room_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(uid(), room.id, user.id, text, nowIso())
      .run()
    await ctx.env.DB.prepare('UPDATE room_members SET last_seen = ? WHERE room_id = ? AND user_id = ?')
      .bind(Date.now(), room.id, user.id)
      .run()
    return json({ ok: true })
  })

  add('POST', 'rooms/:id/timer', async (ctx) => {
    const user = requireUser(ctx)
    const room = await loadRoom(ctx, ctx.p.id)
    if (!room) return fail('الغرفة اتقفلت', 404)
    if (room.owner_id !== user.id) return fail('صاحب الغرفة بس هو اللي يتحكم في المؤقت', 403)
    const body = await readJson(ctx.req)
    const action = str(body.action, 'الإجراء', { max: 20 })
    const settled = await settle(ctx, room)
    if (action === 'start') {
      const left = settled.timer_phase === 'paused' && settled.timer_remaining ? Number(settled.timer_remaining) : WORK_MS
      const phase = settled.timer_phase === 'paused' ? 'work' : settled.timer_phase === 'idle' ? 'work' : settled.timer_phase
      await ctx.env.DB.prepare('UPDATE study_rooms SET timer_phase = ?, timer_ends_at = ?, timer_remaining = NULL, updated_at = ? WHERE id = ?')
        .bind(phase, Date.now() + left, nowIso(), room.id)
        .run()
    } else if (action === 'pause') {
      const left = settled.timer_ends_at ? Math.max(0, Number(settled.timer_ends_at) - Date.now()) : WORK_MS
      await ctx.env.DB.prepare('UPDATE study_rooms SET timer_phase = ?, timer_ends_at = NULL, timer_remaining = ?, updated_at = ? WHERE id = ?')
        .bind('paused', left, nowIso(), room.id)
        .run()
    } else if (action === 'reset') {
      await ctx.env.DB.prepare('UPDATE study_rooms SET timer_phase = ?, timer_ends_at = NULL, timer_remaining = NULL, updated_at = ? WHERE id = ?')
        .bind('idle', nowIso(), room.id)
        .run()
    } else {
      return fail('إجراء غير معروف', 400)
    }
    const fresh = await loadRoom(ctx, room.id)
    return json(await state(ctx, (await settle(ctx, fresh as Room)) as Room))
  })

  add('POST', 'rooms/:id/lecture', async (ctx) => {
    const user = requireUser(ctx)
    const room = await loadRoom(ctx, ctx.p.id)
    if (!room) return fail('الغرفة اتقفلت', 404)
    if (room.owner_id !== user.id) return fail('صاحب الغرفة بس هو اللي يفتح المحاضرة', 403)
    const body = await readJson(ctx.req)
    const chapterId = str(body.chapter_id, 'المحاضرة', { optional: true, max: 60 }) || null
    if (chapterId) {
      const chapter: any = await ctx.env.DB.prepare('SELECT id FROM chapters WHERE id = ?').bind(chapterId).first()
      if (!chapter) return fail('المحاضرة غير موجودة', 404)
    }
    await ctx.env.DB.prepare('UPDATE study_rooms SET chapter_id = ?, updated_at = ? WHERE id = ?')
      .bind(chapterId, nowIso(), room.id)
      .run()
    return json({ ok: true })
  })

  add('POST', 'rooms/:id/kick', async (ctx) => {
    const user = requireUser(ctx)
    const room = await loadRoom(ctx, ctx.p.id)
    if (!room) return fail('الغرفة اتقفلت', 404)
    if (room.owner_id !== user.id) return fail('صاحب الغرفة بس هو اللي يقدر يشيل حد', 403)
    const body = await readJson(ctx.req)
    const target = str(body.user_id, 'الطالب', { max: 60 })
    if (!target || target === user.id) return fail('مش ممكن تشيل نفسك', 400)
    await ctx.env.DB.prepare('DELETE FROM room_members WHERE room_id = ? AND user_id = ?').bind(room.id, target).run()
    return json({ ok: true })
  })

  add('POST', 'rooms/:id/leave', async (ctx) => {
    const user = requireUser(ctx)
    const room = await loadRoom(ctx, ctx.p.id)
    if (!room) return json({ closed: true })
    await ctx.env.DB.prepare('DELETE FROM room_members WHERE room_id = ? AND user_id = ?').bind(room.id, user.id).run()
    const next: any = await ctx.env.DB.prepare(
      'SELECT user_id FROM room_members WHERE room_id = ? ORDER BY joined_at LIMIT 1',
    )
      .bind(room.id)
      .first()
    if (!next) {
      await ctx.env.DB.prepare('DELETE FROM room_messages WHERE room_id = ?').bind(room.id).run()
      await ctx.env.DB.prepare('DELETE FROM study_rooms WHERE id = ?').bind(room.id).run()
      return json({ closed: true })
    }
    if (room.owner_id === user.id) {
      await ctx.env.DB.prepare('UPDATE study_rooms SET owner_id = ?, updated_at = ? WHERE id = ?')
        .bind(next.user_id, nowIso(), room.id)
        .run()
    }
    return json({ closed: false, owner: next.user_id })
  })
}
