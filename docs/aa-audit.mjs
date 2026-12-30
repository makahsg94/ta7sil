import { connect } from '@tursodatabase/serverless'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const fix = (t) => t.replace(/اال/g, 'ال').replace(/ا ا/g, 'ا')
const out = {}
out.mg88 = await all("SELECT id, text FROM question_options WHERE id='mg-q-88-o3'")
out.opt_aa = (await all("SELECT o.id, o.question_id, o.text, (SELECT COUNT(*) FROM exam_questions eq WHERE eq.question_id=o.question_id) in_exams FROM question_options o WHERE o.text LIKE '%اال%' ORDER BY o.question_id")).map(r => ({ ...r, fixed: fix(r.text) }))
out.stem_aa = (await all("SELECT q.id, q.text, (SELECT COUNT(*) FROM exam_questions eq WHERE eq.question_id=q.id) in_exams FROM questions q WHERE q.text LIKE '%اال%'")).map(r => ({ ...r, fixed: fix(r.text) }))
out.other = {
  chapters: await all("SELECT id, title, summary FROM chapters WHERE title LIKE '%اال%' OR summary LIKE '%اال%' OR source_note LIKE '%اال%'"),
  exams: await all("SELECT id, title, description FROM exams WHERE title LIKE '%اال%' OR description LIKE '%اال%'"),
  subjects: await all("SELECT id, name, description FROM subjects WHERE name LIKE '%اال%' OR description LIKE '%اال%'"),
  resources: await all("SELECT id, title, description FROM resources WHERE title LIKE '%اال%' OR description LIKE '%اال%'"),
  explanations: await all("SELECT id FROM questions WHERE explanation LIKE '%اال%'"),
}
out.artifacts = {
  double_space_opts: (await all("SELECT COUNT(*) c FROM question_options WHERE text LIKE '%  %'"))[0].c,
  double_space_stems: (await all("SELECT COUNT(*) c FROM questions WHERE text LIKE '%  %'"))[0].c,
  dot_number_opts: await all("SELECT id, question_id, substr(text,1,60) t FROM question_options WHERE text LIKE '%.7%' OR text LIKE '%.8%' OR text LIKE '%.9%'"),
  latin_in_arabic_opts: (await all("SELECT COUNT(*) c FROM question_options WHERE text GLOB '*[A-Za-z]*' AND text GLOB '*[ء-ي]*'"))[0].c,
  latin_in_arabic_stems: (await all("SELECT COUNT(*) c FROM questions WHERE text GLOB '*[A-Za-z]*' AND text GLOB '*[ء-ي]*'"))[0].c,
}
out.aa_counts = {
  options: out.opt_aa.length,
  stems: out.stem_aa.length,
  options_in_exams: out.opt_aa.filter(r => r.in_exams > 0).length,
  stems_in_exams: out.stem_aa.filter(r => r.in_exams > 0).length,
}
console.log(JSON.stringify(out, null, 1))
