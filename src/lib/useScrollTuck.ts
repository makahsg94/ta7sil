import { useEffect, useState } from 'react'

/** يختفي وإحنا نازلين، ويرجع أول ما الوقفة تحصل أو الطالب يطلع فوق —
    عشان أي زر عائم مايقعدش على سطر بيتقرأ */
export function useScrollTuck() {
  const [tucked, setTucked] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    let idle: number | undefined
    const onScroll = () => {
      const y = window.scrollY
      if (y > last + 6) setTucked(true)
      else if (y < last - 6) setTucked(false)
      last = y
      window.clearTimeout(idle)
      idle = window.setTimeout(() => setTucked(false), 500)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(idle)
    }
  }, [])

  return tucked
}
