#!/usr/bin/env python3
"""Seed the حاسب آلي question bank (from the five MCQ sets) and three practice exams.
Only touches this subject's rows: ids are prefixed cs-."""
import json, os

SUBJECT = '0a3a37bf-2716-4bcc-91f1-49c8193cfba3'
NOW = '2026-12-27T21:35:00.000Z'
ROOT = os.path.dirname(os.path.abspath(__file__))
CH = {
 '1': ('f7b68c58-d103-4bbf-ae4b-e08dbdec5488', 'مقدمة في الحاسب الآلي'),
 '2': ('4d2a00fd-c8a6-46a9-b5e8-80d046247cab', 'مكونات الحاسب الآلي وطريقة عمله'),
 '3': ('b5d2509a-b789-4b11-bbcc-66c8438fb38e', 'أنظمة الأعداد وتمثيل البيانات النصية'),
 '4': ('93a78a20-67d4-4d00-8831-b6cd78f6eb7b', 'العمليات الثنائية والبوابات المنطقية'),
 '5': ('c5ce4adb-edae-451c-86cc-81901f214b7d', 'الصوت الرقمي وتمثيل الصوت داخل الكمبيوتر'),
}
mcq = json.load(open(os.path.join(ROOT, 'cs-mcq.json')))

def q(s):
    return 'NULL' if s is None else "'" + str(s).replace("'", "''") + "'"

out = []
out.append("DELETE FROM exam_questions WHERE exam_id LIKE 'cs-exam-%';")
out.append("DELETE FROM exams WHERE id LIKE 'cs-exam-%';")
out.append("DELETE FROM question_options WHERE question_id LIKE 'cs-q-%';")
out.append("DELETE FROM questions WHERE id LIKE 'cs-q-%';")

ids_by_lec = {}
for lec, items in mcq.items():
    cid, title = CH[lec]
    ids_by_lec[lec] = []
    for item in items:
        qid = f"cs-q-{int(lec):02d}-{item['n']:02d}"
        ids_by_lec[lec].append(qid)
        out.append(
            "INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
            + ", ".join([
                q(qid), q(SUBJECT), q(cid), q(title), q('mcq'), q(item['q']), q('medium'),
                q('الإجابة الصحيحة من مفتاح إجابة أسئلة المحاضرة.'),
                q(f"أسئلة محاضرة {int(lec)} — {title}"), q(title), q('published'), q(NOW), 'NULL',
            ]) + ");"
        )
        correct = 'ABCD'.index(item['answer'])
        for oi, opt in enumerate(item['options']):
            out.append(
                "INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
                + ", ".join([q(f"{qid}-o{oi}"), q(qid), str(oi), q(opt), '1' if oi == correct else '0']) + ");"
            )

EXAMS = [
    ('cs-exam-01', '01', 'الأساسيات والمكونات', ['1', '2'], 'محاضرات: مقدمة في الحاسب الآلي، ومكونات الحاسب الآلي وطريقة عمله.'),
    ('cs-exam-02', '02', 'الأعداد والبوابات المنطقية', ['3', '4'], 'محاضرات: أنظمة الأعداد وتمثيل النصوص، والعمليات الثنائية والبوابات المنطقية.'),
    ('cs-exam-03', '03', 'الصوت الرقمي', ['5'], 'محاضرة: الصوت الرقمي وتمثيل الصوت داخل الكمبيوتر.'),
]
for eid, num, label, lecs, desc in EXAMS:
    total = sum(len(ids_by_lec[l]) for l in lecs)
    title = f"امتحان تدريبي {num} — حاسب آلي: {label}"
    out.append(
        "INSERT INTO exams (id, subject_id, chapter_id, title, description, mode, duration_minutes, pass_score, randomize_questions, randomize_options, max_attempts, status, created_at, created_by) VALUES ("
        + ", ".join([
            q(eid), q(SUBJECT), 'NULL', q(title),
            q(f"{desc} عدد الأسئلة {total}. امتحان تدريبي من إعداد المنصة من أسئلة المحاضرات، وليس ورقة امتحان رسمية. الحل والشرح متاح بعد التسليم."),
            q('practice'), '40', '60', '0', '1', 'NULL', q('published'), q(NOW), 'NULL',
        ]) + ");"
    )
    pos = 0
    for l in lecs:
        for qid in ids_by_lec[l]:
            pos += 1
            out.append(
                "INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ("
                + ", ".join([q(f"{eid}-{pos:03d}"), q(eid), q(qid), str(pos), '1']) + ");"
            )

open('/tmp/cs_bank.sql', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('statements', len(out), 'questions', sum(len(v) for v in ids_by_lec.values()))
