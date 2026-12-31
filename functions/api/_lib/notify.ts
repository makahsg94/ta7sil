import { Env, nowIso, uid } from './http'

export type NotifyInput = {
  userId?: string | null
  kind: 'exam' | 'chapter' | 'result' | 'rank' | 'system'
  title: string
  body?: string | null
  link?: string | null
}

/** يسجّل إشعارًا لطالب واحد (userId) أو لكل الطلاب (بدون userId). */
export async function notify(env: Env, input: NotifyInput): Promise<void> {
  try {
    await env.DB.prepare('INSERT INTO notifications (id, user_id, kind, title, body, link, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid(), input.userId || null, input.kind, input.title.slice(0, 200), input.body ? input.body.slice(0, 500) : null, input.link || null, nowIso())
      .run()
  } catch (err) {
    console.error('notify failed', err)
  }
}

/** إشعار لكل الطلاب النشطين. */
export async function notifyStudents(env: Env, input: Omit<NotifyInput, 'userId'>): Promise<void> {
  await notify(env, { ...input, userId: null })
}
