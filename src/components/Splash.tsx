import { useEffect, useState } from 'react'

/** شاشة افتتاح العلامة: الشعار يترسم، وبعده «تحصيل» تطلع. مش بتستنى مؤقت. */
export function Splash({ done }: { done: boolean }) {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setGone(true), 200)
    return () => clearTimeout(t)
  }, [done])
  if (gone) return null
  return (
    <div className={done ? 'splash splash-out' : 'splash'} role="status" aria-label="تحصيل">
      <div className="splash-mark">
        <img src="/icons/logo-mark-alpha.png" alt="" />
      </div>
      <div className="splash-word">تحصيل</div>
      <div className="splash-sub">TAHSIL</div>
    </div>
  )
}
