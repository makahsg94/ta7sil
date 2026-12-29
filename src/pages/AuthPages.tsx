import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/session'
import { ErrorNote, Icon } from '../components/ui'
import { useTheme } from '../lib/theme'

function ThemeToggle() {
  const [theme, toggle] = useTheme()
  return (
    <button
      type="button"
      className="icon-btn theme-btn"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الليلي'}
      title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  )
}

function AuthFrame({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <div className="auth-side">
        <div className="brand">
          <img className="brand-mark" src="/icons/logo-mark.png" alt="تحصيل" />
          <span className="brand-text">
            <span className="brand-name" style={{ color: '#eaf3f0' }}>تحصيل</span>
            <span className="brand-sub" style={{ color: '#9dbdb4' }}>TAHSIL</span>
          </span>
        </div>
        <div>
          <p className="auth-quote">تحصيل: موادك الستة في مكان واحد — محاضرات وملخصات وبنك أسئلة وامتحانات، مع متابعة حقيقية لمستواك في كل مادة.</p>
          <p className="small" style={{ color: '#9dbdb4', marginTop: 14 }}>محتوى معتمد فقط، يُرفع من لوحة الإدارة.</p>
        </div>
        <div />
      </div>
      <div className="auth-main">
        <div className="auth-mobile-hero">
          <img className="auth-hero-mark" src="/icons/logo-mark.png" alt="تحصيل" />
          <div>
            <div className="auth-hero-name">تحصيل</div>
            <div className="auth-hero-sub">TAHSIL</div>
          </div>
          <p className="auth-hero-line">موادك في مكان واحد: محاضرات، ملخصات، سبورة بالصوت، مساعد للمحاضرة، وامتحانات تدريبية.</p>
          <div className="auth-hero-chips">
            <span>ملخصات كل مادة</span>
            <span>السبورة بالصوت</span>
            <span>مساعد المحاضرة</span>
            <span>امتحانات تدريبية</span>
          </div>
        </div>
        <div className="auth-card">
          <div className="auth-theme-row"><ThemeToggle /></div>
          <img className="auth-card-logo" src="/icons/logo-full.png" alt="تحصيل" />
          <h1>{title}</h1>
          <p className="sub">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const rawNext = params.get('next') || ''
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={next} replace />

  return (
    <AuthFrame
      title="تسجيل الدخول"
      sub={next.startsWith('/admin') ? 'ادخل بحساب المشرف للوصول إلى لوحة التحكم.' : 'ادخل باسم المستخدم وكلمة المرور.'}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError('')
          try {
            await login(username.trim(), password)
            navigate(next, { replace: true })
          } catch (err: any) {
            setError(err.message || 'تعذر تسجيل الدخول')
          } finally {
            setBusy(false)
          }
        }}
      >
        <ErrorNote>{error}</ErrorNote>
        <div className="field">
          <label className="label" htmlFor="username">اسم المستخدم</label>
          <input id="username" className="input" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">كلمة المرور</label>
          <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn btn-block btn-lg" disabled={busy} type="submit">
          {busy ? 'جارٍ الدخول…' : 'دخول'}
        </button>
      </form>
      <p className="auth-alt">
        <Link to="/forgot">نسيت كلمة المرور؟</Link> · <Link to="/register">حساب جديد</Link>
      </p>
    </AuthFrame>
  )
}

export function RegisterPage() {
  const { register, user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', username: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to={next} replace />

  return (
    <AuthFrame title="حساب طالب جديد" sub="الاسم واسم المستخدم وكلمة المرور — مفيش بريد إلكتروني.">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError('')
          try {
            await register(form.name.trim(), form.username.trim(), form.password, form.phone.trim())
            navigate('/dashboard')
          } catch (err: any) {
            setError(err.message || 'تعذر إنشاء الحساب')
          } finally {
            setBusy(false)
          }
        }}
      >
        <ErrorNote>{error}</ErrorNote>
        <div className="field">
          <label className="label" htmlFor="name">الاسم بالكامل</label>
          <input id="name" className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="field">
          <label className="label" htmlFor="rusername">اسم المستخدم</label>
          <input id="rusername" className="input" autoComplete="username" required minLength={3} maxLength={20} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <span className="hint">3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو . — وهو اللي هتدخل بيه.</span>
        </div>
        <div className="field">
          <label className="label" htmlFor="phone">رقم الهاتف (اختياري)</label>
          <input id="phone" className="input" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="field">
          <label className="label" htmlFor="rpassword">كلمة المرور</label>
          <input id="rpassword" className="input" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <span className="hint">8 أحرف على الأقل.</span>
        </div>
        <button className="btn btn-block btn-lg" disabled={busy} type="submit">
          {busy ? 'جارٍ الإنشاء…' : 'إنشاء الحساب'}
        </button>
      </form>
      <p className="auth-alt">
        عندك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link>
      </p>
    </AuthFrame>
  )
}

export function SetupPage() {
  const { needsSetup, refresh, setUser } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', username: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!needsSetup) return <Navigate to="/login" replace />

  return (
    <AuthFrame title="إعداد المنصة" sub="أنشئ حساب المسؤول العام الأول. بعد هذه الخطوة يُغلق هذا الإعداد نهائيًا.">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError('')
          try {
            const res = await api.post<{ user: any }>('/setup', { name: form.name.trim(), username: form.username.trim(), password: form.password })
            setUser(res.user)
            await refresh()
            navigate('/admin')
          } catch (err: any) {
            setError(err.message || 'تعذر إنشاء الحساب')
          } finally {
            setBusy(false)
          }
        }}
      >
        <ErrorNote>{error}</ErrorNote>
        <div className="field">
          <label className="label" htmlFor="sname">الاسم</label>
          <input id="sname" className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="field">
          <label className="label" htmlFor="susername">اسم المستخدم</label>
          <input id="susername" className="input" required minLength={3} maxLength={20} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <span className="hint">هتدخل بيه للمنصة. تقدر تغيّره بعدين من حسابك.</span>
        </div>
        <div className="field">
          <label className="label" htmlFor="spassword">كلمة المرور</label>
          <input id="spassword" className="input" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn btn-block btn-lg" disabled={busy} type="submit">
          {busy ? 'جارٍ الإعداد…' : 'إنشاء حساب المسؤول'}
        </button>
      </form>
    </AuthFrame>
  )
}

export function ForgotPage() {
  const [username, setUsername] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  return (
    <AuthFrame title="استعادة كلمة المرور" sub="مفيش بريد ولا رابط استعادة: الطلب بيوصل لمسؤول المنصة وهو اللي يعيّن كلمة مرور جديدة.">
      {sent ? (
        <div>
          <div className="success-text" style={{ marginBottom: 14 }}>
            وصل الطلب لمسؤول المنصة. كلّمه وهو هيعيّن لك كلمة مرور جديدة، وبعدها غيّرها من حسابك.
          </div>
          <Link className="btn btn-ghost btn-block" to="/login">رجوع لتسجيل الدخول</Link>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            setError('')
            try {
              await api.post('/auth/password-request', { username: username.trim() })
              setSent(true)
            } catch (err: any) {
              setError(err.message || 'تعذر إرسال الطلب')
            }
          }}
        >
          <ErrorNote>{error}</ErrorNote>
          <div className="field">
            <label className="label" htmlFor="fusername">اسم المستخدم</label>
            <input id="fusername" className="input" required value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <button className="btn btn-block" type="submit">إرسال الطلب</button>
        </form>
      )}
      <p className="auth-alt">
        <Link to="/login">تسجيل الدخول</Link>
      </p>
    </AuthFrame>
  )
}
