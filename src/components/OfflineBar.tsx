import { useEffect, useState } from 'react'
import { offlineAttempts, isOnline, type PendingAttempt } from '../lib/offline'

/* شريط صادق لحالة الشبكة والمزامنة: مفيش نجاح وهمي ولا رسالة خطأ مبهمة. */
export function OfflineBar() {
  const [online, setOnline] = useState(isOnline())
  const [pending, setPending] = useState<PendingAttempt[]>([])

  useEffect(() => {
    const update = () => setOnline(isOnline())
    const load = () => offlineAttempts.list().then((rows) => setPending(rows.filter((r) => r.state !== 'draft')))
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    load()
    const timer = window.setInterval(load, 15000)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
      window.clearInterval(timer)
    }
  }, [])

  if (online && pending.length === 0) return null

  return (
    <div className={`offline-bar${online ? ' syncing' : ''}`} role="status" aria-live="polite">
      <span className="offline-dot" aria-hidden="true" />
      {!online ? (
        <span>مفيش نت — المحتوى اللي فتحته قبل كده متاح، والباقي محتاج اتصال.</span>
      ) : (
        <span>رجع النت. مستني المزامنة: {pending.length} محاولة.</span>
      )}
    </div>
  )
}
