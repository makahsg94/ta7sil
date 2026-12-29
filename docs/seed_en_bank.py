#!/usr/bin/env python3
"""Seed the English 1 official question bank + three practice exams."""
import json, os, sys

SID = sys.argv[1]
NOW = '2026-12-27T18:35:00.000Z'
ROOT = os.path.dirname(os.path.abspath(__file__))

def q(s):
    return 'NULL' if s is None else "'" + str(s).replace("'", "''") + "'"

bank = json.load(open(os.path.join(ROOT, 'en-bank.json'), encoding='utf-8'))
chapters = json.load(open('/tmp/en_chapters.json', encoding='utf-8'))[0]['results']
out = ['PRAGMA foreign_keys=ON;']

for part in bank['parts']:
    key = part['key']
    topic = f"بنك الأسئلة — {part['title']}"
    for n, item in enumerate(part['items'], start=1):
        qid = f"{key}-{n:02d}"
        if 'options' in item:
            typ, correct = 'mcq', item['correct']
            opts = item['options']
        else:
            typ, correct = 'true_false', 0 if item['answer'] else 1
            opts = ['صح', 'خطأ']
        out.append(
            "INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
            + ", ".join([q(qid), q(SID), 'NULL', q(topic), q(typ), q(item['text']), q('medium'),
                         q(item.get('explain') or ''), q(part['source']), q('مراجعة'), q('published'), q(NOW), 'NULL']) + ");")
        for oi, opt in enumerate(opts):
            out.append("INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
                       + ", ".join([q(f"{qid}-o{oi}"), q(qid), str(oi), q(opt), '1' if oi == correct else '0']) + ");")

by_pos = {}
for ch in chapters:
    by_pos[ch['position']] = {'id': ch['id'], 'title': ch['title'], 'quiz': json.loads(ch['quiz_json'] or '[]')}
    for i, item in enumerate(by_pos[ch['position']]['quiz'], start=1):
        qid = f"enq-{ch['position']:02d}-{i}"
        out.append(
            "INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
            + ", ".join([q(qid), q(SID), q(ch['id']), q(ch['title']), q('mcq'), q(item['q']), q('medium'),
                         q(item.get('explain') or ''), q('محاضرة الأسبوع ' + str(ch['position']) + ' — ' + ch['title']),
                         q(item.get('section') or ''), q('published'), q(NOW), 'NULL']) + ");")
        for oi, opt in enumerate(item['options']):
            out.append("INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
                       + ", ".join([q(f"{qid}-o{oi}"), q(qid), str(oi), q(opt), '1' if oi == item['correct'] else '0']) + ");")

EXAMS = [
    ('exam-en-01', '01', 'المفردات والإدارة', [3, 4]),
    ('exam-en-02', '02', 'المديرون والهيكل التنظيمي', [5, 9]),
    ('exam-en-03', '03', 'السيرة الذاتية والتسويق', [10, 11]),
]
for eid, num, label, positions in EXAMS:
    total = sum(len(by_pos[p]['quiz']) for p in positions)
    out.append(
        "INSERT INTO exams (id, subject_id, chapter_id, title, description, mode, duration_minutes, pass_score, randomize_questions, randomize_options, max_attempts, status, created_at, created_by) VALUES ("
        + ", ".join([q(eid), q(SID), 'NULL', q(f"امتحان تدريبي {num} — English 1: {label}"),
                     q(f"امتحان تدريبي من إعداد المنصة من أسئلة الفصول، وليس ورقة امتحان رسمية. عدد الأسئلة {total}. الحل والشرح متاح بعد التسليم."),
                     q('practice'), '25', '60', '0', '1', 'NULL', q('published'), q(NOW), 'NULL']) + ");")
    pos_i = 0
    for p in positions:
        for i in range(1, len(by_pos[p]['quiz']) + 1):
            pos_i += 1
            out.append("INSERT INTO exam_questions (id, exam_id, question_id, position, points) VALUES ("
                       + ", ".join([q(f"{eid}-{pos_i:02d}"), q(eid), q(f"enq-{p:02d}-{i}"), str(pos_i), '1']) + ");")

path = '/tmp/en_bank_seed.sql'
open(path, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('statements', len(out), 'bank items', sum(len(p['items']) for p in bank['parts']), 'mcq', sum(len(v['quiz']) for v in by_pos.values()))
