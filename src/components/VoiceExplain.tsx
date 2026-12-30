import { useEffect, useRef, useState } from 'react'

/* شرح السؤال المقالي بالصوت: تسجيل مرفوع زي صوت السبورة في المحاضرات،
   بنفس الزرار وبنفس السلوك — مفيش تشغيل تلقائي، والطالب هو اللي بيبدأ. */
export function EssayAudio({ audioUrl }: { audioUrl?: string | null }) {
  const [playing, setPlaying] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const ref = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    return () => {
      if (ref.current) {
        ref.current.pause()
        ref.current = null
      }
    }
  }, [])

  if (!audioUrl) return null

  const toggle = () => {
    if (!ref.current) {
      ref.current = new Audio(audioUrl)
      ref.current.onended = () => setPlaying(false)
      ref.current.onerror = () => {
        setPlaying(false)
        setBlocked(true)
      }
    }
    if (playing) {
      ref.current.pause()
      setPlaying(false)
      return
    }
    /* التشغيل جوه الضغطة نفسها: الموبايل مش بيسمح بالصوت من غير إيماءة */
    const attempt = ref.current.play()
    if (attempt && typeof attempt.catch === 'function') {
      attempt.then(() => setBlocked(false)).catch(() => {
        setBlocked(true)
        setPlaying(false)
      })
    }
    setPlaying(true)
  }

  return (
    <div className="voice-explain">
      <button type="button" className="btn btn-sm" onClick={toggle}>
        {playing ? '⏸ إيقاف' : '▶ تشغيل الشرح'}
      </button>
      <span className="tiny muted">شرح السؤال بالصوت</span>
      {blocked && <span className="tiny" style={{ color: 'var(--amber)' }}>المتصفح منع تشغيل الصوت — دوس تاني.</span>}
    </div>
  )
}
