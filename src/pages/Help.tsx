import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { relativeTime } from '../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, useToast } from '../components/ui'

type Thread = {
  id: string
  subject: string
  status: string
  createdAt: string
  updatedAt: string
  lastAuthor?: string | null
  unreadForStudent: number
  lastBody?: string
  lastRole?: string
  messageCount?: number
}

type Message = { id: string; body: string; authorRole: string; authorName: string; createdAt: string }

const STATUS_LABEL: Record<string, string> = { open: 'مفتوحة', answered: 'تم الرد', closed: 'مقفولة' }
const STATUS_TONE: Record<string, '' | 'accent' | 'ok' | 'warn' | 'danger'> = { open: 'warn', answered: 'ok', closed: '' }

export function HelpPage() {
  const [params, setParams] = useSearchParams()
  const [threads, setThreads] = useState<Thread[] | null>(null)
  const [active, setActive] = useState<string | null>(params.get('thread'))
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [thread, setThread] = useState<Thread | null>(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [composing, setComposing] = useState(false)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const loadList = () => {
    api
      .get<{ threads: Thread[] }>('/support/threads')
      .then((res) => setThreads(res.threads))
      .catch(() => setThreads([]))
  }

  useEffect(loadList, [])

  useEffect(() => {
    if (!active) {
      setMessages(null)
      setThread(null)
      return
    }
    let alive = true
    api
      .get<{ thread: Thread; messages: Message[] }>(`/support/threads/${active}`)
      .then((res) => {
        if (!alive) return
        setThread(res.thread)
        setMessages(res.messages)
        setThreads((list) => (list ? list.map((t) => (t.id === res.thread.id ? { ...t, unreadForStudent: 0 } : t)) : list))
      })
      .catch(() => {
        if (alive) {
          setMessages([])
          setThread(null)
        }
      })
    return () => {
      alive = false
    }
  }, [active])

  const openThread = (id: string) => {
    setActive(id)
    setParams(id ? { thread: id } : {})
    setReply('')
    setError('')
  }

  const sendNew = async () => {
    if (busy) return
    setError('')
    if (subject.trim().length < 3) return setError('اكتب موضوع قصير للرسالة.')
    if (body.trim().length < 2) return setError('اكتب رسالتك الأول.')
    setBusy(true)
    try {
      const res = await api.post<{ thread: Thread; messages: Message[] }>('/support/threads', { subject, body })
      setComposing(false)
      setSubject('')
      setBody('')
      loadList()
      openThread(res.thread.id)
      toast('وصلت رسالتك لفريق الدعم')
    } catch (err: any) {
      setError(err?.message || 'تعذر إرسال الرسالة')
    } finally {
      setBusy(false)
    }
  }

  const sendReply = async () => {
    if (!active || busy) return
    setError('')
    if (reply.trim().length < 2) return setError('اكتب ردك الأول.')
    setBusy(true)
    try {
      const res = await api.post<{ messages: Message[] }>(`/support/threads/${active}/messages`, { body: reply })
      setMessages(res.messages)
      setReply('')
      loadList()
    } catch (err: any) {
      setError(err?.message || 'تعذر إرسال الرد')
    } finally {
      setBusy(false)
    }
  }

  const unread = (threads || []).filter((t) => t.unreadForStudent).length

  return (
    <>
      <PageHead
        title="المساعدة"
        sub={unread ? `${unread} رسالة فيها رد جديد` : 'كلّمه مع فريق الدعم — الرد بيوصلك هنا'}
        actions={
          <button
            className="btn"
            type="button"
            onClick={() => {
              setComposing((v) => !v)
              setError('')
            }}
          >
            <Icon name={composing ? 'x' : 'plus'} />
            {composing ? 'إلغاء' : 'رسالة جديدة'}
          </button>
        }
      />

      {composing && (
        <div className="panel" style={{ marginBottom: 14 }}>
          <div className="panel-head">
            <h3>رسالة جديدة لفريق الدعم</h3>
          </div>
          <div className="panel-body stack" style={{ gap: 10 }}>
            <div className="field">
              <label className="label" htmlFor="s-subject">الموضوع</label>
              <input
                id="s-subject"
                className="input"
                placeholder="مثال: مشكلة في فتح امتحان"
                value={subject}
                maxLength={120}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="s-body">الرسالة</label>
              <textarea
                id="s-body"
                className="textarea"
                rows={4}
                placeholder="اكتب تفاصيل المشكلة أو السؤال…"
                value={body}
                maxLength={4000}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>
            {error && <p className="error-text small">{error}</p>}
            <div className="row" style={{ gap: 8 }}>
              <button className="btn" type="button" disabled={busy} onClick={() => void sendNew()}>
                إرسال
              </button>
              <span className="small muted">مفيش إيميل — كل حاجة هنا جوه المنصة.</span>
            </div>
          </div>
        </div>
      )}

      {!threads && <Loading />}

      {threads && (
        <div className={`support-layout ${active ? 'open' : ''}`}>
          <div className="panel support-list">
            <div className="panel-head">
              <h3>رسائلي</h3>
              <span className="small muted">{threads.length}</span>
            </div>
            {threads.length === 0 ? (
              <div className="panel-body">
                <EmptyState
                  title="مفيش رسائل لسه"
                  text="لو في حاجة مش شغالة أو محتاج مساعدة، ابعت رسالة لفريق الدعم وهنرد عليك هنا."
                  icon="inbox"
                />
              </div>
            ) : (
              <div className="rows">
                {threads.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`row-item clickable support-row ${active === t.id ? 'active' : ''}`}
                    onClick={() => openThread(t.id)}
                  >
                    <span className="row-main">
                      <span className="row-title">
                        {t.unreadForStudent ? <span className="notif-dot" /> : null}
                        {t.subject}
                      </span>
                      <span className="row-meta">
                        {t.lastRole === 'staff' ? 'فريق الدعم: ' : ''}
                        {(t.lastBody || '').slice(0, 60)}
                      </span>
                    </span>
                    <span className="row-side">
                      <Badge tone={STATUS_TONE[t.status] || ''}>{STATUS_LABEL[t.status] || t.status}</Badge>
                      <span className="small muted">{relativeTime(t.updatedAt)}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="panel support-thread">
            {!active && (
              <div className="panel-body">
                <EmptyState title="اختار رسالة" text="اختار رسالة من القائمة، أو ابدأ رسالة جديدة لفريق الدعم." icon="inbox" />
              </div>
            )}
            {active && !messages && <Loading label="جارٍ تحميل الرسالة…" />}
            {active && messages && (
              <>
                <div className="panel-head support-thread-head">
                  <div>
                    <h3>{thread?.subject || 'رسالة'}</h3>
                    <span className="small muted">
                      {thread ? `${STATUS_LABEL[thread.status] || thread.status} · بدأت ${relativeTime(thread.createdAt)}` : ''}
                    </span>
                  </div>
                  <button className="btn btn-quiet btn-sm support-back" type="button" onClick={() => openThread('')}>
                    <Icon name="arrow" />
                    رجوع
                  </button>
                </div>
                <div className="panel-body support-chat">
                  {messages.map((m) => (
                    <div key={m.id} className={`msg ${m.authorRole === 'staff' ? 'msg-staff' : 'msg-me'}`}>
                      <div className="msg-body">{m.body}</div>
                      <div className="msg-meta">
                        {m.authorRole === 'staff' ? `فريق الدعم · ${m.authorName}` : 'أنت'} · {relativeTime(m.createdAt)}
                      </div>
                    </div>
                  ))}
                  {thread?.status === 'closed' ? (
                    <p className="panel-note">الرسالة دي مقفولة. لو محتاج حاجة تانية ابدأ رسالة جديدة.</p>
                  ) : (
                    <div className="support-compose">
                      <textarea
                        className="textarea"
                        rows={3}
                        placeholder="اكتب ردك…"
                        value={reply}
                        maxLength={4000}
                        onChange={(e) => setReply(e.target.value)}
                      />
                      <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                        <button className="btn" type="button" disabled={busy} onClick={() => void sendReply()}>
                          <Icon name="arrow" />
                          إرسال
                        </button>
                        {error && <span className="error-text small">{error}</span>}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
