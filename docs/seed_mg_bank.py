#!/usr/bin/env python3
"""Seed إدارة أعمال question bank from his final-revision bank (his own answers)."""
import json, os, re
SUBJECT='0b46f5c8-0fb0-4169-a6b5-4674685b61f3'
NOW='2026-12-27T21:55:00.000Z'
ROOT=os.path.dirname(os.path.abspath(__file__))
data=json.load(open(os.path.join(ROOT,'mg-bank2.json')))
def fix(s):
    for a,b in [('األ','الأ'),('اإل','الإ'),('اآل','الآ'),('إلي','إلى'),('ال ت','لا ت'),('ال ي','لا ي'),('ال م','لا م')]:
        s=s.replace(a,b)
    return re.sub(r'\s+',' ',s).strip()
def q(s): return 'NULL' if s is None else "'"+str(s).replace("'","''")+"'"
out=[]
out.append("DELETE FROM exam_questions WHERE exam_id LIKE 'mg-exam-%';")
out.append("DELETE FROM exams WHERE id LIKE 'mg-exam-%';")
out.append("DELETE FROM question_options WHERE question_id LIKE 'mg-q-%';")
out.append("DELETE FROM questions WHERE id LIKE 'mg-q-%';")
ids=[]
for item in data['mcq']:
    qid=f"mg-q-{item['n']:02d}"; ids.append((item['n'],qid))
    out.append("INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
        + ", ".join([q(qid), q(SUBJECT), 'NULL', q('بنك المراجعة النهائية 2027'), q('mcq'), q(fix(item['q'])), q('medium'),
                    q('الإجابة من نموذج إجابات بنك الأسئلة نفسه.'),
                    q('بنك أسئلة المراجعة النهائية 2027 — إدارة أعمال'), q('مراجعة'), q('published'), q(NOW), 'NULL']) + ");")
    correct='أبجد'.index(item['answer'])
    for oi,opt in enumerate(item['options']):
        out.append("INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
            + ", ".join([q(f"{qid}-o{oi}"), q(qid), str(oi), q(fix(opt)), '1' if oi==correct else '0']) + ");")
EXAMS=[('mg-exam-01','01','الجزء الأول',1,33),('mg-exam-02','02','الجزء الثاني',34,66),('mg-exam-03','03','الجزء الثالث',67,98)]
for eid,num,label,lo,hi in EXAMS:
    sel=[qid for n,qid in ids if lo<=n<=hi]
    if not sel: continue
    title=f"امتحان تدريبي {num} — إدارة أعمال: {label}"
    out.append("INSERT INTO exams (id, subject_id, chapter_id, title, description, mode, duration_minutes, pass_score, randomize_questions, randomize_options, max_attempts, status, created_at, created_by) VALUES ("
        + ", ".join([q(eid), q(SUBJECT), 'NULL', q(title),
                    q(f"أسئلة من بنك المراجعة النهائية 2027 (أسئلة {lo}–{hi})، عدد الأسئلة {len(sel)}. امتحان تدريبي من إعداد المنصة من أسئلة المادة، وليس ورقة امتحان رسمية."),
                    q('practice'), '40', '60', '0', '1', 'NULL', q('published'), q(NOW), 'NULL']) + ");")
    for i,qid in enumerate(sel, start=1):
        out.append("INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ("
            + ", ".join([q(f"{eid}-{i:03d}"), q(eid), q(qid), str(i), '1']) + ");")
open('/tmp/mg_bank.sql','w',encoding='utf-8').write('\n'.join(out)+'\n')
print('statements',len(out),'questions',len(ids))
