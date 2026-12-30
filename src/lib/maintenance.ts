/**
 * حالة «الموقع تحت صيانة».
 *
 * بتتفتح لوحدها لما أي طلب API يرجّع خطأ سيرفر (500 وأخواتها)، وبتتقفل لوحدها
 * أول ما أي طلب ينجح — مفيش زرار ولا فلاج في القاعدة.
 */

type Listener = (down: boolean) => void

let down = false
const listeners = new Set<Listener>()

export function isDown(): boolean {
  return down
}

export function markDown(): void {
  if (down) return
  down = true
  listeners.forEach((fn) => fn(true))
}

export function markUp(): void {
  if (!down) return
  down = false
  listeners.forEach((fn) => fn(false))
}

export function subscribeMaintenance(fn: Listener): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
