import { api } from './api'
import { offlineAttempts } from './offline'

/* مزامنة المحاولات اللي اتعملت أوفلاين: مرة واحدة، وبنفس المعرّف اللي على الجهاز
   عشان إعادة المحاولة ما تعملش محاولة تانية. التصحيح على السيرفر. */
let running = false

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('انتهت مهلة الرفع — هنحاول تاني')), ms)),
  ])
}

export async function syncPendingAttempts(): Promise<{ synced: number; failed: number }> {
  if (running) return { synced: 0, failed: 0 }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { synced: 0, failed: 0 }
  running = true
  let synced = 0
  let failed = 0
  try {
    const rows = (await offlineAttempts.list()).filter((r) => r.state === 'queued' || r.state === 'failed' || r.state === 'syncing')
    for (const row of rows) {
      try {
        await offlineAttempts.save({ ...row, state: 'syncing', error: undefined })
        const questionIds = Object.keys(row.answers)
        const created = await withTimeout(
          api.post<{ attemptId: string }>(`/exams/${row.examId}/attempts`, { attemptId: row.id, questionIds }),
          20000,
        )
        const attemptId = created.attemptId
        await offlineAttempts.save({ ...row, serverAttemptId: attemptId, state: 'syncing' })
        for (const [questionId, answer] of Object.entries(row.answers)) {
          await withTimeout(api.put(`/attempts/${attemptId}/answers/${questionId}`, { answer }), 20000)
        }
        await withTimeout(api.post(`/attempts/${attemptId}/submit`), 20000)
        await offlineAttempts.remove(row.id)
        synced += 1
      } catch (e: any) {
        await offlineAttempts.save({ ...row, state: 'failed', error: e?.message || 'تعذر رفع المحاولة' })
        failed += 1
      }
    }
  } finally {
    running = false
  }
  return { synced, failed }
}
