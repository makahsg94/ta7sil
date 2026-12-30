import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const plan = {
  'mg-q-10': ['فريق المهندسين والمطورين أصحاب الخبرة العالية في شركة البرمجيات «كودرز» يمثل ا مثالا رئيسياا على:', 'فريق المهندسين والمطورين أصحاب الخبرة العالية في شركة البرمجيات «كودرز» يمثل مثالًا رئيسيًا على:'],
  'mg-q-29': ['القدرة على التحليل والاستنباط وحل المشكالت ووضع السياسات تعتبر مهارة:', 'القدرة على التحليل والاستنباط وحل المشكلات ووضع السياسات تعتبر مهارة:'],
  'mg-q-32': ['الرئيس التنفيذي لشركة «نايل تيليكوم» يحاول توقع شكل سوق الاتصالات بعد 5سنوات التخاذ قرار استراتيجي ،فهو يحتاج سا إلى مهارات:أسا', 'الرئيس التنفيذي لشركة «نايل تيليكوم» يحاول توقع شكل سوق الاتصالات بعد 5 سنوات لاتخاذ قرار استراتيجي، فهو يحتاج إلى مهارات:'],
  'mg-q-47': ['اتخاذ رئيس مجلس إدارة «بنك الوادي العربي» قرار الاندماج مع بنوك أخرى يعتبر تخطي ا طا:', 'اتخاذ رئيس مجلس إدارة «بنك الوادي العربي» قرار الاندماج مع بنوك أخرى يعتبر تخطيطًا:'],
  'mg-q-75': ['وزعت شركة «أمان للتأمين» كتي ابا إرشاد ايا وتقارير ومذكرات رسمية على موظفيها .هذالنوع من الاتصال:', 'وزعت شركة «أمان للتأمين» كتيبًا إرشاديًا وتقارير ومذكرات رسمية على موظفيها. هذا النوع من الاتصال:'],
  'mg-q-76': ['وصلت قرارات الإدارة إلى موظفي «نيل لإللكترونيات» عبر البريد الإلكتروني وتطبيقات التواصل الحديثة .هذالاتصلا يعتبر:', 'وصلت قرارات الإدارة إلى موظفي «نيل لإللكترونيات» عبر البريد الإلكتروني وتطبيقات التواصل الحديثة. هذا الاتصال يعتبر:'],
  'mg-q-80': ['تبادل الموظفون في كافيتريا شركة «سما» أخبار التعيينات الجديدة دون قناة رسمية .هذالنوع من الاتصال:', 'تبادل الموظفون في كافيتريا شركة «سما» أخبار التعيينات الجديدة دون قناة رسمية. هذا النوع من الاتصال:'],
  'mg-q-88': ['قرر مدير شركة «الندى» إرسال رسالة للموظفين عن مواعيد العمل الجديدة .في عناصر عملية الاتصلا يمثل المدير:', 'قرر مدير شركة «الندى» إرسال رسالة للموظفين عن مواعيد العمل الجديدة. في عناصر عملية الاتصال يمثل المدير:'],
}
const ids = Object.keys(plan)
const cur = await all(`SELECT id, text FROM questions WHERE id IN (${ids.map(() => '?').join(',')})`, ids)
const mismatch = cur.filter((r) => plan[r.id][0] !== r.text)
const backupPath = 'docs/backups/2026-12-29-text-fixes.json'
const prev = existsSync(backupPath) ? JSON.parse(readFileSync(backupPath, 'utf8')) : { changes: [] }
const changes = cur.map((r) => ({ table: 'questions', id: r.id, from: r.text, to: plan[r.id][1] }))
writeFileSync(backupPath, JSON.stringify({ ...prev, stem_reconstructions: { taken_at: new Date().toISOString(), approved_by_user: true, changes } }, null, 2))
const back = JSON.parse(readFileSync(backupPath, 'utf8'))
if (back.stem_reconstructions.changes.length !== 8) throw new Error('read-back mismatch')
if (mismatch.length) throw new Error('current text differs from plan: ' + JSON.stringify(mismatch.map(m => m.id)))
await conn.batch(changes.map((c) => ({ sql: 'UPDATE questions SET text = ? WHERE id = ?', args: [c.to, c.id] })), 'immediate')
const after = await all(`SELECT id, text FROM questions WHERE id IN (${ids.map(() => '?').join(',')})`, ids)
const counts = (await all('SELECT (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u'))[0]
const leftovers = (await all("SELECT COUNT(*) c FROM questions WHERE id IN ('mg-q-10','mg-q-29','mg-q-32','mg-q-47','mg-q-75','mg-q-76','mg-q-80','mg-q-88') AND (text LIKE '%المشكالت%' OR text LIKE '%رئيسياا%' OR text LIKE '% .%')"))[0].c
console.log(JSON.stringify({ updated: after.length, counts, leftovers, after }, null, 1))
