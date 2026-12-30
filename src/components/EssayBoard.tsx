import { useEffect, useMemo, useRef, useState } from 'react'

/* السؤال المقالي على نفس سبورة المحاضرة: الصورة فوق، والصوت بيشغّل الكتابة،
   ونفس الزراير والسلوك. مفيش تشغيل تلقائي. */
export function EssayBoard({
  image,
  audioUrl,
  text,
}: {
  image?: string | null
  audioUrl?: string | null
  text?: string | null
}) {
  const lines = useMemo(
    () =>
      (text || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [text],
  )
  const voice = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    return () => {
      if (voice.current) {
        voice.current.pause()
        voice.current = null
      }
    }
  }, [])

  const totalChars = lines.reduce((sum, line) => sum + line.length, 0)
  const shown = audioUrl && playing ? Math.floor(totalChars * progress) : totalChars

  let used = 0
  const rendered = lines.map((line) => {
    const left = Math.max(0, shown - used)
    used += line.length
    return left >= line.length ? line : line.slice(0, left)
  })

  const toggle = () => {
    if (!audioUrl || !voice.current) return
    if (playing) {
      voice.current.pause()
      setPlaying(false)
      return
    }
    const attempt = voice.current.play()
    if (attempt && typeof attempt.catch === 'function') {
      attempt.then(() => setBlocked(false)).catch(() => setBlocked(true))
    }
    setPlaying(true)
  }

  return (
    <div className="board-shell essay-board">
      <div className="board-bar">
        {audioUrl ? (
          <>
            <button type="button" className="btn btn-sm" onClick={toggle}>
              {playing ? '⏸ إيقاف' : '▶ تشغيل'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setMuted((value) => {
                  if (voice.current) voice.current.muted = !value
                  return !value
                })
              }}
            >
              {muted ? '🔇 الصوت مقفول' : '🔊 الصوت شغال'}
            </button>
          </>
        ) : (
          <span className="small muted">الشرح بالصوت لسه مش متاح للسؤال ده</span>
        )}
      </div>

      {audioUrl && (
        <div className="board-progress">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}

      {image && (
        <figure className="board-figure">
          <img src={image} alt="سلايد شرح السؤال" loading="lazy" />
        </figure>
      )}

      <div className="board">
        {rendered.map((line, index) => (
          <p className="board-line" key={index}>
            {line}
            {audioUrl && playing && index === rendered.length - 1 && <span className="caret" />}
          </p>
        ))}
      </div>

      {blocked && (
        <div className="offline-note">
          المتصفح منع تشغيل الصوت في الجلسة دي، فالسبورة بتكتب بدون صوت. دوس «▶ تشغيل» تاني وهيتشغّل.
        </div>
      )}

      {audioUrl && (
        <audio
          ref={voice}
          src={audioUrl}
          preload="auto"
          playsInline
          onTimeUpdate={(event) => {
            const el = event.currentTarget
            if (el.duration && Number.isFinite(el.duration)) setProgress(Math.min(1, el.currentTime / el.duration))
          }}
          onEnded={() => {
            setProgress(1)
            setPlaying(false)
          }}
          onError={() => {
            setPlaying(false)
            setBlocked(true)
          }}
        />
      )}
    </div>
  )
}
