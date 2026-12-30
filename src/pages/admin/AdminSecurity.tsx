import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { PERMISSION_LABELS, isOwner, useAuth } from '../../lib/session'
import { Badge, EmptyState, Icon, Loading, Modal, PageHead, SectionHead, useToast } from '../../components/ui'

type Supervisor = {
  id: string
  username: string
  name: string
  status: string
  permissions: string[]
  created_at: string
  last_login_at?: string | null
}

const KEYS = Object.keys(PERMISSION_LABELS)

function PermissionToggles({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  return (
    <div className="perm-grid">
      {KEYS.map((key) => {
        const on = value.includes(key)
        return (
          <label key={key} className={`perm-toggle ${on ? 'on' : ''}`}>
            <input
              type="checkbox"
              checked={on}
              onChange={() => onChange(on ? value.filter((k) => k !== key) : [...value, key])}
            />
            <span>{PERMISSION_LABELS[key]}</span>
            <Icon name="check" className="perm-check" />
          </label>
        )
      })}
    </div>
  )
}

export function AdminSupervisorsPage() {
  const { user } = useAuth()
  const push = useToast()
  const [data, setData] = useState<Supervisor[] | null>(null)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', username: '', password: '', permissions: ['content'] as string[] })
  const [editing, setEditing] = useState<Supervisor | null>(null)
  const [editPerms, setEditPerms] = useState<string[]>([])
  const [newPassword, setNewPassword] = useState('')

  const load = () =>
    api
      .get<{ supervisors: Supervisor[] }>('/admin/supervisors')
      .then((res) => setData(res.supervisors))
      .catch((e) => setError(e.message))

  useEffect(() => {
    if (isOwner(user)) void load()
  }, [user])

  if (!isOwner(user)) {
    return (
      <div className="panel">
        <EmptyState title="القسم للمالك فقط" text="إدارة المشرفين والصلاحيات متاحة لحساب المالك." icon="users" />
      </div>
    )
  }
  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const create = async () => {
    try {
      await api.post('/admin/supervisors', form)
      push('تم إنشاء المشرف')
      setCreating(false)
      setForm({ name: '', username: '', password: '', permissions: ['content'] })
      await load()
    } catch (e: any) {
      push(e.message, 'error')
    }
  }

  const saveEdit = async () => {
    if (!editing) return
    try {
      const body: any = { permissions: editPerms }
      if (newPassword) body.password = newPassword
      await api.patch(`/admin/supervisors/${editing.id}`, body)
      push('تم تحديث المشرف')
      setEditing(null)
      setNewPassword('')
      await load()
    } catch (e: any) {
      push(e.message, 'error')
    }
  }

  const toggleStatus = async (row: Supervisor) => {
    try {
      await api.patch(`/admin/supervisors/${row.id}`, { status: row.status === 'active' ? 'suspended' : 'active' })
      push(row.status === 'active' ? 'تم تعطيل الحساب' : 'تم تشغيل الحساب')
      await load()
    } catch (e: any) {
      push(e.message, 'error')
    }
  }

  return (
    <>
      <PageHead
        title="المشرفون والصلاحيات"
        sub="كل مشرف بحسابه وصلاحياته. أنت وحدك من ينشئ الحساب أو يعطّله أو يغيّر صلاحياته أو يصحّح كلمة مروره."
        actions={
          <button type="button" className="btn" onClick={() => setCreating(true)}>
            <Icon name="plus" />
            مشرف جديد
          </button>
        }
      />

      {data.length ? (
        <div className="rows">
          {data.map((row) => (
            <div key={row.id} className="row-item">
              <span className="row-main">
                <span className="row-title">
                  {row.name}
                  <span className="badge">{row.username}</span>
                  {row.status === 'active' ? <Badge tone="ok">نشط</Badge> : <Badge tone="danger">معطّل</Badge>}
                </span>
                <span className="row-meta">
                  {row.permissions.length ? (
                    row.permissions.map((key) => <span key={key}>{PERMISSION_LABELS[key] || 'صلاحية أخرى'}</span>)
                  ) : (
                    <span className="muted">بدون صلاحيات</span>
                  )}
                </span>
              </span>
              <span className="row-side">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setEditing(row)
                    setEditPerms(row.permissions)
                    setNewPassword('')
                  }}
                >
                  تعديل
                </button>
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => toggleStatus(row)}>
                  {row.status === 'active' ? 'تعطيل' : 'تشغيل'}
                </button>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel">
          <EmptyState title="لا يوجد مشرفون بعد" text="أنشئ حساب مشرف وحدد له الأقسام المسموحة، وهو مش هيشوف غيرها." icon="users" />
        </div>
      )}

      <Modal open={creating} title="مشرف جديد" onClose={() => setCreating(false)}>
        <div className="form-grid">
          <label className="field">
            <span>الاسم</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span>اسم المستخدم</span>
            <input className="input" dir="ltr" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </label>
          <label className="field">
            <span>كلمة المرور</span>
            <input className="input" dir="ltr" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
        </div>
        <SectionHead title="الصلاحيات" meta={`${form.permissions.length} من ${KEYS.length}`} />
        <PermissionToggles value={form.permissions} onChange={(permissions) => setForm({ ...form, permissions })} />
        <div className="modal-actions">
          <button type="button" className="btn" onClick={create}>
            إنشاء الحساب
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setCreating(false)}>
            إلغاء
          </button>
        </div>
      </Modal>

      <Modal open={!!editing} title={`تعديل ${editing?.name || ''}`} onClose={() => setEditing(null)}>
        <SectionHead title="الصلاحيات" meta={`${editPerms.length} من ${KEYS.length}`} />
        <PermissionToggles value={editPerms} onChange={setEditPerms} />
        <label className="field" style={{ marginTop: 16 }}>
          <span>كلمة مرور جديدة (اختياري)</span>
          <input className="input" dir="ltr" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="اتركها فاضية لو مش عايز تغيّرها" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={saveEdit}>
            حفظ
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setEditing(null)}>
            إلغاء
          </button>
        </div>
      </Modal>
    </>
  )
}

type AuditEntry = { id: string; kind: string; label: string; created_at: string; actor?: string; actor_username?: string }

const KIND_LABELS: Record<string, string> = {
  admin_action: 'عملية إدارية',
  supervisor_created: 'إنشاء مشرف',
  supervisor_updated: 'تعديل مشرف',
  user_deleted: 'حذف حساب',
}

export function AdminAuditPage() {
  const { user } = useAuth()
  const [entries, setEntries] = useState<AuditEntry[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOwner(user)) return
    api
      .get<{ entries: AuditEntry[] }>('/admin/audit')
      .then((res) => setEntries(res.entries))
      .catch((e) => setError(e.message))
  }, [user])

  if (!isOwner(user)) {
    return (
      <div className="panel">
        <EmptyState title="القسم للمالك فقط" text="سجل العمليات متاح لحساب المالك." icon="clock" />
      </div>
    )
  }
  if (error) return <div className="error-text">{error}</div>
  if (!entries) return <Loading />

  return (
    <>
      <PageHead title="سجل العمليات" sub="كل عملية إدارية مسجّلة: مين عملها، إيه هي، وإمتى." />
      {entries.length ? (
        <div className="rows">
          {entries.map((row) => (
            <div key={row.id} className="row-item">
              <span className="row-main">
                <span className="row-title">
                  {KIND_LABELS[row.kind] || 'عملية'}
                  <span className="muted small"> · {row.actor || row.actor_username || 'غير معروف'}</span>
                </span>
                <span className="row-meta">
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{row.label}</span>
                </span>
              </span>
              <span className="row-side">
                <span className="small muted">{new Date(row.created_at).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel">
          <EmptyState title="السجل فاضي" text="أول عملية إدارية هتظهر هنا فورًا." icon="clock" />
        </div>
      )}
    </>
  )
}
