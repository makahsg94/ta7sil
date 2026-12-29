import { Ctx, fail, json, readJson, str } from './http'
import { firstAttemptsSql } from './scoring'
import { requireUser } from './auth'

type Add = (method: string, pattern: string, handler: (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>) => void

/** Arabic normalisation: diacritics, alef/ya/ta-marbuta variants, tatweel. */
function normalise(text: string) {
  return String(text || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

const STOP = new Set([
  'اشرحلي', 'اشرح', 'ايه', 'إيه', 'يعني', 'معني', 'معنى', 'ازاي', 'إزاي', 'فين', 'عايز', 'عاوز', 'ممكن',
  'من', 'في', 'على', 'عن', 'الي', 'علي', 'هو', 'هي', 'ده', 'دي', 'دا', 'اللي', 'كل', 'بس', 'ولا', 'او', 'أو',
  'و', 'ثم', 'ما', 'لا', 'نعم', 'لو', 'كان', 'كانت', 'يكون', 'ان', 'أن', 'إن', 'مع', 'بين', 'عند', 'هنا', 'ليا',
])

function tokens(question: string) {
  return normalise(question)
    .split(' ')
    .filter((word) => word.length >= 3 && !STOP.has(word))
}

/** The platform's own answers, written from what the site actually does. */
const HELP: { keys: string[]; answer: string; links: { label: string; to: string }[] }[] = [
  {
    keys: ['اوفلاين', 'تنزيل', 'انزل', 'تحميل', 'نزله', 'بدون نت', 'بدون انترنت'],
    answer:
      'تقدر تنزّل المحاضرة وتفتحها من غير إنترنت: افتح المحاضرة، واضغط «نزّل المحاضرة» جنب عنوانها. الزر بيحمّل صوت السبورة ونص المحاضرة على جهازك، وبعدها الزر بيقول «محفوظة أوفلاين». بعد كده السبورة بتشتغل بالصوت والنص من غير نت، والملخصات كمان شغالة أوفلاين. اللي محتاج نت دايمًا: الامتحانات وتسجيل الدخول وغرف الدراسة. ولو عايز تمسح المحاضرة من التخزين، فيه زر «امسح من التخزين» جنبها.',
    links: [
      { label: 'المواد', to: '/subjects' },
      { label: 'الملخصات', to: '/summaries' },
    ],
  },
  {
    keys: ['روم', 'رومز', 'غرفه', 'غرف', 'دراسه جماعيه', 'مذاكره مع'],
    answer:
      'غرف الدراسة: من القايمة الجانبية افتح «غرف الدراسة». تقدر تفتح غرفة باسمها والمادة وعدد الأشخاص (الافتراضي 8)، أو تدخل بكود من صاحب الغرفة أو من لينك المشاركة. جوه الغرفة فيه الموجودين دلوقتي، شات، ومؤقت 25 دقيقة شغل و5 بريك — صاحب الغرفة بس هو اللي يبدأ ويوقف ويصفّر، وكل الموجودين بيشوفوا نفس العد. وصاحب الغرفة يقدر يفتح محاضرة للكل، فتتفتح عند الجميع على السبورة. الغرفة بتتقفل لوحدها لما آخر واحد يخرج.',
    links: [{ label: 'غرف الدراسة', to: '/rooms' }],
  },
  {
    keys: ['سبوره', 'بورد', 'الشرح بالصوت', 'الصوت'],
    answer:
      'السبورة هي شرح المحاضرة وهو بيتكتب قدامك خطوة خطوة، وفي نفس الوقت الصوت بيقرأ اللي بيتكتب، والكتابة ماشية مع الصوت. بتفتحها من زر «السبورة» فوق صفحة المحاضرة. فيها تشغيل وإيقاف، السابق والتالي، وقايمة أجزاء تقدر تنط منها لأي جزء، وزرار «الصوت شغال / الصوت مقفول». المحاضرات المنزّلة بتشتغل بالصوت أوفلاين.',
    links: [{ label: 'المواد', to: '/subjects' }],
  },
  {
    keys: ['درجاتي', 'نتايج', 'نتائج', 'درجات', 'امتحاناتي', 'مستواي', 'ادائي'],
    answer:
      'درجاتك ونتايجك في صفحة «أدائي»: بتلاقي فيها نسبة كل مادة، أحسن درجة، والامتحانات اللي خلصتها. وكل امتحان ليه صفحة نتيجة بتفصيل الأسئلة والتصحيح، وتقدر تراجع إجاباتك سؤال سؤال.',
    links: [
      { label: 'أدائي', to: '/analytics' },
      { label: 'الامتحانات', to: '/exams' },
    ],
  },
  {
    keys: ['ملخص', 'ملخصات', 'summary'],
    answer:
      'الملخصات في صفحة «الملخصات»: لكل مادة ملخص مبني على محاضراتها نفسها — أهم فكرة في كل جزء من كل محاضرة، مع لينكات للسبورة والمحاضرة الكاملة. الملخصات بتشتغل أوفلاين بعد أول زيارة.',
    links: [{ label: 'الملخصات', to: '/summaries' }],
  },
  {
    keys: ['ذاكر', 'امتحن', 'مراجعه', 'مراجعة', 'بنك الاسئله', 'اسئله'],
    answer:
      'على صفحة المادة فيه «ذاكر وامتحن» (المراجعة + امتحان 1 و2 و3) و«مراجعة المادة» اللي فيها خريطة المادة وأهم التعريفات وبنك الأسئلة. الامتحانات التدريبية بتتصحح فورًا وبتوريك الإجابة الصح والشرح، وتقدر تعيد الأسئلة اللي غلطت فيها.',
    links: [
      { label: 'المواد', to: '/subjects' },
      { label: 'الامتحانات', to: '/exams' },
    ],
  },
  {
    keys: ['تثبيت', 'ثبت', 'تطبيق', 'install', 'الشاشه الرئيسيه'],
    answer:
      'تقدر تثبّت المنصة كتطبيق على الموبايل: من المتصفح اختار «إضافة إلى الشاشة الرئيسية» (سفاري: زرار المشاركة ثم Add to Home Screen)، أو من زر «ثبّت المنصة» اللي بيظهر في الشريط العلوي. بعد التثبيت بتفتح كتطبيق مستقل، وبعد أول زيارة بتشتغل أوفلاين للمحتوى المنزّل.',
    links: [],
  },
  {
    keys: ['حساب', 'باسورد', 'كلمه السر', 'تسجيل', 'دخول'],
    answer:
      'الدخول باسم المستخدم وكلمة السر، من غير إيميل. لو نسيت كلمة السر، صفحة «نسيت كلمة السر» بتوريك الخطوات. تقدر تعدّل بياناتك من «حسابي».',
    links: [{ label: 'حسابي', to: '/profile' }],
  },
]

type Section = { index: number; title: string; body: string }

function sectionsOf(content: string): Section[] {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n')
  const out: Section[] = []
  let current: Section = { index: 0, title: '', body: '' }
  const buffer: string[] = []
  const flush = () => {
    current.body = buffer.join('\n').trim()
    if (current.body) out.push({ ...current, index: out.length })
    buffer.length = 0
  }
  for (const line of lines) {
    const heading = line.match(/^##\s+(.*)$/)
    if (heading) {
      flush()
      current = { index: 0, title: heading[1].trim(), body: '' }
      continue
    }
    buffer.push(line)
  }
  flush()
  return out
}

function snippetFor(body: string, words: string[]) {
  const clean = body
    .replace(/^[-*]\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  const normalisedBody = normalise(clean)
  let at = -1
  for (const word of words) {
    const index = normalisedBody.indexOf(word)
    if (index >= 0 && (at < 0 || index < at)) at = index
  }
  if (at < 0) return clean.slice(0, 260)
  const start = Math.max(0, at - 90)
  return `${start > 0 ? '…' : ''}${clean.slice(start, start + 300)}…`
}

export function handleAssistantRoutes(add: Add) {
  add('GET', 'assistant/me', async (ctx) => {
    const user = requireUser(ctx)
    const row: any = await ctx.env.DB.prepare('SELECT avatar FROM users WHERE id = ?').bind(user.id).first()
    let avatar: any = null
    try {
      avatar = row?.avatar ? JSON.parse(row.avatar) : null
    } catch {
      avatar = null
    }
    return json({ avatar })
  })

  add('POST', 'assistant/avatar', async (ctx) => {
    const user = requireUser(ctx)
    const body = await readJson(ctx.req)
    const avatar = body.avatar && typeof body.avatar === 'object' ? body.avatar : null
    if (!avatar) return fail('الشكل غير صالح', 400)
    await ctx.env.DB.prepare('UPDATE users SET avatar = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(avatar).slice(0, 800), new Date().toISOString(), user.id)
      .run()
    return json({ ok: true })
  })

  add('POST', 'assistant/ask', async (ctx) => {
    const user = requireUser(ctx)
    const body = await readJson(ctx.req)
    const question = str(body.question, 'السؤال', { max: 400 })
    if (!question) return fail('اكتب سؤالك', 400)
    const subjectId = str(body.subject_id, 'المادة', { optional: true, max: 60 }) || null
    const words = tokens(question)

    const help = HELP.find((entry) => entry.keys.some((key) => normalise(question).includes(normalise(key))))
    const wantsContent = words.length > 0

    if (help && (!wantsContent || help.keys.some((key) => normalise(question).includes(normalise(key))))) {
      return json({
        kind: 'help',
        answer: help.answer,
        links: help.links,
        passages: [],
        suggestions: [],
      })
    }

    if (!words.length) {
      return json({
        kind: 'none',
        answer: 'مش فاهم السؤال. اكتبلي اسم الموضوع اللي عايز تشرحه، أو اسألني عن حاجة في المنصة نفسها.',
        passages: [],
        suggestions: [],
        links: [],
      })
    }

    const chapters: any = await ctx.env.DB.prepare(
      `SELECT c.id, c.title, c.content, s.id AS subject_id, s.name AS subject_name
         FROM chapters c JOIN subjects s ON s.id = c.subject_id
        WHERE c.status = 'published' AND s.status = 'published' ${subjectId ? 'AND s.id = ?' : ''}`,
    )
      .bind(...(subjectId ? [subjectId] : []))
      .all()

    const scored: { chapter: any; section: Section; score: number }[] = []
    for (const chapter of chapters.results || []) {
      const sections = sectionsOf(chapter.content || '')
      const whole = normalise(`${chapter.title} ${chapter.content || ''}`)
      for (const section of sections) {
        const haystack = normalise(`${chapter.title} ${section.title} ${section.body}`)
        let score = 0
        for (const word of words) {
          if (haystack.includes(word)) score += 2
          if (normalise(section.title).includes(word)) score += 3
        }
        if (whole.includes(normalise(question))) score += 4
        if (score > 0) scored.push({ chapter, section, score })
      }
    }
    scored.sort((a, b) => b.score - a.score)

    if (!scored.length) {
      return json({
        kind: 'none',
        answer:
          'السؤال ده مش موجود في محتوى المنهج ولا في إرشادات المنصة، ومش هألف إجابة. جرّب تسألني عن موضوع من محاضراتك، أو عن طريقة استخدام المنصة.',
        passages: [],
        suggestions: [],
        links: [],
      })
    }

    const top = scored.slice(0, 3).map((hit) => ({
      chapterId: hit.chapter.id,
      chapterTitle: hit.chapter.title,
      subjectId: hit.chapter.subject_id,
      subjectName: hit.chapter.subject_name,
      sectionIndex: hit.section.index + 1,
      sectionTitle: hit.section.title || 'مقدمة',
      snippet: snippetFor(hit.section.body, words),
      boardUrl: `/chapters/${hit.chapter.id}/board?sec=${hit.section.index + 1}`,
      lectureUrl: `/subjects/${hit.chapter.subject_id}/chapters/${hit.chapter.id}`,
    }))

    return json({
      kind: 'content',
      answer: `لقيت الكلام ده في ${top[0].subjectName} — ${top[0].chapterTitle}، جزء «${top[0].sectionTitle}».`,
      passages: top,
      suggestions: scored.slice(3, 6).map((hit) => ({
        chapterId: hit.chapter.id,
        chapterTitle: hit.chapter.title,
        sectionTitle: hit.section.title,
      })),
      links: [],
    })
  })

  add('POST', 'assistant/quiz', async (ctx) => {
    requireUser(ctx)
    const body = await readJson(ctx.req)
    const chapterId = str(body.chapter_id, 'المحاضرة', { max: 60 })
    const sectionTitle = str(body.section_title, 'الجزء', { optional: true, max: 120 }) || ''
    if (!chapterId) return fail('اختار جزء الأول', 400)
    const rows: any = await ctx.env.DB.prepare(
      `SELECT q.id, q.text, q.type, q.explanation, q.section,
              (SELECT json_group_array(json_object('text', o.text, 'correct', o.is_correct)) FROM question_options o WHERE o.question_id = q.id) AS options
         FROM questions q
        WHERE q.chapter_id = ? AND q.status = 'published' AND q.type IN ('mcq','true_false')
        ORDER BY q.position LIMIT 40`,
    )
      .bind(chapterId)
      .all()
    const all = (rows.results || []).map((row: any) => {
      let options: any[] = []
      try {
        options = JSON.parse(row.options || '[]')
      } catch {
        options = []
      }
      return { id: row.id, text: row.text, section: row.section, explanation: row.explanation, options }
    })
    const matching = sectionTitle ? all.filter((item: any) => normalise(item.section || '').includes(normalise(sectionTitle))) : []
    const picked = (matching.length ? matching : all).slice(0, 3)
    if (!picked.length) return json({ questions: [], note: 'مفيش أسئلة جاهزة على الجزء ده.' })
    return json({ questions: picked })
  })

  add('GET', 'assistant/next', async (ctx) => {
    const user = requireUser(ctx)
    const weak: any = await ctx.env.DB.prepare(
      `SELECT s.id, s.name, AVG(a.percent) AS avg_percent, COUNT(a.id) AS tries
         FROM (${firstAttemptsSql()}) a JOIN exams e ON e.id = a.exam_id JOIN subjects s ON s.id = e.subject_id
        WHERE a.rn = 1
        GROUP BY s.id ORDER BY avg_percent ASC LIMIT 1`,
    )
      .bind(user.id)
      .first()
    if (!weak) {
      const first: any = await ctx.env.DB.prepare(
        `SELECT c.id AS chapter_id, c.title AS chapter_title, s.id AS subject_id, s.name AS subject_name
           FROM chapters c JOIN subjects s ON s.id = c.subject_id
          WHERE c.status='published' AND s.status='published' ORDER BY s.position, c.position LIMIT 1`,
      ).first()
      if (!first) return json({ recommendation: null })
      return json({
        recommendation: {
          text: `لسه مفيش نتايج امتحانات. ابدأ بمحاضرة «${first.chapter_title}» في ${first.subject_name}.`,
          lectureUrl: `/subjects/${first.subject_id}/chapters/${first.chapter_id}`,
          boardUrl: `/chapters/${first.chapter_id}/board`,
        },
      })
    }
    const chapter: any = await ctx.env.DB.prepare(
      `SELECT c.id, c.title FROM chapters c WHERE c.subject_id = ? AND c.status='published' ORDER BY c.position LIMIT 1`,
    )
      .bind(weak.id)
      .first()
    return json({
      recommendation: {
        text: `أضعف مادة عندك دلوقتي ${weak.name} (متوسط ${Math.round(Number(weak.avg_percent || 0))}% في ${weak.tries} امتحان). راجع محاضراتها من الأول.`,
        lectureUrl: chapter ? `/subjects/${weak.id}/chapters/${chapter.id}` : `/subjects/${weak.id}`,
        boardUrl: chapter ? `/chapters/${chapter.id}/board` : null,
      },
    })
  })
}
