const base = 'https://ta7sil.pages.dev'
const login = async (u, p) => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ username: u, password: p }) })
  const cookie = (r.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ')
  return { status: r.status, cookie, body: await r.text() }
}
const api = async (cookie, path, method = 'GET', body) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', origin: base, cookie }, body: body ? JSON.stringify(body) : undefined })
  return { status: r.status, text: (await r.text()).slice(0, 160) }
}
const [admU, admP, alU, alP, dnU, dnP] = process.argv.slice(2)
const adm = await login(admU, admP)
console.log('admin login', adm.status)
// find ids
const list = await fetch(base + '/api/admin/users?q=qa_pc_', { headers: { cookie: adm.cookie } })
const users = (await list.json()).users
const al = users.find((u) => u.username === 'qa_pc_al1')
const dn = users.find((u) => u.username === 'qa_pc_dn1')
console.log('list has both', !!al, !!dn, 'flags', al?.attempts_unlimited, dn?.attempts_unlimited)
// allow + open limit for al1
console.log('patch al1', JSON.stringify(await api(adm.cookie, `/api/admin/users/${al.id}`, 'PATCH', { attemptsUnlimited: true })))
// deny dn1 — first sign it in so we can prove the existing session dies too
const dnSession = await login(dnU, dnP)
console.log('dn login before deny', dnSession.status)
console.log('dn api before deny', JSON.stringify(await api(dnSession.cookie, '/api/exams/exam-practice-01')))
console.log('patch dn1', JSON.stringify(await api(adm.cookie, `/api/admin/users/${dn.id}`, 'PATCH', { status: 'suspended' })))
console.log('dn login after deny', (await login(dnU, dnP)).status)
console.log('dn api with old session', JSON.stringify(await api(dnSession.cookie, '/api/exams/exam-practice-01')))
// al1: sign in and exceed the cap of 3
const alSession = await login(alU, alP)
console.log('al login', alSession.status)
const results = []
for (let i = 0; i < 5; i++) {
  const r = await api(alSession.cookie, '/api/exams/exam-practice-01/attempts', 'POST', { types: ['mcq'], counts: { mcq: 2 } })
  results.push(r.status)
}
console.log('al attempts past cap 3 ->', results.join(','))
