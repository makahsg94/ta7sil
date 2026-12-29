import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { formatNumber, formatPercent, minutesLabel, relativeTime, EXAM_MODES } from '../lib/format'
import { isStaff, useAuth } from '../lib/session'
import { openResource } from './Subjects'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead, useToast } from '../components/ui'
import { MasteryRadar, TrendLine } from '../components/MasteryMap'
import { DashHero } from '../components/DashHero'
import { SubjectGlyph, subjectTone } from '../components/SubjectGlyph'

type Dashboard = {
  user: { name: string; role: string }
  semester: { id: string; name: string; term?: string; year_name: string } | null
  subjects: { id: string; name: string; code?: string; description?: string; chapters: number; resources: number; exams: number; attempts: number }[]
  upcoming: { id: string; title: string; duration_minutes: number; mode: string; subject_name: string; subject_id: string; question_count: number; taken: number }[]
  stats: { attempts: number; avgPercent: number; passed: number }
  bank?: { total: number; seen: number }
  activity: { kind: string; label?: string; created_at: string; subject_name?: string }[]
  recentResources: { id: string; title: string; kind: string; created_at: string; subject_name: string; subject_id: string }[]
  announcements: { id: string; title: string; body?: string; published_at: string }[]
  performance: { id: string; name: string; attempts: number; avg_percent: number }[]
  openedResources: { id: string; title: string; kind: string; opened_at: string; subject_name: string; subject_id: string }[]
  weakChapters: { id: string; title: string; subject_name: string; answered: number; accuracy: number }[]
  suggested: { id: string; title: string; kind: string; chapter_title?: string; subject_name: string; subject_id: string }[]
  continueLearning?: {
    chapterId: string
    title: string
    subjectId: string
    subjectName: string
    done: number
    total: number
    percent: number
    updatedAt: string
  }[]
  mastery?: {
    subjects: { id: string; name: string; percent: number; answered: number; quizzes: number }[]
    topics: { id: string; title: string; subjectId: string; subjectName: string; answered: number; percent: number }[]
    trend: { day: string; attempts: number; percent: number }[]
    quizzes: number
    minutes: number
    accuracy: number
    streak: number
  }
}

const ACTIVITY_LABELS: Record<string, string> = {
  view_subject: 'فتح مادة',
  view_chapter: 'فتح محاضرة',
  open_resource: 'فتح ملف',
  finish_resource: 'أنهى ملف',
  section_done: 'أنهى جزء من المحاضرة',
  section_undone: 'ألغى إتمام جزء',
  start_attempt: 'بدأ امتحان',
  submit_attempt: 'سلّم امتحان',
  account_created: 'أنشأ حساب',
  supervisor_created: 'أنشأ مشرف',
  supervisor_updated: 'عدّل مشرف',
  user_deleted: 'حذف حساب',
  admin_action: 'تغيير في لوحة التحكم',
}

export function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')
  const [board, setBoard] = useState<{ entries: { rank: number; id: string; name: string; points: number; photo?: string | null; isMe: boolean }[]; total: number } | null>(null)
  const [selSubject, setSelSubject] = useState<string | undefined>(undefined)
  const push = useToast()

  useEffect(() => {
    api
      .get<Dashboard>('/dashboard')
      .then(setData)
      .catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    api
      .get<{ entries: any[]; total: number }>('/leaderboard?limit=5')
      .then((res) => setBoard(res))
      .catch(() => setBoard(null))
  }, [])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const firstName = data.user.name.split(' ')[0]
  const hasContent = data.subjects.length > 0

  return (
    <>
      {(() => {
        const mastery = data.mastery
        const attempts = data.stats.attempts
        const minutes = mastery?.minutes ?? 0
        const points = board?.entries.find((entry) => entry.isMe)?.points ?? 0
        const accuracy = mastery?.accuracy ?? 0
        const show = (n: number) => formatNumber(n || 0)
        const firstName = data.user.name.split(' ')[0]
        return (
          <DashHero
            name={firstName}
            subline="محاضرات وملخصات وامتحانات في مكان واحد، مع سبورة بالصوت ومساعد يجاوبك من المحاضرة نفسها."
            ctaLabel={attempts > 0 ? 'كمّل من حيث وقفت' : 'ابدأ أول امتحان'}
            ctaTo={attempts > 0 ? '/subjects' : '/exams'}
            float={attempts > 0 ? { value: `${accuracy}%`, label: 'دقة إجاباتك' } : undefined}
            tiles={[
              { key: 'attempts', value: show(attempts), label: 'امتحان محلول', tone: 'lilac', icon: 'exam' },
              { key: 'minutes', value: show(minutes), label: 'دقيقة مذاكرة', tone: 'sky', icon: 'clock' },
              { key: 'points', value: show(points), label: 'نقطة', tone: 'amber', icon: 'flag' },
            ]}
          />
        )
      })()}

      {(() => {
        const rows = data.continueLearning || []
        if (!rows.length) return null
        return (
          <section className="section continue-block">
            <SectionHead title="أكمل من حيث وقفت" meta={`${rows.length} محاضرة`} />
            <div className="continue-list">
              {rows.map((row) => (
                <div key={row.chapterId} className="continue-card">
                  <div className="continue-head">
                    <span className="continue-title">{row.title}</span>
                    <span className="continue-pct num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {row.percent}%
                    </span>
                  </div>
                  <div className="continue-sub">
                    {row.subjectName} · خلّصت{' '}
                    <span className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {row.done} / {row.total}
                    </span>{' '}
                    جزء
                  </div>
                  <span className="continue-bar" aria-hidden="true">
                    <span style={{ width: `${row.percent}%` }} />
                  </span>
                  <div className="continue-actions">
                    <Link className="btn btn-sm" to={`/subjects/${row.subjectId}/chapters/${row.chapterId}`}>
                      <Icon name="arrow" />
                      كمّل من هنا
                    </Link>
                    <Link className="btn btn-quiet btn-sm" to={`/subjects/${row.subjectId}/chapters/${row.chapterId}#assistant`}>
                      <Icon name="target" />
                      المساعد
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )
      })()}

      {(() => {
        const mastery = data.mastery
        const subjectsMastery = mastery?.subjects || []
        const selected = subjectsMastery.find((row) => row.id === selSubject) || subjectsMastery[0]
        const topics = (mastery?.topics || []).filter((row) => row.subjectId === selected?.id)
        /* ٧٠٪ فاصل: فوقه نقطة قوة، تحته محتاج مراجعة — مفيش موضوع بيتحسب الاتنين */
        const strengths = topics.filter((row) => row.percent >= 70).sort((a, b) => b.percent - a.percent).slice(0, 3)
        const needsWork = topics.filter((row) => row.percent < 70).sort((a, b) => a.percent - b.percent).slice(0, 3)
        const myEntry = board?.entries.find((entry) => entry.isMe)
        const hasMastery = subjectsMastery.length > 0

        return (
          <>
            <section className="mastery-hero">
              <div className="mastery-hero-head">
                <div>
                  <div className="eyebrow">خريطة الإتقان</div>
                  <h2>مستواك في كل مادة</h2>
                </div>
                <Link className="btn btn-sm" to="/exams">
                  <Icon name="exam" />
                  ابدأ امتحان
                </Link>
              </div>

              {hasMastery ? (
                <MasteryRadar subjects={subjectsMastery} selectedId={selected?.id} onSelect={setSelSubject} />
              ) : (
                <div className="mastery-empty">
                  <p>لسه مفيش امتحانات محلولة، فمفيش خريطة تتعرض. أول امتحان تدريب هيرسمها.</p>
                  <Link className="btn" to="/exams">
                    اختار امتحان وابدأ
                  </Link>
                </div>
              )}

              <div className="mastery-bars">
                {subjectsMastery.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    className={row.id === selected?.id ? 'mbar mbar-on' : 'mbar'}
                    onClick={() => setSelSubject(row.id)}
                  >
                    <span
                      className="mbar-glyph"
                      style={{ background: subjectTone(row.name).soft, color: subjectTone(row.name).ink }}
                      aria-hidden="true"
                    >
                      <SubjectGlyph name={row.name} size={15} />
                    </span>
                    <span className="mbar-name">{row.name}</span>
                    <span className="mbar-track">
                      <span
                        className="mbar-fill"
                        style={{
                          width: `${Math.max(3, Math.min(100, row.percent))}%`,
                          background: subjectTone(row.name).ink,
                        }}
                      />
                    </span>
                    <span className="mbar-value num">{row.percent}%</span>
                  </button>
                ))}
              </div>
            </section>

            {selected && topics.length > 0 && (
              <section className="mastery-detail">
                <div className="mastery-detail-head">
                  <div>
                    <div className="eyebrow">تفصيل المادة</div>
                    <h3>{selected.name}</h3>
                  </div>
                  <span className="mastery-detail-score num">{selected.percent}%</span>
                </div>

                <div className="mastery-cols">
                  {strengths.length > 0 && (
                  <div>
                    <div className="mastery-col-title">
                      <span className="dot dot-ok" />
                      نقاط قوتك
                    </div>
                    {strengths.map((row) => (
                      <div key={row.id} className="topic">
                        <span className="topic-name">{row.title}</span>
                        <span className="topic-track">
                          <span className="topic-fill topic-fill-ok" style={{ width: `${Math.max(4, row.percent)}%` }} />
                        </span>
                        <span className="topic-value num">{row.percent}%</span>
                      </div>
                    ))}
                  </div>
                  )}
                  {needsWork.length > 0 && (
                  <div>
                    <div className="mastery-col-title">
                      <span className="dot dot-warn" />
                      محتاج تراجع
                    </div>
                    {needsWork.map((row) => (
                      <div key={row.id} className="topic">
                        <span className="topic-name">{row.title}</span>
                        <span className="topic-track">
                          <span className="topic-fill topic-fill-warn" style={{ width: `${Math.max(4, row.percent)}%` }} />
                        </span>
                        <span className="topic-value num">{row.percent}%</span>
                      </div>
                    ))}
                  </div>
                  )}
                </div>

                <Link className="btn btn-quiet btn-sm btn-block" to={`/subjects/${selected.id}`} style={{ marginTop: 12 }}>
                  افتح محاضرات المادة
                </Link>
              </section>
            )}

            <div className="mastery-stats">
              <div className="mstat">
                <span className="mstat-label">امتحانات خلّصتها</span>
                <b className="mstat-value num">{formatNumber(mastery?.quizzes || 0)}</b>
              </div>
              <div className="mstat">
                <span className="mstat-label">وقت المراجعة</span>
                <b className="mstat-value num">{mastery?.minutes ? minutesLabel(mastery.minutes) : '٠ د'}</b>
              </div>
              <div className="mstat">
                <span className="mstat-label">المواد المتاحة</span>
                <b className="mstat-value num">{formatNumber(data.subjects.length)}</b>
              </div>
            </div>

            <section className="mastery-trend">
              <div className="mastery-trend-head">
                <div className="eyebrow">آخر ٧ أيام</div>
                <span className="tiny muted">متوسط نسبة كل يوم</span>
              </div>
              <TrendLine points={mastery?.trend || []} />
            </section>
          </>
        )
      })()}

        {board && board.entries.length > 0 && (
          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="eyebrow">قائمة الشرف</div>
              <Link to="/leaderboard" className="tiny" style={{ color: 'var(--accent)' }}>
                القايمة الكاملة
              </Link>
            </div>
            {board.entries.map((entry) => (
              <div key={entry.id} className="board-row">
                <span className="num board-rank">{entry.rank}</span>
                <span className="avatar avatar-sm">
                  {entry.photo ? <img src={entry.photo} alt="" /> : (entry.name || '؟').trim().slice(0, 1)}
                </span>
                <span className="board-name">
                  {entry.name}
                  {entry.isMe && <span className="tiny muted"> (أنت)</span>}
                </span>
                <span className="num board-points">{entry.points}</span>
              </div>
            ))}
            <Link to="/leaderboard" className="btn btn-quiet btn-sm btn-block" style={{ marginTop: 10 }}>
              شوف الترتيب كامل
            </Link>
          </div>
        )}

      <div className="split" style={{ marginTop: 26 }}>
        <div>
          <SectionHead title="موادك" meta={data.subjects.length ? `${data.subjects.length} مادة` : undefined} link={<Link to="/subjects">كل المواد</Link>} />
          {hasContent ? (
            <div className="rows">
              {[...data.subjects]
                .sort((a, b) => {
                  if ((b.exams || 0) !== (a.exams || 0)) return (b.exams || 0) - (a.exams || 0)
                  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
                })
                .slice(0, 6)
                .map((subject) => (
                <Link
                  key={subject.id}
                  to={`/subjects/${subject.id}`}
                  className="row-item row-subject-id"
                  style={{ background: subjectTone(subject.name).wash, borderColor: subjectTone(subject.name).soft }}
                >
                  <span
                    className="row-glyph"
                    style={{ background: subjectTone(subject.name).soft, color: subjectTone(subject.name).ink }}
                    aria-hidden="true"
                  >
                    <SubjectGlyph name={subject.name} size={20} />
                  </span>
                  <span className="row-main">
                    <span className="row-title">
                      {subject.name}
                      {subject.code && <span className="badge">{subject.code}</span>}
                    </span>
                    <span className="row-meta">
                      <span>{subject.chapters} محاضرة</span>
                      <span>{subject.resources} ملف</span>
                      {subject.exams > 0 && <span>{subject.exams} امتحان</span>}
                    </span>
                  </span>
                  <span className="row-side">
                    {subject.attempts > 0 && <span>{subject.attempts} محاولة</span>}
                    <svg className="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState
                title="المنصة لسه بتتملى"
                text="مفيش مواد منشورة لحد الآن. أول ما تُضاف مادة من لوحة الإدارة هتظهر هنا بفصولها وملفاتها وامتحاناتها."
                action={
                  isStaff(user?.role) ? (
                    <Link className="btn" to="/admin/subjects">
                      أضف أول مادة
                    </Link>
                  ) : null
                }
                icon="book"
              />
            </div>
          )}

          <SectionHead title="آخر نشاط" />
          {data.activity.length ? (
            <div className="rows">
              {data.activity.map((item, index) => (
                <div key={index} className="row-item">
                  <span className="row-main">
                    <span className="row-title">
                      {ACTIVITY_LABELS[item.kind] || 'نشاط'}
                      {item.label && <span className="muted small"> · {item.label}</span>}
                    </span>
                    <span className="row-meta">
                      {item.subject_name && <span>{item.subject_name}</span>}
                      <span>{relativeTime(item.created_at)}</span>
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small">لسه مفيش نشاط مسجّل. افتح مادة أو ابدأ امتحان تدريب.</p>
          )}
          <SectionHead title="امتحانات متاحة" link={<Link to="/exams">كل الامتحانات</Link>} />
          {data.upcoming.length ? (
            <div className="rows">
              {data.upcoming.map((exam) => (
                <Link key={exam.id} to={`/exams/${exam.id}`} className="row-item">
                  <span className="row-main">
                    <span className="row-title">
                      {exam.title}
                      <Badge tone="accent">{EXAM_MODES[exam.mode] || 'امتحان'}</Badge>
                      {exam.taken > 0 && <Badge tone="ok">أدّيته {exam.taken} مرة</Badge>}
                    </span>
                    <span className="row-meta">
                      <span>{exam.subject_name}</span>
                      <span>{exam.question_count} سؤال</span>
                      <span>{minutesLabel(exam.duration_minutes)}</span>
                    </span>
                  </span>
                  <span className="row-side">
                    <span className="btn btn-ghost btn-sm">فتح</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="panel">
              <EmptyState title="لا توجد امتحانات منشورة" text="الامتحانات التي ينشرها فريق المحتوى ستظهر هنا مع مدتها وعدد أسئلتها." icon="exam" />
            </div>
          )}

        </div>

        <aside>
          <div className="panel" style={{ marginBottom: 16 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>الترم الحالي</div>
            {data.semester ? (
              <>
                <div style={{ fontSize: 16, fontWeight: 500 }}>{data.semester.name}</div>
                <div className="muted small">{data.semester.year_name}</div>
              </>
            ) : (
              <p className="panel-note">لم يُحدَّد ترم حالي من لوحة الإدارة بعد.</p>
            )}
            {data.performance.length > 0 && (
              <>
                <div className="divider" />
                <div className="eyebrow" style={{ marginBottom: 10 }}>متوسطاتك حسب المادة</div>
                {data.performance.map((row) => (
                  <div key={row.id} style={{ marginBottom: 10 }}>
                    <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                      <span>{row.name}</span>
                      <span className="num muted">{formatPercent(row.avg_percent)}</span>
                    </div>
                    <div className="bar" style={{ marginTop: 4 }}>
                      <span style={{ width: `${Math.min(100, row.avg_percent)}%` }} />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          {data.announcements.length > 0 && (
            <div className="panel" style={{ marginBottom: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>إعلانات</div>
              {data.announcements.map((item) => (
                <div key={item.id} style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{item.title}</div>
                  {item.body && <div className="panel-note" style={{ marginTop: 2 }}>{item.body}</div>}
                  <div className="tiny muted" style={{ marginTop: 2 }}>{relativeTime(item.published_at)}</div>
                </div>
              ))}
            </div>
          )}

          {data.suggested.length > 0 && (
            <div className="panel" style={{ marginBottom: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>مقترح لك للمراجعة</div>
              {data.suggested.map((item) => (
                <button
                  key={item.id}
                  className="row-item clickable"
                  style={{ padding: '8px 0', borderTop: '1px solid var(--line)', background: 'none', border: 0, textAlign: 'inherit', width: '100%', font: 'inherit', color: 'inherit', cursor: 'pointer' }}
                  onClick={() => openResource(item.id, push)}
                >
                  <span className="row-main">
                    <span className="row-title" style={{ fontSize: 13.5 }}>{item.title}</span>
                    <span className="row-meta">
                      <span>{item.subject_name}</span>
                      {item.chapter_title && <span>{item.chapter_title}</span>}
                    </span>
                  </span>
                </button>
              ))}
              <p className="panel-note" style={{ marginTop: 8 }}>مبني على أضعف الفصول عندك في الامتحانات.</p>
            </div>
          )}

        </aside>
      </div>
    </>
  )
}
