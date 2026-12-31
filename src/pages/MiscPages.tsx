import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, qs } from '../lib/api'
import { formatDate, RESOURCE_KINDS, ROLES, relativeTime, QUESTION_TYPES } from '../lib/format'
import { useAuth } from '../lib/session'
import { preparePhoto } from '../lib/photo'
import { Badge, EmptyState, ErrorNote, Icon, Loading, PageHead, SectionHead, useToast } from '../components/ui'
import { openResource } from './Subjects'

type Resource = {
  id: string
  title: string
  kind: string
  description?: string
  source_attribution?: string
  created_at: string
  subject_name: string
  subject_id: string
  chapter_title?: string
}

export function ResourcesPage() {
  const [params, setParams] = useSearchParams()
  const push = useToast()
  const [items, setItems] = useState<Resource[] | null>(null)
  const [q, setQ] = useState(params.get('q') || '')
  const kind = params.get('kind') || ''
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<{ resources: Resource[] }>(`/resources${qs({ q: params.get('q') || '', kind })}`)
      .then((res) => setItems(res.resources))
      .catch((e) => setError(e.message))
  }, [params, kind])

  return (
    <>
      <PageHead
        title="الملخصات والملفات"
        sub="ملخصات، محاضرات، مراجعات وشيتات — مرتبة حسب الأحدث."
        actions={
          <Link className="btn btn-ghost" to="/summaries">
            <Icon name="file" />
            ملخصات المواد
          </Link>
        }
      />
      <div className="row" style={{ marginBottom: 18 }}>
        <input
          className="input"
          style={{ maxWidth: 320 }}
          placeholder="ابحث في الملفات…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setParams({ ...(kind ? { kind } : {}), ...(q ? { q } : {}) })
          }}
        />
        <button className="btn btn-ghost" onClick={() => setParams({ ...(kind ? { kind } : {}), ...(q ? { q } : {}) })}>
          بحث
        </button>
        <select className="select" style={{ maxWidth: 200 }} value={kind} onChange={(e) => setParams({ ...(e.target.value ? { kind: e.target.value } : {}), ...(params.get('q') ? { q: params.get('q')! } : {}) })}>
          <option value="">كل الأنواع</option>
          {Object.entries(RESOURCE_KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="error-text">{error}</div>}
      {!items && !error && <Loading />}
      {items && !items.length && (
        <div className="panel">
          <EmptyState title="مفيش ملفات" text="أول ما تُضاف ملخصات من لوحة الإدارة هتظهر هنا، ويمكن البحث فيها بالنوع أو بالاسم." icon="file" />
        </div>
      )}
      {items && items.length > 0 && (
        <div className="rows">
          {items.map((resource) => (
            <button
              key={resource.id}
              className="row-item clickable"
              style={{ background: 'none', border: 0, borderTop: '1px solid var(--line)', textAlign: 'inherit', cursor: 'pointer', width: '100%', font: 'inherit', color: 'inherit' }}
              onClick={() => openResource(resource.id, push)}
            >
              <span className="row-main">
                <span className="row-title">
                  {resource.title}
                  <Badge>{RESOURCE_KINDS[resource.kind] || 'ملف'}</Badge>
                </span>
                <span className="row-meta">
                  <Link to={`/subjects/${resource.subject_id}`} className="muted">{resource.subject_name}</Link>
                  {resource.chapter_title && <span>{resource.chapter_title}</span>}
                  {resource.source_attribution && <span>المصدر: {resource.source_attribution}</span>}
                </span>
              </span>
              <span className="row-side">
                <span>{relativeTime(resource.created_at)}</span>
                <Icon name="download" />
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  )
}

type SearchResults = {
  query: string
  subjects: { id: string; name: string; description?: string }[]
  resources: { id: string; title: string; kind: string; subject_name: string; subject_id: string }[]
  chapters: { id: string; title: string; subject_name: string; subject_id: string }[]
  exams: { id: string; title: string; subject_name: string; subject_id: string }[]
  questions: { id: string; text: string; type: string; subject_name: string; subject_id: string }[]
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const push = useToast()
  const q = params.get('q') || ''
  const [input, setInput] = useState(q)
  const [data, setData] = useState<SearchResults | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setInput(q)
    if (q.trim().length < 2) {
      setData(null)
      return
    }
    setBusy(true)
    api
      .get<SearchResults>(`/search${qs({ q })}`)
      .then(setData)
      .finally(() => setBusy(false))
  }, [q])

  const total = data ? data.subjects.length + data.resources.length + data.chapters.length + data.exams.length + data.questions.length : 0

  return (
    <>
      <PageHead title="بحث" sub="ابحث في المواد والفصول والملفات والامتحانات وبنك الأسئلة." />
      <form
        className="row"
        style={{ marginBottom: 22 }}
        onSubmit={(e) => {
          e.preventDefault()
          navigate(`/search${qs({ q: input.trim() })}`)
        }}
      >
        <input className="input grow" placeholder="اكتب كلمتين على الأقل…" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn" type="submit">بحث</button>
      </form>

      {busy && <Loading label="جارٍ البحث…" />}
      {!busy && q.trim().length < 2 && (
        <div className="panel">
          <EmptyState title="اكتب كلمتين على الأقل" text="البحث بيغطي المواد والفصول والملفات والامتحانات وأسئلة البنك." icon="search" />
        </div>
      )}
      {!busy && q.length >= 2 && data && total === 0 && (
        <div className="panel">
          <EmptyState title="لا نتائج" text={`مفيش حاجة مطابقة لـ «${q}». جرّب كلمة أقصر أو مختلفة.`} icon="search" />
        </div>
      )}

      {data && data.subjects.length > 0 && (
        <div className="section">
          <SectionHead title="المواد" meta={data.subjects.length} />
          <div className="rows">
            {data.subjects.map((s) => (
              <Link key={s.id} to={`/subjects/${s.id}`} className="row-item">
                <span className="row-main">
                  <span className="row-title">{s.name}</span>
                  {s.description && <span className="row-meta"><span>{s.description.slice(0, 120)}</span></span>}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {data && data.chapters.length > 0 && (
        <div className="section">
          <SectionHead title="الفصول" meta={data.chapters.length} />
          <div className="rows">
            {data.chapters.map((c) => (
              <Link key={c.id} to={`/subjects/${c.subject_id}`} className="row-item">
                <span className="row-main">
                  <span className="row-title">{c.title}</span>
                  <span className="row-meta"><span>{c.subject_name}</span></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {data && data.resources.length > 0 && (
        <div className="section">
          <SectionHead title="الملفات" meta={data.resources.length} />
          <div className="rows">
            {data.resources.map((r) => (
              <button
                key={r.id}
                className="row-item clickable"
                style={{ background: 'none', border: 0, borderTop: '1px solid var(--line)', textAlign: 'inherit', cursor: 'pointer', width: '100%', font: 'inherit', color: 'inherit' }}
                onClick={() => openResource(r.id, push)}
              >
                <span className="row-main">
                  <span className="row-title">{r.title} <Badge>{RESOURCE_KINDS[r.kind] || 'ملف'}</Badge></span>
                  <span className="row-meta"><span>{r.subject_name}</span></span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {data && data.exams.length > 0 && (
        <div className="section">
          <SectionHead title="الامتحانات" meta={data.exams.length} />
          <div className="rows">
            {data.exams.map((e) => (
              <Link key={e.id} to={`/exams/${e.id}`} className="row-item">
                <span className="row-main">
                  <span className="row-title">{e.title}</span>
                  <span className="row-meta"><span>{e.subject_name}</span></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {data && data.questions.length > 0 && (
        <div className="section">
          <SectionHead title="أسئلة في البنك" meta={data.questions.length} />
          <div className="rows">
            {data.questions.map((item) => (
              <Link key={item.id} to={`/subjects/${item.subject_id}`} className="row-item">
                <span className="row-main">
                  <span className="row-title" style={{ fontWeight: 400 }}>{item.text}</span>
                  <span className="row-meta">
                    <span>{QUESTION_TYPES[item.type] || 'سؤال'}</span>
                    <span>{item.subject_name}</span>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

export function ProfilePage() {
  const { user, setUser, refresh } = useAuth()
  const push = useToast()
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [username, setUsername] = useState(user?.username || '')
  const [hideBoard, setHideBoard] = useState(!!user?.hideFromLeaderboard)
  const [saved, setSaved] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [pwError, setPwError] = useState('')
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoStep, setPhotoStep] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)
  const initial = (user?.name || '؟').trim().slice(0, 1)

  const pickPhoto = async (file?: File | null) => {
    if (!file) return
    setPhotoBusy(true)
    setPhotoStep('جارٍ تجهيز الصورة…')
    try {
      const prepared = await preparePhoto(file)
      setPhotoStep('جارٍ رفع الصورة…')
      await api.post('/profile/photo', { dataUrl: prepared.dataUrl, thumbDataUrl: prepared.thumbDataUrl })
      await refresh()
      push('تم تحديث صورتك')
    } catch (err: any) {
      push(err?.message || 'تعذر رفع الصورة، جرّب صورة تانية', 'error')
    } finally {
      setPhotoBusy(false)
      setPhotoStep('')
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removePhoto = async () => {
    setPhotoBusy(true)
    try {
      await api.del('/profile/photo')
      await refresh()
      push('تم مسح الصورة')
    } catch (err: any) {
      push(err.message || 'تعذر مسح الصورة', 'error')
    } finally {
      setPhotoBusy(false)
    }
  }

  return (
    <>
      <PageHead title="حسابي" sub="بياناتك الشخصية وإعدادات الأمان." />
      <div className="split">
        <div>
          <SectionHead title="البيانات الشخصية" />
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault()
              setSaved('')
              try {
                await api.patch('/profile', { name, phone, username, hideFromLeaderboard: hideBoard })
                await refresh()
                setSaved('تم حفظ البيانات')
                push('تم حفظ البيانات')
              } catch (err: any) {
                push(err.message, 'error')
              }
            }}
          >
            <div className="photo-row">
              <span className="avatar avatar-xl">
                {user?.photo ? <img src={user.photo} alt="صورتك" /> : initial}
              </span>
              <div className="photo-actions">
                <div className="photo-title">صورتك الشخصية</div>
                <div className="hint" style={{ marginBottom: 8 }}>
                  بتظهر في حسابك وفي قائمة المتصدرين جنب اسمك. هنصغّرها ونقصّها مربعة تلقائيًا.
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <button type="button" className="btn btn-quiet btn-sm" disabled={photoBusy} onClick={() => fileRef.current?.click()}>
                    {photoBusy ? photoStep || 'جارٍ الرفع…' : user?.photo ? 'تغيير الصورة' : 'ارفع صورة'}
                  </button>
                  {user?.photo && (
                    <button type="button" className="btn btn-quiet btn-sm" disabled={photoBusy} onClick={removePhoto}>
                      مسح
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="photo-input"
                  onChange={(e) => void pickPhoto(e.target.files?.[0])}
                />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="pname">الاسم</label>
              <input id="pname" className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pphone">رقم الهاتف</label>
              <input id="pphone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="اختياري" />
            </div>
            <div className="field">
              <label className="label">اسم المستخدم</label>
              <input className="input" style={{ direction: 'ltr' }} value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} maxLength={20} />
              <span className="hint">3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو . — وهو اللي تدخل بيه.</span>
            </div>
            <label className="checkline" style={{ marginBottom: 14 }}>
              <input type="checkbox" checked={hideBoard} onChange={(e) => setHideBoard(e.target.checked)} />
              إخفاء اسمي من قائمة المتصدرين
            </label>
            <div className="row">
              <button className="btn" type="submit">حفظ</button>
              {saved && <span className="small muted">{saved}</span>}
            </div>
          </form>

          <div className="section">
            <SectionHead title="كلمة المرور" />
            <form
              className="panel"
              onSubmit={async (e) => {
                e.preventDefault()
                setPwError('')
                setBusy(true)
                try {
                  await api.post('/profile/password', { current, next })
                  setCurrent('')
                  setNext('')
                  setUser(null)
                  push('تم تغيير كلمة المرور. سجّل الدخول من جديد.')
                } catch (err: any) {
                  setPwError(err.message)
                } finally {
                  setBusy(false)
                }
              }}
            >
              <ErrorNote>{pwError}</ErrorNote>
              <div className="field">
                <label className="label" htmlFor="cur">كلمة المرور الحالية</label>
                <input id="cur" className="input" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label" htmlFor="nxt">كلمة المرور الجديدة</label>
                <input id="nxt" className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} />
                <span className="hint">8 أحرف على الأقل. تغيير كلمة المرور ينهي كل الجلسات المفتوحة.</span>
              </div>
              <button className="btn" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'تغيير كلمة المرور'}</button>
            </form>
          </div>
        </div>
        <aside>
          <div className="panel">
            <div className="eyebrow" style={{ marginBottom: 10 }}>الحساب</div>
            <dl className="kv">
              <dt>الاسم</dt>
              <dd>{user?.name}</dd>
              <dt>الدور</dt>
              <dd>{ROLES[user?.role || 'student'] || 'طالب'}</dd>
              <dt>اسم المستخدم</dt>
              <dd style={{ direction: 'ltr', textAlign: 'right' }}>{user?.username}</dd>
            </dl>
          </div>
        </aside>
      </div>
    </>
  )
}
