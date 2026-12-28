import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead, useToast } from '../components/ui'
import { useAuth } from '../lib/session'

type RoomRow = { id: string; code: string; name: string; capacity: number; owner_id: string; subject_name?: string; active: number }
type Member = { id: string; name: string; username: string; joinedAt: string }
type Message = { id: string; userId: string; name: string; body: string; at: string }
type RoomState = {
  room: {
    id: string
    code: string
    name: string
    capacity: number
    ownerId: string
    subject: { id: string; name: string } | null
    chapter: { id: string; title: string } | null
    timer: { phase: string; endsAt: number | null; remaining: number | null }
    createdAt: string
  }
  members: Member[]
  messages: Message[]
  serverNow: number
  me: string
}

const WORK_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60

function mmss(total: number) {
  const safe = Math.max(0, Math.round(total))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function phaseLabel(phase: string) {
  if (phase === 'work') return 'وقت الشغل'
  if (phase === 'break') return 'بريك'
  if (phase === 'paused') return 'متوقف مؤقتًا'
  return 'المؤقت واقف'
}

export function RoomsPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const push = useToast()
  const [rooms, setRooms] = useState<RoomRow[] | null>(null)
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([])
  const [name, setName] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [capacity, setCapacity] = useState(8)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => {
    api
      .get<{ rooms: RoomRow[] }>('/rooms')
      .then((res) => setRooms(res.rooms))
      .catch(() => setRooms([]))
  }

  useEffect(() => {
    load()
    api
      .get<{ subjects: { id: string; name: string }[] }>('/subjects')
      .then((res) => setSubjects(res.subjects))
      .catch(() => setSubjects([]))
  }, [])

  useEffect(() => {
    const fromLink = (params.get('code') || '').toUpperCase()
    if (fromLink) setCode(fromLink)
  }, [params])

  const create = async () => {
    if (!name.trim()) {
      push('اكتب اسم الغرفة', 'error')
      return
    }
    setBusy(true)
    try {
      const res = await api.post<{ id: string }>('/rooms', { name: name.trim(), subject_id: subjectId || null, capacity })
      navigate(`/rooms/${res.id}`)
    } catch (e: any) {
      push(e.message || 'مقدرتش أفتح الغرفة', 'error')
    } finally {
      setBusy(false)
    }
  }

  const join = async () => {
    const value = code.trim().toUpperCase()
    if (!value) {
      push('اكتب كود الغرفة', 'error')
      return
    }
    setBusy(true)
    try {
      const res = await api.post<{ id: string }>('/rooms/join', { code: value })
      navigate(`/rooms/${res.id}`)
    } catch (e: any) {
      push(e.message || 'مقدرتش أدخل الغرفة', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHead title="غرف الدراسة" sub="اوضح مع أصحابك في نفس الوقت: شات، مؤقت شغل وبريك، ونفس المحاضرة على كل الأجهزة." />

      <div className="room-grid">
        <div className="panel room-card">
          <SectionHead title="افتح غرفة" />
          <label className="label">اسم الغرفة</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: مراجعة القانون قبل الامتحان" maxLength={60} />
          <div className="row" style={{ gap: 10, marginTop: 12 }}>
            <div style={{ flex: 1 }}>
              <label className="label">المادة</label>
              <select className="select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">من غير مادة</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ width: 110 }}>
              <label className="label">العدد</label>
              <input className="input" type="number" min={2} max={20} value={capacity} onChange={(e) => setCapacity(Number(e.target.value) || 8)} />
            </div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 14, width: '100%' }} onClick={create} disabled={busy}>
            <Icon name="users" />
            افتح الغرفة
          </button>
        </div>

        <div className="panel room-card">
          <SectionHead title="ادخل بكود" />
          <label className="label">كود الغرفة</label>
          <input
            className="input room-code-input"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABC123"
            maxLength={8}
            dir="ltr"
          />
          <button className="btn" style={{ marginTop: 14, width: '100%' }} onClick={join} disabled={busy}>
            <Icon name="arrow" />
            ادخل الغرفة
          </button>
          <p className="small muted" style={{ marginTop: 10, lineHeight: 1.8 }}>
            الكود بيوصلك من صاحب الغرفة، أو من لينك المشاركة اللي بيبعته.
          </p>
        </div>
      </div>

      <SectionHead title="غرفك" meta={rooms ? `${rooms.length}` : undefined} />
      {!rooms && <Loading />}
      {rooms && rooms.length === 0 && (
        <div className="panel">
          <EmptyState title="مفيش غرف مفتوحة" text="افتح غرفة أو ادخل بكود، والغرفة بتتقفل لوحدها لما آخر واحد يخرج." icon="users" />
        </div>
      )}
      {rooms && rooms.length > 0 && (
        <div className="rows">
          {rooms.map((room) => (
            <Link key={room.id} to={`/rooms/${room.id}`} className="row-item room-row">
              <span className="row-main">
                <span className="row-title">
                  {room.name}
                  <Badge tone="accent">{room.active} موجود</Badge>
                </span>
                <span className="row-meta">
                  {room.subject_name && <span>{room.subject_name}</span>}
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {room.code}
                  </span>
                </span>
              </span>
              <span className="row-side">
                <Icon name="arrow" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export function RoomPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const push = useToast()
  const { user } = useAuth()
  const [state, setState] = useState<RoomState | null>(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [tick, setTick] = useState(0)
  const [chapters, setChapters] = useState<{ id: string; title: string }[]>([])
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  const lastPhase = useRef<string>('')
  const lastChapter = useRef<string>('')
  const seenChapter = useRef(false)
  const chatRef = useRef<HTMLDivElement | null>(null)
  const offset = useRef(0)

  const isOwner = !!state && !!user && state.room.ownerId === user.id

  useEffect(() => {
    if (!id) return
    let alive = true
    const poll = async () => {
      try {
        const res = await api.get<RoomState>(`/rooms/${id}`)
        if (!alive) return
        offset.current = res.serverNow - Date.now()
        setState(res)
        setError('')
      } catch (e: any) {
        if (!alive) return
        setError(e.message || 'الغرفة اتقفلت')
      }
    }
    poll()
    const handle = setInterval(poll, 2000)
    return () => {
      alive = false
      clearInterval(handle)
    }
  }, [id])

  useEffect(() => {
    const handle = setInterval(() => setTick((value) => value + 1), 1000)
    return () => clearInterval(handle)
  }, [])

  useEffect(() => {
    if (!state) return
    const phase = state.room.timer.phase
    const before = lastPhase.current
    if (before && before !== phase) {
      if (phase === 'break' && before === 'work') setNotice('خلص وقت الشغل — خد بريك 5 دقايق')
      else if (phase === 'work' && before === 'break') setNotice('خلص البريك — نرجع نشتغل 25 دقيقة')
      else if (phase === 'paused' && (before === 'work' || before === 'break')) setNotice('صاحب الغرفة وقف المؤقت')
      else if (phase === 'idle' && before !== 'idle') setNotice('صاحب الغرفة صفّر المؤقت')
    }
    lastPhase.current = phase
  }, [state])

  useEffect(() => {
    if (!state) return
    const chapterId = state.room.chapter?.id || ''
    if (!seenChapter.current) {
      seenChapter.current = true
      lastChapter.current = chapterId
      return
    }
    if (chapterId && chapterId !== lastChapter.current && !isOwner) {
      navigate(`/chapters/${chapterId}/board?room=${state.room.id}`)
    }
    lastChapter.current = chapterId
  }, [state, isOwner, navigate])

  useEffect(() => {
    const node = chatRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [state?.messages.length])

  useEffect(() => {
    if (!state?.room.subject?.id) return
    api
      .get<{ chapters: { id: string; title: string }[] }>(`/subjects/${state.room.subject.id}`)
      .then((res) => setChapters(res.chapters || []))
      .catch(() => setChapters([]))
  }, [state?.room.subject?.id])

  const remaining = useMemo(() => {
    if (!state) return 0
    const timer = state.room.timer
    if (timer.phase === 'paused') return Math.round((timer.remaining || 0) / 1000)
    if (!timer.endsAt) return 0
    return Math.max(0, Math.round((timer.endsAt - (Date.now() + offset.current)) / 1000))
  }, [state, tick])

  if (error) {
    return (
      <div className="panel">
        <EmptyState
          title="الغرفة دي مقفولة"
          text="الغرف بتتقفل لوحدها لما آخر واحد يخرج."
          icon="users"
          action={
            <Link className="btn" to="/rooms">
              كل الغرف
            </Link>
          }
        />
      </div>
    )
  }
  if (!state) return <Loading label="جارٍ فتح الغرفة…" />

  const shareLink = `${location.origin}/rooms?code=${state.room.code}`
  const total = state.room.timer.phase === 'break' ? BREAK_SECONDS : WORK_SECONDS
  const percent = Math.min(100, Math.max(0, Math.round(((total - remaining) / total) * 100)))

  const send = async () => {
    const body = text.trim()
    if (!body) return
    setText('')
    try {
      await api.post(`/rooms/${state.room.id}/messages`, { body })
    } catch (e: any) {
      push(e.message || 'الرسالة مبعتتش', 'error')
    }
  }

  const timerAction = async (action: string) => {
    try {
      await api.post(`/rooms/${state.room.id}/timer`, { action })
    } catch (e: any) {
      push(e.message || 'مقدرتش أتحكم في المؤقت', 'error')
    }
  }

  const openLecture = async (chapterId: string) => {
    try {
      await api.post(`/rooms/${state.room.id}/lecture`, { chapter_id: chapterId || null })
      if (chapterId) navigate(`/chapters/${chapterId}/board?room=${state.room.id}`)
    } catch (e: any) {
      push(e.message || 'مقدرتش أفتح المحاضرة', 'error')
    }
  }

  const leave = async () => {
    try {
      await api.post(`/rooms/${state.room.id}/leave`, {})
    } catch {
      /* leaving a closed room is fine */
    }
    navigate('/rooms')
  }

  return (
    <>
      <PageHead
        title={state.room.name}
        sub={[state.room.subject?.name, `${state.members.length} من ${state.room.capacity}`, 'الغرفة بتتقفل لوحدها لما آخر واحد يخرج'].filter(Boolean).join(' · ')}
        actions={
          <>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(shareLink)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 2000)
                } catch {
                  push(shareLink, 'ok')
                }
              }}
            >
              <Icon name="file" />
              {copied ? 'اتنسخ اللينك' : 'انسخ لينك المشاركة'}
            </button>
            <button type="button" className="btn btn-quiet" onClick={leave}>
              اخرج من الغرفة
            </button>
          </>
        }
      />

      <div className="room-code-strip">
        <span className="small muted">كود الغرفة</span>
        <strong dir="ltr" className="room-code">
          {state.room.code}
        </strong>
      </div>

      {notice && (
        <div className="room-notice" role="status">
          {notice}
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setNotice('')}>
            تمام
          </button>
        </div>
      )}

      <div className="room-layout">
        <section className="panel room-timer">
          <SectionHead title="مؤقت الدراسة" meta={phaseLabel(state.room.timer.phase)} />
          <div className={`room-clock room-clock-${state.room.timer.phase}`}>
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {mmss(remaining)}
            </span>
          </div>
          <div className="room-progress">
            <span style={{ width: `${percent}%` }} />
          </div>
          {isOwner ? (
            <div className="row" style={{ gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => timerAction('start')}>
                {state.room.timer.phase === 'paused' ? 'كمّل' : 'ابدأ 25 دقيقة'}
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => timerAction('pause')}>
                وقف
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => timerAction('reset')}>
                صفّر
              </button>
            </div>
          ) : (
            <p className="small muted" style={{ marginTop: 12, lineHeight: 1.8 }}>
              صاحب الغرفة هو اللي بيبدأ ويوقف المؤقت، وكلنا بنشوف نفس العد.
            </p>
          )}

          <div className="room-lecture">
            <SectionHead title="المحاضرة المشتركة" />
            {state.room.chapter ? (
              <div className="room-lecture-card">
                <span>{state.room.chapter.title}</span>
                <Link className="btn btn-sm" to={`/chapters/${state.room.chapter.id}/board?room=${state.room.id}`}>
                  <Icon name="book" />
                  افتح السبورة
                </Link>
              </div>
            ) : (
              <p className="small muted">مفيش محاضرة مشتركة لحد الآن.</p>
            )}
            {isOwner && (
              <select className="select" style={{ marginTop: 10 }} value={state.room.chapter?.id || ''} onChange={(e) => openLecture(e.target.value)}>
                <option value="">اختار محاضرة تفتحها للكل…</option>
                {chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        <section className="panel room-chat">
          <SectionHead title="الموجودين" meta={`${state.members.length}`} />
          <div className="room-members">
            {state.members.map((member) => (
              <span key={member.id} className="room-member">
                <span className="room-avatar">{member.name.slice(0, 1)}</span>
                {member.name}
                {member.id === state.room.ownerId && <Badge tone="accent">صاحب الغرفة</Badge>}
                {isOwner && member.id !== state.room.ownerId && (
                  <button
                    type="button"
                    className="room-kick"
                    title="شيله من الغرفة"
                    onClick={async () => {
                      try {
                        await api.post(`/rooms/${state.room.id}/kick`, { user_id: member.id })
                      } catch (e: any) {
                        push(e.message || 'مقدرتش أشيله', 'error')
                      }
                    }}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>

          <SectionHead title="الشات" meta={`${state.messages.length}`} />
          <div className="room-messages" ref={chatRef}>
            {state.messages.length === 0 && <p className="small muted">مفيش رسائل لسه. ابدأ الكلام.</p>}
            {state.messages.map((message) => (
              <div key={message.id} className={`room-message ${message.userId === state.me ? 'mine' : ''}`}>
                <span className="room-message-name">{message.name}</span>
                <span className="room-message-body">{message.body}</span>
              </div>
            ))}
          </div>
          <form
            className="room-compose"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالة…" maxLength={600} />
            <button className="btn btn-primary" type="submit" disabled={!text.trim()}>
              ابعت
            </button>
          </form>
        </section>
      </div>
    </>
  )
}
