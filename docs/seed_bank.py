#!/usr/bin/env python3
"""Seed the official question bank + practice exams + subject revision from docs/*.json."""
import json, sys, os

SUBJECT = '62285d22-8b5c-44af-a080-2852075310a2'
NOW = '2026-12-27T18:20:00.000Z'
ROOT = os.path.dirname(os.path.abspath(__file__))

def q(s):
    if s is None:
        return 'NULL'
    return "'" + str(s).replace("'", "''") + "'"

chapters = json.load(open('/tmp/chapters.json'))[0]['results']
bank = json.load(open(os.path.join(ROOT, 'bank.json')))
revision = json.load(open(os.path.join(ROOT, 'revision.json')))

out = []
out.append('PRAGMA foreign_keys=ON;')
out.append("DELETE FROM exam_questions; DELETE FROM exams; DELETE FROM question_options; DELETE FROM questions;")

# ---------- chapter MCQ pool ----------
by_pos = {}
for ch in chapters:
    pos = ch['position']
    quiz = json.loads(ch['quiz_json']) if ch['quiz_json'] else []
    by_pos[pos] = {'id': ch['id'], 'title': ch['title'], 'quiz': quiz}
    for i, item in enumerate(quiz, start=1):
        qid = f"q-{pos:02d}-{i}"
        out.append(
            "INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
            + ", ".join([
                q(qid), q(SUBJECT), q(ch['id']), q(ch['title']), q('mcq'), q(item['q']),
                q('medium'), q(item.get('explain') or ''), q(f"محاضرة {pos} — {ch['title']}"),
                q(item.get('section') or ''), q('published'), q(NOW), 'NULL',
            ]) + ");"
        )
        for oi, opt in enumerate(item['options']):
            out.append(
                "INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
                + ", ".join([q(f"{qid}-o{oi}"), q(qid), str(oi), q(opt), '1' if oi == item['correct'] else '0']) + ");"
            )

# ---------- official bank (true statements) ----------
for part in bank['parts']:
    key = part['key']
    topic = f"بنك الأسئلة — {part['title']}"
    source = f"بنك الأسئلة الرسمي ({part['range']}) — كل العبارات صحيحة"
    for n, text in enumerate(part['items'], start=1):
        qid = f"{key}-{n:02d}"
        out.append(
            "INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
            + ", ".join([
                q(qid), q(SUBJECT), 'NULL', q(topic), q('true_false'), q(text), q('easy'),
                q('عبارة واردة في بنك الأسئلة الرسمي، وحكمها: صحيحة.'),
                q(source), q('مراجعة'), q('published'), q(NOW), 'NULL',
            ]) + ");"
        )
        out.append(
            "INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
            + ", ".join([q(f"{qid}-o0"), q(qid), '0', q('صح'), '1']) + ");"
        )
        out.append(
            "INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
            + ", ".join([q(f"{qid}-o1"), q(qid), '1', q('خطأ'), '0']) + ");"
        )

# ---------- three practice exams ----------
EXAMS = [
    ('exam-practice-01', '01', 'الجزء الثاني (أ) — الحق وشروط ممارسته', [1, 3], 'الفصلان: الحق تعريفه وأنواعه، وشروط ممارسة الحق.'),
    ('exam-practice-02', '02', 'الجزء الثاني (ب) — الأشخاص والسن والحماية', [4, 5, 6], 'الفصول: أنواع الأشخاص، السن في القانون، أنواع الحماية.'),
    ('exam-practice-03', '03', 'الجزء الأول — نظرية القانون', [0, 8, 9, 10, 11, 12, 13], 'الفصول: نشأة القانون، تعريفه ووظيفته وصفاته، الفرق بين القانون والأخلاق، خصائص القاعدة القانونية، القانون المكتوب، رئيس الدولة، العرف.'),
]
for eid, num, label, positions, desc in EXAMS:
    total = sum(len(by_pos[p]['quiz']) for p in positions)
    title = f"امتحان تدريبي {num} — مبادئ القانون: {label}"
    out.append(
        "INSERT INTO exams (id, subject_id, chapter_id, title, description, mode, duration_minutes, pass_score, randomize_questions, randomize_options, max_attempts, status, created_at, created_by) VALUES ("
        + ", ".join([
            q(eid), q(SUBJECT), 'NULL', q(title),
            q(f"{desc} عدد الأسئلة {total}. امتحان تدريبي من إعداد المنصة من أسئلة الفصول، وليس ورقة امتحان رسمية. الحل والشرح متاح بعد التسليم."),
            q('practice'), '40', '60', '0', '1', 'NULL', q('published'), q(NOW), 'NULL',
        ]) + ");"
    )
    pos_i = 0
    for p in positions:
        for i in range(1, len(by_pos[p]['quiz']) + 1):
            pos_i += 1
            out.append(
                "INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ("
                + ", ".join([q(f"{eid}-{pos_i:02d}"), q(eid), q(f"q-{p:02d}-{i}"), str(pos_i), '1']) + ");"
            )

# ---------- subject revision ----------
out.append(f"UPDATE subjects SET revision_json = {q(json.dumps(revision, ensure_ascii=False))} WHERE id = {q(SUBJECT)};")

path = '/tmp/bank_seed.sql'
open(path, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(f"wrote {path}: {len(out)} statements")
print("mcq questions:", sum(len(v['quiz']) for v in by_pos.values()))
print("bank statements:", sum(len(p['items']) for p in bank['parts']))
