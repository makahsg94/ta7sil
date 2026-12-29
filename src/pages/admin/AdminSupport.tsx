import { useCallback, useEffect, useState } from 'react'
import { api, qs } from '../../lib/api'
import { formatDateTime, relativeTime } from '../../lib/format'
import { Badge, EmptyState, Icon, Loading, PageHead, useToast } from '../../components/ui'

type Thread = {
  id: string
  subject: string
  status: string
  createdAt: string
  updatedAt: string
  lastAuthor?: string | null
  unreadForAdmin: number
  studentName: string | null
  studentUsername: string | null
  lastBody?: string
  lastRole?: string
  messageCount?: number
}

type Message = { id: string; body: string; authorRole: string; authorName: string; createdAt: string }

const STATUS_LABEL: Record<string, string> = { open: 'مفتوحة', answered: 'تم الرد', closed: 'مقفولة' }
const STATUS_TONE: Record<string, '' | 'accent' | 'ok' | 'warn' | 'danger'> = { open: 'warn', answered: 'ok', closed: '' }

const FILTERS: { key: string; label: string }[] = [
  { key: '', label: 'الكل' },
  { key: 'open', label: 'مفتوحة' },
  { key: 'answered', label: 'تم الرد' },
  { key: 'closed', label: 'مقفولة' },
]

export function AdminSupportPage() {
  const [threads, setThreads] = useState<Thread[] | null>(null)
  const [counts, setCounts] = useState<any>({})
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const [thread, setThread] = useState<Thread | null>(null)
  const [messages, setMessages] = useState<Message[] | null>(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()

  const load = useCallback(() => {
    api
      .get<{ threads: Thread[]; counts: any }>(`/support/admin/threads${qs({ status: filter, q: search.trim() })}`)
      .then((res) => {
        setThreads(res.threads)
        setCounts(res.counts || {})
      })
      .catch(() => setThreads([]))
  }, [filter, search])

  useEffect(() => {
    const timer = setTimeout(load, search ? 250 : 0)
    return () => clearTimeout(timer)
  }, [load, search])

  useEffect(() => {
    if (!active) {
      setMessages(null)
      setThread(null)
      return
    }
    let alive = true
    api
      .get<{ thread: Thread; messages: Message[] }>(`/support/admin/threads/${active}`)
      .then((res) => {
        if (!alive) return
        setThread(res.thread)
        setMessages(res.messages)
        setThreads((list) => (list ? list.map((t) => (t.id === res.thread.id ? { ...t, unreadForAdmin: 0 } : t)) : list))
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

  const sendReply = async () => {
    if (!active || busy) return
    setError('')
    if (reply.trim().length < 2) return setError('اكتب الرد الأول.')
    setBusy(true)
    try {
      const res = await api.post<{ thread: Thread; messages: Message[] }>(`/support/admin/threads/${active}/reply`, { body: reply })
      setMessages(res.messages)
      setThread(res.thread)
      setReply('')
      load()
      toast('تم إرسال الرد للطالب')
    } catch (err: any) {
      setError(err?.message || 'تعذر إرسال الرد')
    } finally {
      setBusy(false)
    }
  }

  const setStatus = async (status: string) => {
    if (!active) return
    try {
      const res = await api.post<{ thread: Thread }>(`/support/admin/threads/${active}/status`, { status })
      setThread(res.thread)
      load()
      toast(status === 'closed' ? 'الرسالة اتقفلت' : 'الرسالة اتعادت مفتوحة')
    } catch (err: any) {
      setError(err?.message || 'تعذر تغيير الحالة')
    }
  }

  return (
    <>
      <PageHead
        title="المساعدة والرسائل"
        sub="كل رسائل الطلاب لفريق الدعم. أي مشرف يقدر يفتح أي رسالة ويرد عليها."
        actions={
          <div className="row" style={{ gap: 6 }}>
            <Badge tone={counts.unread ? 'warn' : ''}>{counts.unread || 0} جديدة</Badge>
            <Badge>{counts.total || 0} إجمالي</Badge>
          </div>
        }
      />

      <div className="row" style={{ gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`chip ${filter === f.key ? 'chip-on' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
        <input
          className="input grow"
          placeholder="ابحث باسم الطالب أو الموضوع…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 180, maxWidth: 320 }}
        />
      </div>

      {!threads && <Loading />}

      {threads && (
        <div className={`support-layout ${active ? 'open' : ''}`}>
          <div className="panel support-list">
            <div className="panel-head">
              <h3>الرسائل</h3>
              <span className="small muted">{threads.length}</span>
            </div>
            {threads.length === 0 ? (
              <div className="panel-body">
                <EmptyState title="مفيش رسائل" text="لما طالب يبعت رسالة للدعم هتلاقيها هنا." icon="inbox" />
              </div>
            ) : (
              <div className="rows">
                {threads.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`row-item clickable support-row ${active === t.id ? 'active' : ''}`}
                    onClick={() => {
                      setActive(t.id)
                      setReply('')
                      setError('')
                    }}
                  >
                    <span className="row-main">
                      <span className="row-title">
                        {t.unreadForAdmin ? <span className="notif-dot" /> : null}
                        {t.subject}
                      </span>
                      <span className="row-meta">
                        {t.studentName || 'طالب'}
                        {t.studentUsername ? ` · ${t.studentUsername}` : ''} — {(t.lastBody || '').slice(0, 50)}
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
                <EmptyState title="اختار رسالة" text="اختار رسالة من القائمة عشان تشوف تفاصيلها وترد على الطالب." icon="inbox" />
              </div>
            )}
            {active && !messages && <Loading label="جارٍ تحميل الرسالة…" />}
            {active && messages && (
              <>
                <div className="panel-head support-thread-head">
                  <div>
                    <h3>{thread?.subject || 'رسالة'}</h3>
                    <span className="small muted">
                      {thread ? `${thread.studentName || 'طالب'}${thread.studentUsername ? ` (${thread.studentUsername})` : ''} · ${formatDateTime(thread.createdAt)}` : ''}
                    </span>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn btn-quiet btn-sm support-back" type="button" onClick={() => setActive(null)}>
                      <Icon name="arrow" />
                      رجوع
                    </button>
                    {thread && thread.status !== 'closed' ? (
                      <button className="btn btn-quiet btn-sm" type="button" onClick={() => void setStatus('closed')}>
                        إقفال الرسالة
                      </button>
                    ) : (
                      <button className="btn btn-quiet btn-sm" type="button" onClick={() => void setStatus('open')}>
                        إعادة فتح
                      </button>
                    )}
                  </div>
                </div>
                <div className="panel-body support-chat">
                  {messages.map((m) => (
                    <div key={m.id} className={`msg ${m.authorRole === 'staff' ? 'msg-me' : 'msg-theirs'}`}>
                      <div className="msg-body">{m.body}</div>
                      <div className="msg-meta">
                        {m.authorRole === 'staff' ? `أنت (${m.authorName})` : m.authorName} · {relativeTime(m.createdAt)}
                      </div>
                    </div>
                  ))}
                  <div className="support-compose">
                    <textarea
                      className="textarea"
                      rows={3}
                      placeholder="اكتب الرد للطالب…"
                      value={reply}
                      maxLength={4000}
                      onChange={(e) => setReply(e.target.value)}
                    />
                    <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                      <button className="btn" type="button" disabled={busy} onClick={() => void sendReply()}>
                        <Icon name="arrow" />
                        إرسال الرد
                      </button>
                      <span className="small muted">الرد بيوصل للطالب كإشعار وفي صفحة المساعدة.</span>
                      {error && <span className="error-text small">{error}</span>}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
