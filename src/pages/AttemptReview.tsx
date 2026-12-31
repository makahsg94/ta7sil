import { EssayAudio } from '../components/VoiceExplain'
import { StemText } from '../components/StemText'
import { useEffect, useState } from 'react'
import { useAuth } from '../lib/session'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { HeroCard, HeroStats } from '../components/ProHero'
import { DIFFICULTY, QUESTION_TYPES, formatDateTime, formatPercent } from '../lib/format'
import { Badge, Icon, Loading, PageHead, Progress } from '../components/ui'

type Review = {
  attempt: {
    id: string
    title: string
    subjectName: string
    subjectId: string
    mode: string
    score: number
    maxScore: number
    percent: number
    passed: number | null
    needsManual: number
    startedAt: string
    submittedAt: string
    passScore: number
  }
  questions: {
    id: string
    type: string
    text: string
    explanation?: string
    explanationAudio?: string | null
    difficulty: string
    points: number
    answer: any
    isCorrect: number | null
    pointsAwarded: number
    feedback?: string
    options: { id: string; text: string; isCorrect: boolean }[]
    pairs: { id: string; left_text: string; right_text: string }[]
  }[]
}

export function AttemptReviewPage() {
  const { user } = useAuth()
  const { id } = useParams()
  const [data, setData] = useState<Review | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    api
      .get<Review>(`/attempts/${id}/review`)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [id])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  /* الطالب بيشوف مراجعة إجاباته وإيه الصح وإيه الغلط بعد التسليم، لكن من غير أي درجة:
     لا درجة كلية ولا نسبة ولا نجاح/رسوب ولا مجموع صحيح/خطأ. الدرجة تفضل في السجلات والمتصدرين. */
  if (user?.role === 'student') {
    return (
      <>
        <PageHead title={data.attempt.title} sub={`${data.attempt.subjectName} · ${formatDateTime(data.attempt.submittedAt)}`} />
        <HeroCard
          eyebrow="مراجعة بعد التسليم"
          title="إجاباتك سؤال بسؤال"
          sub="كل سؤال بإجابتك، والصحيح، والتفسير. الدرجة مش بتتعرض هنا."
          chips={['إجابتك', 'الإجابة الصحيحة', 'التفسير']}
          footer={
            <HeroStats
              items={[
                { label: 'أسئلة الامتحان', value: String(data.questions.length) },
                { label: 'معلّق للمراجعة', value: String(data.questions.filter((q) => q.isCorrect === null).length) },
                { label: 'المادة', value: data.attempt.subjectName },
                { label: 'تاريخ التسليم', value: formatDateTime(data.attempt.submittedAt).split('·')[0].trim() },
              ]}
            />
          }
        />
        {data.questions.map((question, index) => {
          const answer = question.answer
          const chosenIds: string[] = answer?.optionId ? [answer.optionId] : Array.isArray(answer?.optionIds) ? answer.optionIds : []
          const mapping = answer?.mapping || {}
          /* السؤال المتروك مش سؤال غلط: بنفصله بصريًا وبنسيب له سطر واضح */
          const answered =
            question.type === 'matching'
              ? Object.values(mapping).some((value) => value && String(value).trim())
              : question.type === 'short_answer'
                ? Boolean(answer?.text && String(answer.text).trim())
                : chosenIds.length > 0
          return (
            <div className={`q-card${answered ? '' : ' q-card-blank'}`} key={question.id}>
              <div className="q-head">
                <span className="q-num">سؤال {index + 1}</span>
                <Badge>{QUESTION_TYPES[question.type] || 'سؤال'}</Badge>
                {!answered && <Badge tone="warn">متروك</Badge>}
                {answered && question.isCorrect === 1 && <Badge tone="ok">صح</Badge>}
                {answered && question.isCorrect === 0 && <Badge tone="danger">غلط</Badge>}
                {answered && question.isCorrect === null && <Badge tone="warn">معلّق</Badge>}
              </div>
              <StemText text={question.text} />
              <div style={{ marginTop: 12 }}>
                {question.type === 'matching' ? (
                  <div className="rows" style={{ border: 0 }}>
                    {question.pairs.map((pair) => {
                      const given = mapping[pair.id]
                      const ok = given && String(given).trim() === String(pair.right_text).trim()
                      return (
                        <div key={pair.id} className="row-item" style={{ padding: '8px 0' }}>
                          <span className="row-main small">{pair.left_text}</span>
                          <span className="row-side">
                            <span className="small" style={{ color: ok ? 'var(--ok)' : 'var(--danger)' }}>
                              {given || 'بدون إجابة'}
                            </span>
                            {!ok && <span className="small muted">الصحيح: {pair.right_text}</span>}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : question.type === 'short_answer' ? (
                  <div>
                    <div className="small">
                      <span className="muted">إجابتك: </span>
                      {answer?.text ? answer.text : <span className="muted">—</span>}
                    </div>
                    {question.options.filter((o) => o.isCorrect).length > 0 && (
                      <div className="small muted" style={{ marginTop: 4 }}>
                        الإجابة الصحيحة: {question.options.filter((o) => o.isCorrect).map((o) => o.text).join(' / ')}
                      </div>
                    )}
                  </div>
                ) : question.type === 'true_false' ? (
                  <div className="tf-row">
                    {question.options.map((option) => {
                      const isChosen = chosenIds.includes(option.id)
                      const cls = `tf-btn${option.isCorrect ? ' tf-correct' : isChosen ? ' tf-wrong' : ''}`
                      return (
                        <div key={option.id} className={cls}>
                          <span>{option.text}</span>
                          {isChosen && <span className="tiny"> · إجابتك</span>}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  question.options.map((option) => {
                    const isChosen = chosenIds.includes(option.id)
                    const cls = option.isCorrect ? 'opt correct' : isChosen ? 'opt wrong' : 'opt'
                    return (
                      <div key={option.id} className={cls} style={{ cursor: 'default' }}>
                        <span className="opt-text">
                          {option.text}
                          {isChosen && <span className="tiny muted"> · إجابتك</span>}
                        </span>
                        {option.isCorrect && <Icon name="check" className="chev" />}
                      </div>
                    )
                  })
                )}
              </div>
              {!answered && <div className="q-blank-note">سيبته فاضي</div>}
              {question.explanation && (
                <div className="explain">
                  <strong className="small">التفسير: </strong>
                  {question.explanation}
                </div>
              )}
              {question.type === 'short_answer' && <EssayAudio audioUrl={question.explanationAudio} />}
              {answered && question.isCorrect === null && <div className="tiny" style={{ marginTop: 8, color: 'var(--amber)' }}>في انتظار تصحيح يدوي.</div>}
            </div>
          )
        })}
        <div className="row" style={{ gap: 10, marginTop: 18 }}>
          <Link className="btn" to="/exams">الامتحانات</Link>
          <Link className="btn btn-ghost" to={`/subjects/${data.attempt.subjectId}`}>صفحة المادة</Link>
        </div>
      </>
    )
  }

  const { attempt, questions } = data
  const correct = questions.filter((q) => q.isCorrect === 1).length
  const wrong = questions.filter((q) => q.isCorrect === 0).length
  const pending = questions.filter((q) => q.isCorrect === null).length

  return (
    <>
      <PageHead
        title={attempt.title}
        sub={`${attempt.subjectName} · ${formatDateTime(attempt.submittedAt)}`}
        actions={
          <Link className="btn btn-ghost" to={`/subjects/${attempt.subjectId}`}>
            صفحة المادة
          </Link>
        }
      />

      <div className="stat-row" style={{ marginBottom: 8 }}>
        <div className="stat">
          <div className="stat-label">الدرجة</div>
          <div className="stat-value num">
            {attempt.score} <small>/ {attempt.maxScore}</small>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">النسبة</div>
          <div className="stat-value num">{formatPercent(attempt.percent)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">الحالة</div>
          <div className="stat-value" style={{ fontSize: 16 }}>
            {attempt.needsManual > 0 ? <Badge tone="warn">قيد التصحيح اليدوي</Badge> : attempt.passed ? <Badge tone="ok">ناجح</Badge> : <Badge tone="danger">لم ينجح</Badge>}
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">صحيح / خطأ / معلّق</div>
          <div className="stat-value num" style={{ fontSize: 18 }}>
            {correct} / {wrong} / {pending}
          </div>
        </div>
      </div>
      <div style={{ margin: '14px 0 26px' }}>
        <Progress value={attempt.percent} tone={attempt.passed === 0 ? 'danger' : undefined} />
        <div className="tiny muted" style={{ marginTop: 6 }}>
          درجة النجاح {attempt.passScore}٪
        </div>
      </div>

      <div className="section-head">
        <h2>مراجعة الأسئلة</h2>
        <span className="meta">{questions.length} سؤال</span>
      </div>

      {questions.map((question, index) => {
        const answer = question.answer
        const chosenIds: string[] = answer?.optionId ? [answer.optionId] : Array.isArray(answer?.optionIds) ? answer.optionIds : []
        const mapping = answer?.mapping || {}
        return (
          <div className="q-card" key={question.id}>
            <div className="q-head">
              <span className="q-num">سؤال {index + 1}</span>
              <Badge>{QUESTION_TYPES[question.type] || 'سؤال'}</Badge>
              <Badge>{DIFFICULTY[question.difficulty] || 'متوسط'}</Badge>
              <span className="q-num num" style={{ marginInlineStart: 'auto' }}>
                {question.pointsAwarded} / {question.points}
              </span>
            </div>
            <StemText text={question.text} />

            <div style={{ marginTop: 12 }}>
              {question.type === 'matching' ? (
                <div className="rows" style={{ border: 0 }}>
                  {question.pairs.map((pair) => {
                    const given = mapping[pair.id]
                    const ok = given && String(given).trim() === String(pair.right_text).trim()
                    return (
                      <div key={pair.id} className="row-item" style={{ padding: '8px 0' }}>
                        <span className="row-main small">{pair.left_text}</span>
                        <span className="row-side">
                          <span className="small" style={{ color: ok ? 'var(--ok)' : 'var(--danger)' }}>
                            {given || 'بدون إجابة'}
                          </span>
                          {!ok && <span className="small muted">الصحيح: {pair.right_text}</span>}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ) : question.type === 'short_answer' ? (
                <div>
                  <div className="small">
                    <span className="muted">إجابتك: </span>
                    {answer?.text ? answer.text : <span className="muted">—</span>}
                  </div>
                  {question.options.filter((o) => o.isCorrect).length > 0 && (
                    <div className="small muted" style={{ marginTop: 4 }}>
                      الإجابة الصحيحة: {question.options.filter((o) => o.isCorrect).map((o) => o.text).join(' / ')}
                    </div>
                  )}
                  {question.feedback && <div className="small" style={{ marginTop: 6, color: 'var(--accent-strong)' }}>ملاحظة المصحح: {question.feedback}</div>}
                </div>
              ) : (
                question.options.map((option) => {
                  const isChosen = chosenIds.includes(option.id)
                  const cls = option.isCorrect ? 'opt correct' : isChosen ? 'opt wrong' : 'opt'
                  return (
                    <div key={option.id} className={cls} style={{ cursor: 'default' }}>
                      <span className="opt-text">
                        {option.text}
                        {isChosen && <span className="tiny muted"> · إجابتك</span>}
                      </span>
                      {option.isCorrect && <Icon name="check" className="chev" />}
                    </div>
                  )
                })
              )}
            </div>

            {question.explanation && (
              <div className="explain">
                <strong className="small">التفسير: </strong>
                {question.explanation}
              </div>
            )}
            {question.isCorrect === null && <div className="tiny" style={{ marginTop: 8, color: 'var(--amber)' }}>في انتظار تصحيح يدوي.</div>}
          </div>
        )
      })}
    </>
  )
}
