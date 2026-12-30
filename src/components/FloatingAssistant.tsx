import { useEffect, useState } from 'react'
import { useScrollTuck } from '../lib/useScrollTuck'
import { Icon } from './ui'
import { LectureAssistant } from './LectureAssistant'

/** المساعد العائم — زر ثابت في الركن بيفتح لوحة فوق المحتوى وبيقفل،
    عشان ماخدش مساحة من عمود القراية. نفس المكوّن بيخدم المحاضرة
    واستوديو الملفات لما الصفحة دي تتولد. */
export function FloatingAssistant({
  chapterId,
  content,
  label = 'المساعد',
  hint = 'اسأل عن أي جزء في المحاضرة',
}: {
  chapterId: string
  content: string
  label?: string
  hint?: string
}) {
  const [open, setOpen] = useState(false)
  const tucked = useScrollTuck()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        className={`fa-fab ${open ? 'is-open' : ''} ${tucked && !open ? 'is-tucked' : ''}`}
        aria-expanded={open}
        aria-controls="fa-panel"
        aria-label={label}
        title={label}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="target" />
        <span className="sr-only">{label}</span>
      </button>

      {open && <div className="fa-scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div id="fa-panel" className={`fa-panel ${open ? 'is-open' : ''}`} role="dialog" aria-label="مساعد المحاضرة" aria-hidden={!open}>
        <div className="fa-head">
          <span className="fa-title">{hint}</span>
          <button type="button" className="fa-close" onClick={() => setOpen(false)} aria-label="إغلاق">
            <Icon name="x" />
          </button>
        </div>
        <div className="fa-body">{open && <LectureAssistant chapterId={chapterId} content={content} />}</div>
      </div>
    </>
  )
}
