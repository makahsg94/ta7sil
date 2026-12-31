import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { relativeTime } from '../lib/format'
import { EmptyState, Icon, Loading, PageHead, useToast } from '../components/ui'
import { useT } from '../i18n'

type Item = { id: string; kind: string; title: string; body?: string | null; link?: string | null; createdAt: string; read: boolean }

const KIND_ICON: Record<string, string> = { exam: 'exam', chapter: 'book', result: 'chart', rank: 'flag', system: 'bell' }
const PAGE = 20

export function NotificationsPage() {
  const { t } = useT()
  const push = useToast()
  const navigate = useNavigate()

  const [items, setItems] = useState<Item[] | null>(null)
  const [unread, setUnread] = useState(0)
  const [cursor, setCursor] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [marking, setMarking] = useState<Record<string, boolean>>({})
  const [loadingMore, setLoadingMore] = useState(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const load = useCallback(() => {
    setError('')
    return api
      .get<{ items: Item[]; unread: number; nextCursor?: string | null }>(`/notifications?limit=${PAGE}`)
      .then((res) => {
        if (!alive.current) return
        setItems(res.items)
        setUnread(res.unread)
        setCursor(res.nextCursor || null)
      })
      .catch((e: any) => {
        if (!alive.current) return
        /* الفشل مش «مفيش إشعارات»: بنسيبه فاضي بخطأ وزرار إعادة محاولة */
        setError(e?.message || t('notif.error.text'))
        setItems(null)
      })
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  /* القايمة بتتحدّث وهي مفتوحة، عشان الجرس والقايمة مايختلفوش */
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      api
        .get<{ items: Item[]; unread: number; nextCursor?: string | null }>(`/notifications?limit=${PAGE}`)
        .then((res) => {
          if (!alive.current) return
          setUnread(res.unread)
          setItems((current) => {
            if (!current) return current
            /* بنحدّث أول صفحة بس، من غير ما نضيّع اللي اتحمّل قبل كده */
            const extra = current.slice(PAGE)
            return [...res.items, ...extra]
          })
        })
        .catch(() => undefined)
    }
    const id = window.setInterval(tick, 45000)
    return () => window.clearInterval(id)
  }, [])

  const loadMore = async () => {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    try {
      const res = await api.get<{ items: Item[]; nextCursor?: string | null }>(`/notifications?limit=${PAGE}&before=${encodeURIComponent(cursor)}`)
      setItems((current) => [...(current || []), ...res.items])
      setCursor(res.nextCursor || null)
    } catch (e: any) {
      push(e?.message || t('notif.error.text'), 'error')
    } finally {
      setLoadingMore(false)
    }
  }

  const markOne = async (item: Item) => {
    if (item.read) return
    setMarking((m) => ({ ...m, [item.id]: true }))
    setItems((list) => (list ? list.map((row) => (row.id === item.id ? { ...row, read: true } : row)) : list))
    setUnread((n) => Math.max(0, n - 1))
    try {
      await api.post('/notifications/read', { ids: [item.id] })
    } catch (e: any) {
      /* رجّع الحالة زي ما كانت وبلّغ */
      setItems((list) => (list ? list.map((row) => (row.id === item.id ? { ...row, read: false } : row)) : list))
      setUnread((n) => n + 1)
      push(e?.message || t('notif.markFail'), 'error')
    } finally {
      setMarking((m) => {
        const next = { ...m }
        delete next[item.id]
        return next
      })
    }
  }

  const openItem = async (item: Item) => {
    await markOne(item)
    if (item.link) navigate(item.link)
  }

  const markAll = async () => {
    if (busy || unread === 0) return
    setBusy(true)
    const snapshot = items
    const before = unread
    setItems((list) => (list ? list.map((row) => ({ ...row, read: true })) : list))
    setUnread(0)
    try {
      await api.post('/notifications/read-all')
    } catch (e: any) {
      setItems(snapshot)
      setUnread(before)
      push(e?.message || t('notif.markAllFail'), 'error')
    } finally {
      setBusy(false)
    }
  }

  /* الترجمة لازم تتبع الحالة الحقيقية: مفيش إشعارات خالص = سطر محايد،
     فيه إشعارات وكلها مقروءة = «كل حاجة اتقريت»، وفي غير المقروء = العدد. */
  const sub = error || !items || items.length === 0
    ? t('notif.sub')
    : unread
      ? t('notif.sub.new').replace('{n}', String(unread))
      : t('notif.sub.read')

  return (
    <>
      <PageHead
        title={t('notif.title')}
        sub={sub}
        actions={
          unread > 0 ? (
            <button className="btn btn-quiet" disabled={busy} onClick={() => void markAll()}>
              {busy ? t('notif.marking') : t('notif.markAll')}
            </button>
          ) : null
        }
      />

      {!items && !error && <Loading />}

      {error && (
        <div className="panel notif-error" role="alert">
          <div className="notif-error-head">
            <Icon name="alert" />
            <span>{t('notif.error.title')}</span>
          </div>
          <p className="muted small">{t('notif.error.text')}</p>
          <button className="btn btn-sm" onClick={() => void load()}>
            {t('notif.error.retry')}
          </button>
        </div>
      )}

      {items && items.length === 0 && (
        <div className="panel">
          <EmptyState title={t('notif.empty.title')} text={t('notif.empty.text')} icon="bell" />
        </div>
      )}

      {items && items.length > 0 && (
        <div className="panel notif-list">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`notif-row ${item.read ? '' : 'unread'}`}
              disabled={!!marking[item.id]}
              aria-busy={marking[item.id] ? true : undefined}
              onClick={() => void openItem(item)}
            >
              <span className="notif-icon" aria-hidden="true">
                <Icon name={KIND_ICON[item.kind] || 'bell'} />
              </span>
              <span className="notif-body">
                <span className="notif-title">{item.title}</span>
                {item.body && <span className="notif-text">{item.body}</span>}
                <span className="notif-time">{relativeTime(item.createdAt)}</span>
              </span>
              {!item.read && (
                <span className="notif-dot" aria-hidden="true">
                  <span className="sr-only">{t('notif.unread')}</span>
                </span>
              )}
            </button>
          ))}

          {cursor && (
            <button type="button" className="btn btn-quiet btn-block notif-more" disabled={loadingMore} onClick={() => void loadMore()}>
              {loadingMore ? t('notif.loading') : t('notif.more')}
            </button>
          )}
        </div>
      )}

      <p className="panel-note" style={{ marginTop: 14 }}>
        {t('notif.footer')}{' '}
        <Link to="/dashboard" style={{ color: 'var(--accent)' }}>
          {t('notif.footer.back')}
        </Link>
      </p>
    </>
  )
}
