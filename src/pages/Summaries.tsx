import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Badge, EmptyState, Icon, Loading, PageHead, SectionHead } from '../components/ui'
import raw from '../data/summaries.json'
import { SubjectGlyph, subjectTone, compareSubjects } from '../components/SubjectGlyph'

type Idea = { title: string; gist: string }
type Lecture = { id: string; title: string; source: string; sections: Idea[] }
type Book = { id: string; name: string; lectures: Lecture[] }

const BOOKS = (raw as { subjects: Book[] }).subjects

/* only subjects whose summary shape the owner has approved are shown in full */
export const PUBLISHED_SUMMARY_IDS: string[] = [
  '62285d22-8b5c-44af-a080-2852075310a2', // قانون — ١٢ محاضرة / ٨٣ فكرة
  '6c676e9d-c3b9-4f31-910e-c19402f7248a', // إنجليزي — ٦ محاضرات / ٤١ فكرة
  '0a3a37bf-2716-4bcc-91f1-49c8193cfba3', // حاسب آلي — ٥ محاضرات / ٧٨ فكرة
  'fad5754d-17a7-4db9-856d-fa526944e69a', // محاسبة مالية — ٦ محاضرات / ٣٢ فكرة
  '0b46f5c8-0fb0-4169-a6b5-4674685b61f3', // إدارة أعمال — ٦ محاضرات / ٤٥ فكرة
]

const PUBLISHED = PUBLISHED_SUMMARY_IDS

const ideasOf = (book: Book) => book.lectures.reduce((sum, lecture) => sum + lecture.sections.length, 0)

function useSubjectNames() {
  const [names, setNames] = useState<{ id: string; name: string; chapters: number; exams?: number }[]>([])
  useEffect(() => {
    api
      .get<{ subjects: { id: string; name: string; chapters: number; exams?: number }[] }>('/subjects')
      .then((res) => setNames(res.subjects))
      .catch(() => setNames([]))
  }, [])
  return names
}

export function SummariesPage() {
  const subjects = useSubjectNames()
  const examCount = (name: string) => subjects.find((row) => row.name === name)?.exams || 0
  /* نفس المقارن المستخدم في /subjects وصفحة الامتحانات والداشبورد */
  const published = BOOKS.filter((book) => PUBLISHED.includes(book.id)).sort((a, b) =>
    compareSubjects({ name: a.name, exams: examCount(a.name) }, { name: b.name, exams: examCount(b.name) }),
  )
  const pending = useMemo(() => {
    const known = BOOKS.filter((book) => !PUBLISHED.includes(book.id)).map((book) => book.id)
    const rest = subjects.filter((subject) => !PUBLISHED.includes(subject.id) && !known.includes(subject.id))
    const ready = BOOKS.filter((book) => !PUBLISHED.includes(book.id))
    return [
      ...ready.map((book) => ({ id: book.id, name: book.name, note: 'الملخص جاهز وفي انتظار الاعتماد', ready: true })),
      ...rest.map((subject) => ({
        id: subject.id,
        name: subject.name,
        note: subject.chapters ? 'الملخص قيد الإعداد' : 'لا توجد محاضرات منشورة بعد',
        ready: false,
      })),
    ]
  }, [subjects])

  return (
    <>
      <PageHead title="الملخصات" sub="ملخص كل مادة مبني على محاضراتها نفسها — أهم فكرة في كل جزء، من غير أي إضافة على المحتوى." />

      <SectionHead title="جاهزة" meta={`${published.length} مادة`} />
      <div className="sum-grid">
        {published.map((book) => (
          <Link
            key={book.id}
            to={`/summaries/${book.id}`}
            className="sum-card sum-card-id"
            style={{ background: subjectTone(book.name).wash, borderColor: subjectTone(book.name).soft }}
          >
            <span className="sum-card-top">
              <span
                className="head-glyph"
                style={{ background: subjectTone(book.name).soft, color: subjectTone(book.name).ink }}
                aria-hidden="true"
              >
                <SubjectGlyph name={book.name} size={18} />
              </span>
              <span className="sum-card-name">{book.name}</span>
              <span className="sum-card-arrow">
                <Icon name="arrow" size={16} />
              </span>
            </span>
            <span className="sum-card-meta">
              <Badge tone="accent">{book.lectures.length} محاضرة</Badge>
              <span className="small muted">{ideasOf(book)} فكرة أساسية</span>
            </span>
            <span className="sum-card-last">آخر محاضرة: {book.lectures[book.lectures.length - 1]?.title}</span>
          </Link>
        ))}
      </div>

      <SectionHead title="باقي المواد" meta={`${pending.length} مادة`} />
      <div className="panel">
        {pending.length === 0 && <EmptyState title="كل المواد جاهزة" icon="check" />}
        {pending.map((item, index) => (
          <div key={item.id} className="sum-row" style={index ? { borderTop: '1px solid var(--line)' } : undefined}>
            <span className="sum-row-name">{item.name}</span>
            <span className="small muted">{item.note}</span>
          </div>
        ))}
      </div>
    </>
  )
}

export function SubjectSummaryPage() {
  const { id } = useParams()
  const book = BOOKS.find((entry) => entry.id === id)
  const published = !!book && PUBLISHED.includes(book.id)

  if (!book) {
    return (
      <>
        <PageHead title="الملخصات" />
        <div className="panel">
          <EmptyState
            title="الملخص لسه مش منشور"
            text="الملخصات تُبنى من محاضرات المادة نفسها، وتظهر هنا أول ما تُنشر."
            action={
              <Link className="btn btn-ghost" to="/summaries">
                <Icon name="arrow" />
                كل الملخصات
              </Link>
            }
          />
        </div>
      </>
    )
  }

  if (!published) return <Loading label="الملخص قيد الاعتماد…" />

  return (
    <>
      <PageHead
        title={`ملخص ${book.name}`}
        sub={`${book.lectures.length} محاضرة · ${ideasOf(book)} فكرة أساسية — من محاضرات المادة نفسها، بلا إضافات`}
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${book.id}`}>
            <Icon name="arrow" />
            صفحة المادة
          </Link>
        }
      />

      <div className="anchor-nav anchor-nav-scroll">
        {book.lectures.map((lecture, index) => (
          <a key={lecture.id} href={`#lecture-${index + 1}`} className="chip">
            محاضرة{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate', marginInlineStart: 3 }}>
              {index + 1}
            </span>
          </a>
        ))}
      </div>

      {book.lectures.map((lecture, index) => (
        <section key={lecture.id} id={`lecture-${index + 1}`} className="panel sum-lecture">
          <div className="sum-lecture-head">
            <div>
              <div className="row-title">
                <span className="sum-num" dir="ltr">
                  {index + 1}
                </span>
                {lecture.title}
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                {lecture.source}
              </div>
            </div>
            <Badge>{lecture.sections.length} فكرة</Badge>
          </div>
          <ol className="sum-list">
            {lecture.sections.map((idea) => (
              <li key={idea.title}>
                <span className="sum-key">{idea.title}</span>
                <span className="sum-gist">{idea.gist}</span>
              </li>
            ))}
          </ol>
          <div className="sum-lecture-foot">
            <Link className="chip" to={`/chapters/${lecture.id}/board`}>
              <Icon name="play" size={14} />
              سبورة المحاضرة
            </Link>
            <Link className="chip" to={`/subjects/${book.id}/chapters/${lecture.id}`}>
              المحاضرة كاملة
            </Link>
          </div>
        </section>
      ))}
    </>
  )
}
