/**
 * كاش قصير العمر للقراءات الثقيلة.
 *
 * الفكرة: صفحات زي الرئيسية والمتصدرين والمواد بتقرأ آلاف الصفوف في كل زيارة.
 * بنخزّن نتيجة الرد كاملة لمدة قصيرة (ثواني) في كاش الحافة (Cache API)، فأول زيارة
 * في المدة دي بتقرأ من D1 والباقي بياخد الرد من الكاش — وده بيقلل قراءات D1 بشكل كبير.
 *
 * قواعد مهمة:
 * - أي رد فيه بيانات طالب لازم يكون مفتاحه فيه معرّف الطالب، وإلا طالب يشوف بيانات طالب تاني.
 * - الردود اللي بتتغير كتير (نتيجة امتحان لسه مسلّمة) مدة كاشها قصيرة جدًا أو مش متخزنة.
 */

const CACHEABLE: { pattern: RegExp; ttl: number; perUser: boolean }[] = [
  { pattern: /^dashboard$/, ttl: 30, perUser: true },
  // المتصدرين بيرجّع كمان «me/isMe» بتاع الطالب الحالي، فالمفتاح لازم يكون لكل طالب
  { pattern: /^leaderboard$/, ttl: 45, perUser: true },
  { pattern: /^subjects$/, ttl: 60, perUser: true },
  { pattern: /^analytics\/me$/, ttl: 60, perUser: true },
  { pattern: /^notifications\/count$/, ttl: 20, perUser: true },
]

/** مفتاح الكاش لمسار معيّن، أو null لو المسار مش متخزّن. */
export function cacheKey(path: string, search: string, userId: string | null): { key: string; ttl: number } | null {
  for (const rule of CACHEABLE) {
    if (!rule.pattern.test(path)) continue
    if (rule.perUser && !userId) return null
    const who = rule.perUser ? `u:${userId}` : 'public'
    return { key: `ta7sil:${who}:${path}${search || ''}`, ttl: rule.ttl }
  }
  return null
}

function store(): Cache | null {
  try {
    const c = (globalThis as any).caches
    return c && c.default ? (c.default as Cache) : null
  } catch {
    return null
  }
}

function cacheRequest(key: string): Request {
  return new Request(`https://cache.ta7sil.internal/${encodeURIComponent(key)}`, { method: 'GET' })
}

export async function readCache(key: string): Promise<string | null> {
  const c = store()
  if (!c) return null
  try {
    const hit = await c.match(cacheRequest(key))
    if (!hit) return null
    const text = await hit.text()
    return text || null
  } catch {
    return null
  }
}

export function writeCache(ctx: any, key: string, body: string, ttl: number): void {
  const c = store()
  if (!c) return
  const put = async () => {
    try {
      await c.put(
        cacheRequest(key),
        new Response(body, {
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': `max-age=${ttl}`,
          },
        }),
      )
    } catch {
      /* الكاش مش حرج: لو فشل، الطلب بيكمل عادي */
    }
  }
  if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(put())
  else void put()
}
