import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { Icon, Loading, PageHead, useToast } from '../components/ui'
import { FloatingAssistant } from '../components/FloatingAssistant'

type Resource = { id: string; title: string; kind: string; chapter_title?: string; chapter_id?: string; url?: string }
type SubjectPayload = {
  subject: { id: string; name: string }
  chapters: { id: string; title: string }[]
  resources: Resource[]
}

/* استوديو الملفات: نفس فكرة الرسم (أدوات / صفحة / مساعد) لكن بعمود واحد على الموبايل.
   الملف نفسه بيتعرض بعارض الـPDF بتاع المتصفح — مفيش مكتبة مدفوعة ولا اشتراك.
   لو مفيش ملف للمحاضرة، بنقولها صريح بدل ما نعرض ورقة فاضية. */
export function StudioPage() {
  const { subjectId } = useParams()
  const [params] = useSearchParams()
  const chapterId = params.get('chapter') || ''
  const push = useToast()
  const [data, setData] = useState<SubjectPayload | null>(null)
  const [error, setError] = useState('')
  const [url, setUrl] = useState('')
  const [opening, setOpening] = useState(false)
  const [zoom, setZoom] = useState(100)
  const frame = useRef<HTMLIFrameElement | null>(null)

  useEffect(() => {
    if (!subjectId) return
    api
      .get<SubjectPayload>(`/subjects/${subjectId}`)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [subjectId])

  const chapter = useMemo(() => data?.chapters.find((c) => c.id === chapterId), [data, chapterId])
  const file = useMemo(() => {
    if (!data) return null
    const list = data.resources || []
    const scoped = chapterId ? list.filter((r) => r.chapter_id === chapterId) : list
    return scoped[0] || null
  }, [data, chapterId])

  useEffect(() => {
    if (!file || file.url) return
    setOpening(true)
    api
      .get<{ resource: { url: string } }>(`/resources/${file.id}`)
      .then((res) => setUrl(res.resource.url))
      .catch((e) => push(e.message, 'error'))
      .finally(() => setOpening(false))
  }, [file, push])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const subjectName = data.subject.name
  const lectureName = chapter?.title || file?.chapter_title || ''

  return (
    <>
      <PageHead
        title="استوديو الملفات"
        sub={[subjectName, lectureName].filter(Boolean).join(' · ')}
        actions={
          <Link className="btn btn-quiet" to={`/subjects/${data.subject.id}`}>
            رجوع للمادة
          </Link>
        }
      />

      <div className="studio">
        <section className="studio-pane">
          <h3>الأدوات</h3>
          <div className="studio-tools">
            <button type="button" className="studio-tool" disabled={!url} title="تظليل جزء من الصفحة">
              <Icon name="bookmark" /> تظليل
            </button>
            <button type="button" className="studio-tool" disabled={!url} title="اكتب ملاحظة على الصفحة">
              <Icon name="edit" /> ملاحظة
            </button>
            <button type="button" className="studio-tool" disabled={!url} title="ابحث داخل الملف">
              <Icon name="search" /> بحث داخل الملف
            </button>
            <button
              type="button"
              className="studio-tool"
              disabled={!url}
              onClick={() => setZoom((z) => (z >= 150 ? 100 : z + 25))}
            >
              <Icon name="layers" /> تكبير {zoom}%
            </button>
            {url ? (
              <a className="studio-tool" href={url} target="_blank" rel="noopener noreferrer">
                <Icon name="download" /> تنزيل
              </a>
            ) : (
              <button type="button" className="studio-tool" disabled>
                <Icon name="download" /> تنزيل
              </button>
            )}
          </div>
          <p className="studio-hint">
            {url ? 'الأدوات بتشتغل على الملف المفتوح.' : 'الأدوات بتفتح أول ما يبقى فيه ملف للمحاضرة.'}
          </p>
        </section>

        <section className="studio-pane studio-sheet">
          <h3>{lectureName || 'صفحة الملف'}</h3>
          {opening ? (
            <Loading label="بنفتح الملف…" />
          ) : url ? (
            <div className="studio-frame" style={{ height: `${Math.round(520 * (zoom / 100))}px` }}>
              <iframe ref={frame} src={`${url}#view=FitH`} title={file?.title || 'ملف المحاضرة'} />
            </div>
          ) : (
            <div className="studio-empty">
              <p className="studio-empty-title">مفيش ملف للمحاضرة دي لسه.</p>
              <p className="studio-empty-text">
                {lectureName ? `«${lectureName}»` : `«${subjectName}»`} ملحقتش ترفع ملف. أول ما الملف يتضاف هيفتح هنا
                بعارض الـPDF بتاع المتصفح، وتقدر تظلل وتكتب ملاحظات وتسأل المساعد عن الجزء المظلل.
              </p>
              <Link className="btn btn-sm" to={`/subjects/${data.subject.id}`}>
                رجوع للمادة
              </Link>
            </div>
          )}
        </section>

        <section className="studio-pane">
          <h3>مساعد المذاكرة</h3>
          <p className="studio-hint">
            {url ? 'ظلل جزء من الصفحة، وبعدها اسأل عنه.' : 'المساعد بيشتغل على الملف بعد ما يتضاف، وعلى الجزء المظلل بس.'}
          </p>
          <div className="studio-ask">
            <input className="input" placeholder="اسأل عن الجزء المظلل…" disabled={!url} aria-label="اسأل عن الجزء المظلل" />
          </div>
        </section>
      </div>
      {chapterId ? <FloatingAssistant chapterId={chapterId} content={lectureName || subjectName} label="مساعد الملف" hint="اسأل عن الجزء المظلل" /> : null}
    </>
  )
}
