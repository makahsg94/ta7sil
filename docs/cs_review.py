import json, re, sys, difflib, unicodedata, collections

FILES = {
    1: "/downloads/MCQ Lec1-f7bb6148.txt",
    2: "/downloads/MCQ lec 2-35024d57.txt",
    3: "/downloads/MCQ Lec 3-8e4db43d.txt",
    4: "/downloads/MCQ LEC4-2f844e79.txt",
    5: "/downloads/MCQ5-979fa7c0.txt",
}

# Lecture 1 answer key table, read off the source file (page with "Answer Key | MCQ")
LEC1_KEY = "A B B C C D C D B B A C B C B A B B B C".split()

LIGS = {'\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'ft', '\ufb06': 'st'}

def clean(s):
    for k, v in LIGS.items():
        s = s.replace(k, v)
    s = s.replace('\u200e', '').replace('\u200f', '').replace('\u202b', '').replace('\u202c', '')
    s = s.replace('ـ', '')
    return s

def norm(s):
    s = clean(s).lower()
    s = re.sub(r'[^\w\u0600-\u06FF ]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

OPT = re.compile(r'^\s*([A-D])\s*[\.\)]\s*(.*)$')
QNUM = re.compile(r'^\s*(\d{1,2})\s*[\.\)]\s*(.*)$')
QTAIL = re.compile(r'^(.*?)\s*(\d{1,2})\s*[\.\)]\s*$')
ANS = re.compile(r'Answer\s*:\s*([A-D])\s*(?:[—\-–]\s*(.*))?', re.I)

def parse(path):
    lines = [clean(l).rstrip() for l in open(path, encoding='utf-8')]
    items = []
    cur = None
    opt = None
    for line in lines:
        if not line.strip():
            continue
        m = ANS.search(line)
        if m and cur is not None:
            cur['answer'] = m.group(1).upper()
            if m.group(2):
                cur['answer_text'] = m.group(2).strip()
            opt = None
            continue
        m = OPT.match(line)
        if m and cur is not None:
            opt = {'letter': m.group(1), 'text': [m.group(2).strip()]}
            cur['options'].append(opt)
            continue
        m = QNUM.match(line)
        tail = None if m else QTAIL.match(line)
        if tail and (not cur or cur['options']):
            m = tail
            cur = {'num': int(m.group(2)), 'stem': [m.group(1).strip()], 'options': [], 'answer': None, 'answer_text': None}
            items.append(cur)
            opt = None
            continue
        if m and (not cur or cur['options']):
            # new question
            cur = {'num': int(m.group(1)), 'stem': [m.group(2).strip()], 'options': [], 'answer': None, 'answer_text': None}
            items.append(cur)
            opt = None
            continue
        if cur is None:
            continue
        if opt is not None:
            opt['text'].append(line.strip())
        else:
            cur['stem'].append(line.strip())
    for it in items:
        it['stem'] = ' '.join(x for x in it['stem'] if x)
        for o in it['options']:
            o['text'] = ' '.join(x for x in o['text'] if x)
    return items

def main():
    db = [r for x in json.load(open('/tmp/q1.json')) for r in x['results']]
    opts = [r for x in json.load(open('/tmp/q2.json')) for r in x['results']]
    by = collections.defaultdict(list)
    for r in opts:
        by[r['question_id']].append(r)
    cs = [q for q in db if q['subject'] == 'حاسب آلي']
    out = []
    per = collections.defaultdict(lambda: {'n': 0, 'matched': 0, 'agree': 0, 'mismatch': [], 'unmatched': []})
    for lec, path in FILES.items():
        items = parse(path)
        mcq = [i for i in items if len(i['options']) >= 2]
        if lec == 1:
            for i, it in enumerate(mcq[:len(LEC1_KEY)]):
                it['answer'] = LEC1_KEY[i]
        qs = [q for q in cs if f'محاضرة {lec} ' in (q['source'] or '')]
        for q in qs:
            per[lec]['n'] += 1
            best, score = None, 0.0
            ns = norm(q['text'])
            for it in mcq:
                r = difflib.SequenceMatcher(None, ns, norm(it['stem'])).ratio()
                if r > score:
                    best, score = it, r
            if not best or score < 0.55:
                per[lec]['unmatched'].append({'id': q['id'], 'score': round(score, 2), 'stem': q['text'][:60]})
                out.append({'id': q['id'], 'status': 'unmatched', 'score': round(score, 2)})
                continue
            per[lec]['matched'] += 1
            correct = [o for o in by[q['id']] if o['is_correct']]
            ctext = norm(correct[0]['text']) if correct else ''
            src_letter = best.get('answer')
            src_opts = {o['letter']: o['text'] for o in best['options']}
            src_text = norm(src_opts.get(src_letter, '')) if src_letter else ''
            # agree if db correct text is inside the source option block for the keyed letter
            agree = bool(src_text) and (ctext in src_text or src_text in ctext or
                                        difflib.SequenceMatcher(None, ctext, src_text).ratio() > 0.7)
            rec = {'id': q['id'], 'lec': lec, 'score': round(score, 2), 'src_letter': src_letter,
                   'src_answer_text': (best.get('answer_text') or src_opts.get(src_letter, ''))[:80],
                   'db_correct': correct[0]['text'][:80] if correct else None, 'agree': agree,
                   'stem': q['text'][:70]}
            out.append(rec)
            if agree:
                per[lec]['agree'] += 1
            else:
                per[lec]['mismatch'].append(rec)
    print(json.dumps({str(k): {'n': v['n'], 'matched': v['matched'], 'agree': v['agree'],
                               'mismatches': v['mismatch'], 'unmatched': v['unmatched']} for k, v in per.items()},
                     ensure_ascii=False, indent=1))
    json.dump(out, open('/tmp/cs_review.json', 'w'), ensure_ascii=False, indent=1)

main()
