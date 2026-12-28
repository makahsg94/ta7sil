#!/usr/bin/env python3
"""Insert extra official-bank parts for the English subject (no exams)."""
import json, os, sys
SID = sys.argv[1]
NOW = '2026-12-27T18:37:00.000Z'
ROOT = os.path.dirname(os.path.abspath(__file__))
def q(s):
    return 'NULL' if s is None else "'" + str(s).replace("'", "''") + "'"
out = ['PRAGMA foreign_keys=ON;']
total = 0
for name in ['en-bank2.json', 'en-bank3.json']:
    bank = json.load(open(os.path.join(ROOT, name), encoding='utf-8'))
    for part in bank['parts']:
        key = part['key']
        topic = f"بنك الأسئلة — {part['title']}"
        for n, item in enumerate(part['items'], start=1):
            qid = f"{key}-{n:02d}"
            if 'options' in item:
                typ, correct, opts = 'mcq', item['correct'], item['options']
            else:
                typ, correct, opts = 'true_false', (0 if item['answer'] else 1), ['صح', 'خطأ']
            out.append("INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by) VALUES ("
                + ", ".join([q(qid), q(SID), 'NULL', q(topic), q(typ), q(item['text']), q('medium'), q(item.get('explain') or ''), q(part['source']), q('مراجعة'), q('published'), q(NOW), 'NULL']) + ");")
            for oi, opt in enumerate(opts):
                out.append("INSERT INTO question_options (id, question_id, position, text, is_correct) VALUES ("
                    + ", ".join([q(f"{qid}-o{oi}"), q(qid), str(oi), q(opt), '1' if oi == correct else '0']) + ");")
            total += 1
open('/tmp/en_bank_extra.sql', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('items', total, 'statements', len(out))
