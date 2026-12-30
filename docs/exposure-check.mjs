const PROD='https://ta7sil.pages.dev'
for (const p of ['/.env','/.git/config','/wrangler.toml','/package.json','/assets/index-DK5bp4ro.js.map','/functions/api/_lib/http.ts','/api/.env']) {
  const r = await fetch(PROD + p)
  const t = await r.text()
  const type = r.headers.get('content-type') || ''
  const looksHtml = /<!doctype html/i.test(t.slice(0, 200))
  console.log(p, '->', r.status, type.split(';')[0], looksHtml ? 'SPA-fallback(html)' : 'RAW:' + t.slice(0, 60).replace(/\n/g, ' '))
}
