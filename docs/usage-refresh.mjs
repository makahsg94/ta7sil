/* بيحدّث صفحة استهلاك المنصة (istihlak.pages.dev) من Cloudflare API.
   node docs/usage-refresh.mjs  ->  يكتب docs/usage-page.html وينشره على مشروع istihlak */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
const ACC = readFileSync('.cf-account', 'utf8').trim()
const TOK = readFileSync('.cf-token', 'utf8').trim()
const H = { Authorization: `Bearer ${TOK}` }
const PROJECTS = [['ta7sil', 'الإنتاج'], ['ta7sil-v2', 'التجربة'], ['ta7sil-bank', 'بنك الأسئلة']]
const CAIRO = 'Africa/Cairo'

const cairoDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const now = new Date()
const today = cairoDay(now)
const weekAgo = new Date(now.getTime() - 6 * 86400_000)
const monthStart = today.slice(0, 7) + '-01'

async function deployments(project) {
  const out = []
  for (let page = 1; page <= 5; page++) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/pages/projects/${project}/deployments?per_page=25&page=${page}`, { headers: H })
    const j = await r.json()
    const batch = j.result || []
    out.push(...batch)
    if (batch.length < 25) break
  }
  return out.map((d) => new Date(d.created_on))
}
const counts = (dates) => {
  const days = dates.map(cairoDay)
  return {
    day: days.filter((d) => d === today).length,
    week: days.filter((d) => d >= cairoDay(weekAgo)).length,
    month: days.filter((d) => d >= monthStart).length,
  }
}

const per = {}
for (const [p] of PROJECTS) per[p] = counts(await deployments(p))
const total = { day: 0, week: 0, month: 0 }
for (const p of Object.keys(per)) for (const k of ['day', 'week', 'month']) total[k] += per[p][k]

/* كل مشاريع الحساب (عشان حد الـ500 بيلد على الحساب كله) */
const projRes = await (await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/pages/projects`, { headers: H })).json()
const allProjects = (projRes.result || []).map((p) => p.name)
let accountMonth = 0
for (const p of allProjects) accountMonth += counts(await deployments(p)).month

async function fnRequests(since, until) {
  const q = `query($a:String!,$s:Time!,$e:Time!){viewer{accounts(filter:{accountTag:$a}){pagesFunctionsInvocationsAdaptiveGroups(limit:100,filter:{datetime_geq:$s,datetime_leq:$e}){sum{requests}}}}}`
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST', headers: { ...H, 'content-type': 'application/json' },
    body: JSON.stringify({ query: q, variables: { a: ACC, s: since, e: until } }),
  })
  const j = await r.json()
  const g = j?.data?.viewer?.accounts?.[0]?.pagesFunctionsInvocationsAdaptiveGroups || []
  return g.reduce((a, x) => a + (x.sum?.requests || 0), 0)
}
const iso = (d) => d.toISOString().replace(/\.\d+Z$/, 'Z')
const fn = {
  day: await fnRequests(`${today}T00:00:00Z`, iso(now)),
  week: await fnRequests(`${cairoDay(weekAgo)}T00:00:00Z`, iso(now)),
  month: await fnRequests(`${monthStart}T00:00:00Z`, iso(now)),
}

const stamp = new Intl.DateTimeFormat('ar-EG', { timeZone: CAIRO, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(now)
const buildPct = Math.round((accountMonth / 500) * 100)
const buildLeft = 500 - accountMonth
const fmt = (n) => n.toLocaleString('en-US')

let html = readFileSync('docs/usage-template.html', 'utf8')
const setVals = (anchorRe, vals) => {
  const m = html.match(anchorRe)
  if (!m) throw new Error('anchor not found: ' + anchorRe)
  let chunk = m[0]
  let i = 0
  const replaced = chunk.replace(/<span class="val">[^<]*<\/span>/g, () => `<span class="val">${fmt(vals[i++] ?? 0)}</span>`)
  html = html.replace(chunk, replaced)
}
for (const [p] of PROJECTS) {
  setVals(new RegExp(`<a href="https://${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.pages\\.dev">[\\s\\S]*?<\\/div>\\s*<\\/div>\\s*<\\/div>`), [per[p].day, per[p].week, per[p].month])
}
setVals(/<div class="row total">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, [total.day, total.week, total.month])

html = html.replace(/آخر تحديث: [^<]*/, `آخر تحديث: ${stamp} بتوقيت القاهرة · الصفحة ثابتة، بتتحدث مع كل نشر`)
html = html.replace(/البيلدز \d+% من حد الشهر/, `البيلدز ${buildPct}% من حد الشهر`)
html = html.replace(/<div class="bar"><span style="width:\d+%"><\/span><\/div>/, `<div class="bar"><span style="width:${buildPct}%"></span></div>`)
html = html.replace(/<span>الحساب كله: [\d,]+ من 500 بيلد في الشهر<\/span><span>[^<]*<\/span>/, `<span>الحساب كله: ${fmt(accountMonth)} من 500 بيلد في الشهر</span><span>${buildPct}% · باقي ${buildLeft}</span>`)
html = html.replace(/والمشاريع التانية خدت [\d,]+ بيلد الشهر ده/, `والمشاريع التانية خدت ${fmt(accountMonth - total.month)} بيلد الشهر ده`)

/* كارت Turso: أرقامه من آخر قراءة يدوية (مفيش توكن Turso platform)، فبنكتب تاريخها */
html = html.replace(/أرقام Turso من بداية الشهر لحد دلوقتي/, 'أرقام Turso من بداية الشهر لحد ٢٩ ديسمبر ٧:١١ ص (آخر قراءة متاحة)')

/* كارت الـFunctions: نستبدل جوّاه بس، عشان ما نلمسش صفوف المشاريع */
const fnStart = html.indexOf('<h2>طلبات Pages Functions')
const fnEnd = html.indexOf('</section>', fnStart)
if (fnStart < 0 || fnEnd < 0) throw new Error('functions card not found')
let card = html.slice(fnStart, fnEnd)
let vi = 0
card = card.replace(/<span class="val">[^<]*<\/span>/g, () => `<span class="val">${fmt([fn.day, fn.week, fn.month][vi++] ?? 0)}</span>`)
html = html.slice(0, fnStart) + card + html.slice(fnEnd)

mkdirSync('/tmp/istihlak', { recursive: true })
writeFileSync('/tmp/istihlak/index.html', html)
writeFileSync('/tmp/istihlak/_headers', '/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n')

console.log(JSON.stringify({ per, total, accountMonth, buildPct, buildLeft, fn, stamp, allProjects: allProjects.length }, null, 1))
