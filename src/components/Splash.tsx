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
        <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <rect className="splash-frame" x="4" y="4" width="56" height="56" rx="16" stroke="#0f2e2a" strokeWidth="2.4" />
          <path
            className="splash-book"
            d="M32 22c-3.4-2.2-7.2-3-11-2.7v22c3.8-.3 7.6.5 11 2.7 3.4-2.2 7.2-3 11-2.7v-22c-3.8-.3-7.6.5-11 2.7z"
            stroke="#0f2e2a"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path className="splash-spine" d="M32 22v22" stroke="#0f2e2a" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
      <div className="splash-word">تحصيل</div>
      <div className="splash-sub">TAHSIL</div>
    </div>
  )
}
