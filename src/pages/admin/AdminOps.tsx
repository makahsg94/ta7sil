import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { QUESTION_TYPES, ROLES, STATUS_LABELS, formatDateTime, formatPercent } from '../../lib/format'
import { can, isAdmin, isOwner, useAuth } from '../../lib/session'
import { Badge, EmptyState, Icon, Loading, Modal, PageHead, useToast } from '../../components/ui'

type ResultRow = {
  id: string
  status: string
  score: number
  max_score: number
  percent: number
  passed: number | null
  needs_manual: number
  submitted_at: string
  student_name: string
  student_username: string
  exam_title: string
  subject_name: string
}

export function AdminResultsPage() {
  const [params] = useSearchParams()
  const [rows, setRows] = useState<ResultRow[] | null>(null)
  const [student, setStudent] = useState('')
  const pending = params.get('pending') === '1'

  const load = useCallback(() => {
    api.get<{ results: ResultRow[] }>(`/admin/results${qs({ pending: pending ? 1 : '', student })}`).then((res) => setRows(res.results))
  }, [pending, student])

  useEffect(load, [load])

  return (
    <>
      <PageHead
        title="النتائج والتصحيح"
        sub="كل محاولات الطلاب. الأسئلة المقالية تُصحح يدويًا من هنا."
        actions={
          <div className="row">
            <Link className={`btn ${pending ? '' : 'btn-ghost'}`} to={pending ? '/admin/results' : '/admin/results?pending=1'}>
              {pending ? 'عرض الكل' : 'يحتاج تصحيح'}
            </Link>
          </div>
        }
      />

      <div className="row" style={{ marginBottom: 16 }}>
        <input className="input" style={{ maxWidth: 300 }} placeholder="بحث باسم الطالب أو بريده…" value={student} onChange={(e) => setStudent(e.target.value)} />
      </div>

      {!rows && <Loading />}
      {rows && !rows.length && (
        <div className="panel">
          <EmptyState title="لا نتائج" text={pending ? 'مفيش محاولات محتاجة تصحيح يدوي.' : 'أول ما طالب يسلّم امتحان هتظهر النتيجة هنا.'} icon="chart" />
        </div>
      )}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>الطالب</th>
                <th>الامتحان</th>
                <th>الدرجة</th>
                <th>النسبة</th>
                <th>الحالة</th>
                <th>التاريخ</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    {row.student_name}
                    <div className="tiny muted" style={{ direction: 'ltr', textAlign: 'right' }}>{row.student_username}</div>
                  </td>
                  <td className="small">
                    {row.exam_title}
                    <div className="tiny muted">{row.subject_name}</div>
                  </td>
                  <td className="num">
                    {row.score} / {row.max_score}
                  </td>
                  <td className="num">{formatPercent(row.percent)}</td>
                  <td>
                    {row.needs_manual > 0 ? <Badge tone="warn">تصحيح يدوي</Badge> : row.passed ? <Badge tone="ok">ناجح</Badge> : <Badge tone="danger">لم ينجح</Badge>}
                  </td>
                  <td className="small muted">{formatDateTime(row.submitted_at)}</td>
                  <td>
                    <Link className="btn btn-quiet btn-sm" to={`/admin/results/${row.id}`}>
                      تفاصيل
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export function AdminResultDetailPage() {
  const { id } = useParams()
  const push = useToast()
  const [data, setData] = useState<any>(null)
  const [draft, setDraft] = useState<Record<string, { points: string; feedback: string }>>({})

  const load = useCallback(() => {
    if (!id) return
    api.get<any>(`/admin/results/${id}`).then((res) => {
      setData(res)
      const next: Record<string, { points: string; feedback: string }> = {}
      for (const question of res.questions) {
        if (question.answer_id) next[question.answer_id] = { points: String(question.points_awarded ?? 0), feedback: question.feedback || '' }
      }
      setDraft(next)
    })
  }, [id])

  useEffect(load, [load])

  if (!data) return <Loading />

  return (
    <>
      <PageHead
        title={data.attempt.title}
        sub={`${data.attempt.student_name} · ${formatPercent(data.attempt.percent)} · ${data.attempt.score}/${data.attempt.max_score}`}
        actions={
          <Link className="btn btn-quiet" to="/admin/results">
            رجوع
          </Link>
        }
      />

      {data.questions.map((question: any, index: number) => {
        const needsManual = question.is_correct === null && question.answer_id
        const answer = question.answer
        return (
          <div className="q-card" key={question.question_id}>
            <div className="q-head">
              <span className="q-num">سؤال {index + 1}</span>
              <Badge>{QUESTION_TYPES[question.type] || 'سؤال'}</Badge>
              <span className="q-num num" style={{ marginInlineStart: 'auto' }}>
                {question.points_awarded ?? 0} / {question.points}
              </span>
            </div>
            <p className="q-text">{question.text}</p>
            <div className="small" style={{ marginTop: 8 }}>
              <span className="muted">إجابة الطالب: </span>
              {question.type === 'matching'
                ? JSON.stringify(answer?.mapping || {})
                : question.type === 'short_answer'
                ? answer?.text || '—'
                : question.options
                    .filter((o: any) => (answer?.optionId ? o.id === answer.optionId : (answer?.optionIds || []).includes(o.id)))
                    .map((o: any) => o.text)
                    .join(' / ') || '—'}
            </div>
            {question.type === 'short_answer' && question.answer_id && (
              <div className="row" style={{ marginTop: 10, alignItems: 'flex-end' }}>
                <div className="field" style={{ marginBottom: 0, width: 120 }}>
                  <label className="label">الدرجة</label>
                  <input
                    className="input"
                    type="number"
                    step="0.25"
                    value={draft[question.answer_id]?.points ?? '0'}
                    onChange={(e) => setDraft({ ...draft, [question.answer_id]: { ...(draft[question.answer_id] || { feedback: '' }), points: e.target.value } })}
                  />
                </div>
                <div className="field grow" style={{ marginBottom: 0 }}>
                  <label className="label">ملاحظة للطالب</label>
                  <input
                    className="input"
                    value={draft[question.answer_id]?.feedback ?? ''}
                    onChange={(e) => setDraft({ ...draft, [question.answer_id]: { ...(draft[question.answer_id] || { points: '0' }), feedback: e.target.value } })}
                  />
                </div>
                <button
                  className="btn"
                  onClick={async () => {
                    try {
                      const value = draft[question.answer_id]
                      await api.patch(`/admin/answers/${question.answer_id}/grade`, { pointsAwarded: Number(value?.points || 0), feedback: value?.feedback || '' })
                      push('تم حفظ الدرجة')
                      load()
                    } catch (e: any) {
                      push(e.message, 'error')
                    }
                  }}
                >
                  حفظ
                </button>
              </div>
            )}
            {needsManual && <div className="tiny" style={{ marginTop: 6, color: 'var(--amber)' }}>محتاج تصحيح يدوي.</div>}
            {question.explanation && <div className="explain">{question.explanation}</div>}
          </div>
        )
      })}
    </>
  )
}

type UserRow = {
  id: string
  name: string
  username: string
  role: string
  status: string
  phone?: string
  created_at: string
  last_login_at?: string
  leaderboard_reset_at?: string | null
  hide_from_leaderboard?: number
  attempts_unlimited?: number
  bonus_points?: number
  photo?: string | null
}

export function AdminUsersPage() {
  const { user } = useAuth()
  const push = useToast()
  const [users, setUsers] = useState<UserRow[] | null>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', username: '', password: '', role: 'student' })
  const [pwTarget, setPwTarget] = useState<UserRow | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [delTarget, setDelTarget] = useState<UserRow | null>(null)
  const [delConfirm, setDelConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null)
  const [resetting, setResetting] = useState(false)

  const viewerIsOwner = isOwner(user)

  const load = useCallback(() => {
    api.get<{ users: UserRow[] }>(`/admin/users${qs({ q })}`).then((res) => setUsers(res.users))
  }, [q])

  useEffect(load, [load])

  if (!can(user, 'students')) return <div className="error-text">هذه الصفحة تحتاج صلاحية «الطلاب والحسابات».</div>

  return (
    <>
      <PageHead
        title="الطلاب والحسابات"
        sub="إدارة الحسابات والأدوار وإعادة تعيين كلمات المرور."
        actions={
          viewerIsOwner ? (
            <button className="btn" onClick={() => setOpen(true)}>
              <Icon name="plus" />
              حساب جديد
            </button>
          ) : null
        }
      />

      <div className="row" style={{ marginBottom: 16 }}>
        <input className="input" style={{ maxWidth: 300 }} placeholder="بحث بالاسم أو اسم المستخدم…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {!users && <Loading />}
      {users && users.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>اسم المستخدم</th>
                <th>الدور</th>
                <th>الصلاحية</th>
                <th>المحاولات</th>
                <th>آخر دخول</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((row) => (
                <tr key={row.id}>
                  <td>
                    <span className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'nowrap' }}>
                      <span className="avatar avatar-sm">
                        {row.photo ? <img src={row.photo} alt="" loading="lazy" /> : (row.name || '؟').trim().slice(0, 1)}
                      </span>
                      <span>
                        {row.name}
                        {row.hide_from_leaderboard ? <span className="tiny muted"> (مخفي من المتصدرين)</span> : null}
                        {row.leaderboard_reset_at && <span className="tiny muted"> (ترتيبه مصفّر)</span>}
                      </span>
                    </span>
                  </td>
                  <td className="small" style={{ direction: 'ltr', textAlign: 'right' }}>{row.username}</td>
                  <td>
                    {row.role === 'super_admin' || !viewerIsOwner ? (
                      <span className="small">{ROLES[row.role] || row.role}</span>
                    ) : (
                    <select
                      className="select"
                      style={{ maxWidth: 150, padding: '4px 8px' }}
                      value={row.role}
                      onChange={async (e) => {
                        try {
                          await api.patch(`/admin/users/${row.id}`, { role: e.target.value })
                          push('تم تحديث الدور')
                          load()
                        } catch (err: any) {
                          push(err.message, 'error')
                        }
                      }}
                    >
                      {Object.entries(ROLES).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    )}
                  </td>
                  <td>
                    <Badge tone={row.status === 'active' ? 'ok' : 'danger'}>
                      {row.status === 'active' ? 'مسموح له' : 'ممنوع'}
                    </Badge>
                  </td>
                  <td>
                    <label className="row" style={{ gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={!!row.attempts_unlimited}
                        onChange={async (e) => {
                          try {
                            await api.patch(`/admin/users/${row.id}`, { attemptsUnlimited: e.target.checked })
                            push(e.target.checked ? 'المحاولات مفتوحة للحساب ده' : 'رجعت المحاولات للحد الطبيعي')
                            load()
                          } catch (err: any) {
                            push(err.message, 'error')
                          }
                        }}
                      />
                      <span className="small">غير محدودة</span>
                    </label>
                  </td>
                  <td className="small muted">{row.last_login_at ? formatDateTime(row.last_login_at) : '—'}</td>
                  <td>
                    {row.role === 'super_admin' ? (
                      <span className="badge" title="حساب المالك لا يمكن تعديله أو حذفه أو تغيير كلمة مروره من هنا">
                        <Icon name="lock" size={14} />
                        حساب المالك — محمي
                      </span>
                    ) : (
                    <div className="row" style={{ gap: 4 }}>
                      <button
                        className="btn btn-quiet btn-sm"
                        onClick={() => {
                          setPwTarget(row)
                          setNewPassword('')
                          setNewEmail(row.username)
                        }}
                      >
                        تعديل الحساب
                      </button>
                      <button
                        className="btn btn-quiet btn-sm"
                        onClick={async () => {
                          try {
                            await api.patch(`/admin/users/${row.id}`, { status: row.status === 'active' ? 'suspended' : 'active' })
                            push(row.status === 'active' ? 'الحساب بقى ممنوع من الدخول' : 'الحساب مسموح له تاني')
                            load()
                          } catch (err: any) {
                            push(err.message, 'error')
                          }
                        }}
                      >
                        {row.status === 'active' ? 'امنع الدخول' : 'اسمح بالدخول'}
                      </button>
                      <span className="row" style={{ gap: 4, alignItems: 'center' }}>
                        <input
                          className="input"
                          type="number"
                          min={0}
                          style={{ width: 74, padding: '4px 6px' }}
                          defaultValue={row.bonus_points || 0}
                          title="نقاط بونص تتحسب في المتصدرين"
                          onBlur={async (e) => {
                            const value = Number(e.target.value || 0)
                            if (value === (row.bonus_points || 0)) return
                            try {
                              await api.patch(`/admin/users/${row.id}`, { bonusPoints: value })
                              push('تم حفظ نقاط البونص')
                              load()
                            } catch (err: any) {
                              push(err.message, 'error')
                            }
                          }}
                        />
                        <span className="tiny muted">بونص</span>
                      </span>
                      <button
                        className="btn btn-quiet btn-sm"
                        onClick={async () => {
                          try {
                            await api.patch(`/admin/users/${row.id}`, { hideFromLeaderboard: !row.hide_from_leaderboard })
                            push(row.hide_from_leaderboard ? 'الحساب هيظهر في المتصدرين' : 'الحساب اتخفى من المتصدرين')
                            load()
                          } catch (err: any) {
                            push(err.message, 'error')
                          }
                        }}
                      >
                        {row.hide_from_leaderboard ? 'إظهار في المتصدرين' : 'إخفاء من المتصدرين'}
                      </button>
                      <button className="btn btn-quiet btn-sm" onClick={() => setResetTarget(row)}>
                        {row.leaderboard_reset_at ? 'ترتيبه مصفّر' : 'تصفير الترتيب'}
                      </button>
                      <button
                        className="btn btn-quiet btn-sm danger-text"
                        onClick={() => {
                          setDelTarget(row)
                          setDelConfirm('')
                        }}
                      >
                        حذف نهائي
                      </button>
                    </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!resetTarget}
        title="تصفير ترتيب حساب"
        onClose={() => setResetTarget(null)}
        footer={
          <>
            <button
              className="btn"
              disabled={resetting}
              onClick={async () => {
                if (!resetTarget) return
                setResetting(true)
                try {
                  await api.post(`/admin/users/${resetTarget.id}/leaderboard-reset`)
                  push('تم تصفير ترتيب الحساب')
                  setResetTarget(null)
                  load()
                } catch (err: any) {
                  push(err.message, 'error')
                } finally {
                  setResetting(false)
                }
              }}
            >
              {resetting ? 'جارٍ التصفير…' : 'صفّر ترتيبه'}
            </button>
            {resetTarget?.leaderboard_reset_at && (
              <button
                className="btn btn-ghost"
                disabled={resetting}
                onClick={async () => {
                  if (!resetTarget) return
                  setResetting(true)
                  try {
                    await api.del(`/admin/users/${resetTarget.id}/leaderboard-reset`)
                    push('تم إلغاء التصفير ورجعت نقاطه القديمة')
                    setResetTarget(null)
                    load()
                  } catch (err: any) {
                    push(err.message, 'error')
                  } finally {
                    setResetting(false)
                  }
                }}
              >
                إلغاء التصفير
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => setResetTarget(null)}>
              إغلاق
            </button>
          </>
        }
      >
        {resetTarget && (
          <>
            <p style={{ lineHeight: 1.9 }}>
              هتصفّر ترتيب <b>{resetTarget.name}</b> في قائمة المتصدرين، ويبدأ يعدّ من الصفر.
            </p>
            <p className="small muted" style={{ lineHeight: 1.9 }}>
              السجلات القديمة (محاولاته ونسبها والملفات اللي أنهيها) هتفضل محفوظة في الداتا ولوحة النتائج زي ما هي، بس مش هتتحسب في ترتيبه ولا في نقاطه. أي محاولة أو ملف جديد بعد التصفير هيتحسب عادي.
            </p>
            {resetTarget.leaderboard_reset_at && (
              <p className="small muted">
                الحساب ده مصفّر من: {formatDateTime(resetTarget.leaderboard_reset_at)}
              </p>
            )}
          </>
        )}
      </Modal>

      <Modal
        open={!!delTarget}
        title="حذف حساب نهائيًا"
        onClose={() => {
          setDelTarget(null)
          setDelConfirm('')
        }}
        footer={
          <>
            <button
              className="btn btn-danger"
              disabled={deleting || !delTarget || delConfirm.trim().toLowerCase() !== delTarget.username.toLowerCase()}
              onClick={async () => {
                if (!delTarget) return
                setDeleting(true)
                try {
                  await api.del(`/admin/users/${delTarget.id}`, { confirmUsername: delConfirm.trim() })
                  push('تم حذف الحساب وكل بياناته')
                  setDelTarget(null)
                  setDelConfirm('')
                  load()
                } catch (err: any) {
                  push(err.message, 'error')
                } finally {
                  setDeleting(false)
                }
              }}
            >
              {deleting ? 'جارٍ الحذف…' : 'حذف نهائي'}
            </button>
            <button className="btn btn-ghost" onClick={() => setDelTarget(null)}>
              إلغاء
            </button>
          </>
        }
      >
        {delTarget && (
          <>
            <p style={{ lineHeight: 1.9 }}>
              هتحذف حساب <b>{delTarget.name}</b> (اسم المستخدم: <span dir="ltr" style={{ fontFamily: 'var(--mono)' }}>{delTarget.username}</span>) نهائيًا.
            </p>
            <p className="small muted" style={{ lineHeight: 1.9 }}>
              الحذف بيشيل معاه: تقدّمه في المحاضرات، محاولاته في الامتحانات وكل إجاباته، نقاطه في لوحة المتصدرين، جلساته المفتوحة، وأي طلب استرجاع كلمة مرور. العملية مش ممكن التراجع عنها، وبتتسجل في سجل العمليات باسمك.
            </p>
            <div className="field" style={{ marginTop: 10 }}>
              <label className="label" htmlFor="del-confirm">
                للتأكيد اكتب اسم المستخدم: <span dir="ltr" style={{ fontFamily: 'var(--mono)' }}>{delTarget.username}</span>
              </label>
              <input
                id="del-confirm"
                className="input"
                autoComplete="off"
                value={delConfirm}
                onChange={(e) => setDelConfirm(e.target.value)}
                placeholder={delTarget.username}
                dir="ltr"
              />
            </div>
          </>
        )}
      </Modal>

      <Modal
        open={open}
        title="حساب جديد"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await api.post('/admin/users', form)
                  setOpen(false)
                  setForm({ name: '', username: '', password: '', role: 'student' })
                  push('تم إنشاء الحساب')
                  load()
                } catch (e: any) {
                  push(e.message, 'error')
                }
              }}
            >
              إنشاء
            </button>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">الاسم</label>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">اسم المستخدم</label>
          <input className="input" style={{ direction: 'ltr' }} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div className="row">
          <div className="field grow">
            <label className="label">الدور</label>
            <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {Object.entries(ROLES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field grow">
            <label className="label">كلمة مرور مؤقتة</label>
            <input className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
        </div>
        <span className="hint">بلّغ الطالب بكلمة المرور، ويقدر يغيّرها من حسابه.</span>
      </Modal>

      <Modal
        open={!!pwTarget}
        title={`تعديل الحساب — ${pwTarget?.name || ''}`}
        onClose={() => setPwTarget(null)}
        footer={
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  if (newEmail && newEmail !== pwTarget?.username) await api.patch(`/admin/users/${pwTarget?.id}`, { username: newEmail })
                  if (newPassword) await api.post(`/admin/users/${pwTarget?.id}/password`, { password: newPassword })
                  push('تم تحديث الحساب')
                  setPwTarget(null)
                  load()
                } catch (e: any) {
                  push(e.message, 'error')
                }
              }}
            >
              تعيين
            </button>
            <button className="btn btn-ghost" onClick={() => setPwTarget(null)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">اسم المستخدم</label>
          <input className="input" style={{ direction: 'ltr' }} value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          <span className="hint">3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو .</span>
        </div>
        <div className="field">
          <label className="label">كلمة مرور جديدة (اختياري)</label>
          <input className="input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="اتركها فاضية لو مش هتغيّرها" />
          <span className="hint">8 أحرف على الأقل. تغييرها بينهي كل جلسات المستخدم.</span>
        </div>
      </Modal>
    </>
  )
}

type Announcement = { id: string; title: string; body?: string; audience: string; status: string; published_at?: string; created_at: string }

export function AdminAnnouncementsPage() {
  const push = useToast()
  const [items, setItems] = useState<Announcement[] | null>(null)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<any>({ title: '', body: '', audience: 'all', status: 'draft' })

  const load = useCallback(() => {
    api.get<{ announcements: Announcement[] }>('/admin/announcements').then((res) => setItems(res.announcements))
  }, [])

  useEffect(load, [load])

  return (
    <>
      <PageHead
        title="الإعلانات"
        sub="رسائل قصيرة تظهر للطلاب في لوحتهم."
        actions={
          <button className="btn" onClick={() => { setForm({ title: '', body: '', audience: 'all', status: 'draft' }); setOpen(true) }}>
            <Icon name="plus" />
            إعلان جديد
          </button>
        }
      />

      {!items && <Loading />}
      {items && !items.length && (
        <div className="panel">
          <EmptyState title="مفيش إعلانات" text="اكتب إعلانًا وانشره ليظهر في لوحة الطلاب." icon="flag" />
        </div>
      )}
      {items && items.length > 0 && (
        <div className="rows">
          {items.map((item) => (
            <div key={item.id} className="row-item">
              <span className="row-main">
                <span className="row-title">
                  {item.title}
                  <Badge tone={item.status === 'published' ? 'ok' : ''}>{STATUS_LABELS[item.status] || 'حالة'}</Badge>
                </span>
                {item.body && <span className="row-meta"><span>{item.body.slice(0, 160)}</span></span>}
                <span className="row-meta"><span>{formatDateTime(item.published_at || item.created_at)}</span></span>
              </span>
              <span className="row-side">
                <button
                  className="btn btn-quiet btn-sm"
                  onClick={async () => {
                    await api.patch(`/admin/announcements/${item.id}`, { status: item.status === 'published' ? 'draft' : 'published' })
                    load()
                  }}
                >
                  {item.status === 'published' ? 'إلغاء النشر' : 'نشر'}
                </button>
                <button
                  className="btn btn-quiet btn-sm"
                  style={{ color: 'var(--danger)' }}
                  onClick={async () => {
                    if (!confirm('حذف الإعلان؟')) return
                    await api.del(`/admin/announcements/${item.id}`)
                    push('تم الحذف')
                    load()
                  }}
                >
                  حذف
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="إعلان جديد"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await api.post('/admin/announcements', form)
                  setOpen(false)
                  push('تم حفظ الإعلان')
                  load()
                } catch (e: any) {
                  push(e.message, 'error')
                }
              }}
            >
              حفظ
            </button>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>
              إلغاء
            </button>
          </>
        }
      >
        <div className="field">
          <label className="label">العنوان</label>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="field">
          <label className="label">النص</label>
          <textarea className="textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </div>
        <div className="row">
          <div className="field grow">
            <label className="label">الجمهور</label>
            <select className="select" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              <option value="all">الجميع</option>
              <option value="students">الطلاب</option>
            </select>
          </div>
          <div className="field grow">
            <label className="label">الحالة</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="draft">مسودة</option>
              <option value="published">منشور</option>
            </select>
          </div>
        </div>
      </Modal>
    </>
  )
}
