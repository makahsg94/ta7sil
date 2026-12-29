import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { relativeTime } from '../lib/format'
import { EmptyState, Icon, Loading, PageHead } from '../components/ui'

type Item = { id: string; kind: string; title: string; body?: string | null; link?: string | null; createdAt: string; read: boolean }

const KIND_ICON: Record<string, string> = { exam: 'exam', chapter: 'book', result: 'chart', rank: 'flag', system: 'flag' }

export function NotificationsPage() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [unread, setUnread] = useState(0)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  const load = () => {
    api
      .get<{ items: Item[]; unread: number }>('/notifications')
      .then((res) => {
        setItems(res.items)
        setUnread(res.unread)
      })
      .catch(() => setItems([]))
  }

  useEffect(load, [])

  const openItem = async (item: Item) => {
    if (!item.read) {
      try {
        await api.post('/notifications/read', { ids: [item.id] })
        setUnread((n) => Math.max(0, n - 1))
        setItems((list) => (list ? list.map((row) => (row.id === item.id ? { ...row, read: true } : row)) : list))
      } catch {
        /* ignore */
      }
    }
    if (item.link) navigate(item.link)
  }

  return (
    <>
      <PageHead
        title="الإشعارات"
        sub={unread ? `${unread} إشعار جديد` : 'كل حاجة اتقريت'}
        actions={
          unread > 0 ? (
            <button
              className="btn btn-quiet"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  await api.post('/notifications/read-all')
                  load()
                } finally {
                  setBusy(false)
                }
              }}
            >
              علّم الكل كمقروء
            </button>
          ) : null
        }
      />

      {!items && <Loading />}
      {items && items.length === 0 && (
        <div className="panel">
          <EmptyState title="مفيش إشعارات" text="لما ينزل امتحان أو محاضرة أو نتيجتك تظهر، هتلاقيها هنا." icon="flag" />
        </div>
      )}
      {items && items.length > 0 && (
        <div className="panel notif-list">
          {items.map((item) => (
            <button key={item.id} className={`notif-row ${item.read ? '' : 'unread'}`} onClick={() => void openItem(item)}>
              <span className="notif-icon">
                <Icon name={KIND_ICON[item.kind] || 'flag'} />
              </span>
              <span className="notif-body">
                <span className="notif-title">{item.title}</span>
                {item.body && <span className="notif-text">{item.body}</span>}
                <span className="notif-time">{relativeTime(item.createdAt)}</span>
              </span>
              {!item.read && <span className="notif-dot" />}
            </button>
          ))}
        </div>
      )}

      <p className="panel-note" style={{ marginTop: 14 }}>
        بتلاقي هنا كل جديد على المنصة. <Link to="/dashboard" style={{ color: 'var(--accent)' }}>رجوع للرئيسية</Link>
      </p>
    </>
  )
}
