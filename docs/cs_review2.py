import json, re, difflib, collections

FILES = {
    1: "/downloads/MCQ Lec1-f7bb6148.txt",
    2: "/downloads/MCQ lec 2-35024d57.txt",
    3: "/downloads/MCQ Lec 3-8e4db43d.txt",
    4: "/downloads/MCQ LEC4-2f844e79.txt",
    5: "/downloads/MCQ5-979fa7c0.txt",
}
LEC1_KEY = "A B B C C D C D B B A C B C B A B B B C".split()
LIGS = {'\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'ft', '\ufb06': 'st'}
OPT = re.compile(r'^\s*([A-D])\s*[\.\)]\s*(.*)$')
OPT_TRAIL = re.compile(r'^(.*?)\s*([A-D])\s*[\.\)]\s*$')
QNUM = re.compile(r'^\s*(\d{1,2})\s*[\.\)]\s*(.*)$')
QTAIL = re.compile(r'^(.*?)\s*(\d{1,2})\s*[\.\)]\s*$')
ANS = re.compile(r'Answer\s*:\s*([A-D])\b', re.I)


def clean(s):
    for k, v in LIGS.items():
        s = s.replace(k, v)
    for ch in ('\u200e', '\u200f', '\u202b', '\u202c', '\u061c'):
        s = s.replace(ch, '')
    return s.replace('\u0640', '')


def norm(s):
    s = clean(s).lower()
    s = re.sub(r'[^\w\u0600-\u06FF ]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def blocks(path):
    """Split a source file into answer-terminated blocks: {stem, options{A..D}, answer}."""
    out = []
    buf = []
    for raw in open(path, encoding='utf-8'):
        line = clean(raw).rstrip()
        m = ANS.search(line)
        if m:
            stem_lines, opts = [], {}
            cur = None
            for b in buf:
                om = OPT.match(b)
                tm = None if om else OPT_TRAIL.match(b)
                if om:
                    cur = om.group(1)
                    opts[cur] = [om.group(2).strip()]
                elif tm:
                    cur = tm.group(2)
                    opts[cur] = [tm.group(1).strip()]
                elif cur:
                    opts[cur].append(b.strip())
                elif b.strip():
                    stem_lines.append(b.strip())
            out.append({
                'stem': ' '.join(stem_lines),
                'options': {k: ' '.join(v) for k, v in opts.items()},
                'answer': m.group(1).upper(),
                'raw': ' | '.join(x.strip() for x in buf if x.strip()),
            })
            buf = []
        else:
            if line.strip():
                buf.append(line)
    return out


def parse_numbered(path):
    items, cur, opt = [], None, None
    for raw in open(path, encoding='utf-8'):
        line = clean(raw).rstrip()
        if not line.strip():
            continue
        m = OPT.match(line)
        tm = None if m else OPT_TRAIL.match(line)
        if m and cur is not None:
            opt = m.group(1)
            cur['options'][opt] = [m.group(2).strip()]
            continue
        if tm and cur is not None:
            opt = tm.group(2)
            cur['options'][opt] = [tm.group(1).strip()]
            continue
        qm = QNUM.match(line)
        qt = None if qm else QTAIL.match(line)
        if qt and (not cur or cur['options']):
            cur = {'num': int(qt.group(2)), 'stem': [qt.group(1).strip()], 'options': {}}
            items.append(cur)
            opt = None
            continue
        if qm and (not cur or cur['options']):
            cur = {'num': int(qm.group(1)), 'stem': [qm.group(2).strip()], 'options': {}}
            items.append(cur)
            opt = None
            continue
        if cur is None:
            continue
        if opt:
            cur['options'][opt].append(line.strip())
        else:
            cur['stem'].append(line.strip())
    for it in items:
        it['stem'] = ' '.join(it['stem'])
        it['options'] = {k: ' '.join(v) for k, v in it['options'].items()}
    return items


def main():
    db = [r for x in json.load(open('/tmp/q1.json')) for r in x['results']]
    optrows = [r for x in json.load(open('/tmp/q2.json')) for r in x['results']]
    by = collections.defaultdict(list)
    for r in optrows:
        by[r['question_id']].append(r)
    cs = [q for q in db if q['subject'] == 'حاسب آلي']
    report = []
    for lec, path in FILES.items():
        bs = parse_numbered(path) if lec == 1 else blocks(path)
        qs = [q for q in cs if f'محاضرة {lec} ' in (q['source'] or '')]
        for q in qs:
            n = norm(q['text'])
            best, score = None, 0.0
            for b in bs:
                r = difflib.SequenceMatcher(None, n, norm(b['stem'])).ratio()
                if r > score:
                    best, score = b, r
            correct = [o for o in by[q['id']] if o['is_correct']]
            ctext = norm(correct[0]['text']) if correct else ''
            rec = {'id': q['id'], 'lec': lec, 'match': round(score, 2), 'src_answer': (best.get('answer') if best else None),
                   'db_correct': correct[0]['text'] if correct else None, 'stem': q['text'][:70], 'verdict': '?'}
            if lec == 1:
                # answer key table at the end of the file: letter by question number
                idx = int(q['id'].split('-')[-1]) - 1
                letter = LEC1_KEY[idx] if idx < len(LEC1_KEY) else None
                rec['src_answer'] = letter
                rec['match'] = round(score, 2)
                src_text = norm((best or {}).get('options', {}).get(letter or '', ''))
                rec['verdict'] = 'agree' if src_text and (ctext in src_text or src_text in ctext or difflib.SequenceMatcher(None, ctext, src_text).ratio() > 0.7) else 'check'
                rec['src_option_text'] = (best or {}).get('options', {}).get(letter or '', '')[:100]
            else:
                if not best or score < 0.5:
                    rec['verdict'] = 'no-source-match'
                    rec['src_option_text'] = ''
                else:
                    src_text = norm(best['options'].get(best['answer'], ''))
                    rec['src_option_text'] = best['options'].get(best['answer'], '')[:100]
                    ok = src_text and (ctext in src_text or src_text in ctext or difflib.SequenceMatcher(None, ctext, src_text).ratio() > 0.7)
                    rec['verdict'] = 'agree' if ok else 'check'
                    rec['block'] = best['raw'][:220]
            report.append(rec)
    json.dump(report, open('/tmp/cs_review2.json', 'w'), ensure_ascii=False, indent=1)
    c = collections.Counter(r['verdict'] for r in report)
    print('verdicts', dict(c))
    for r in report:
        if r['verdict'] != 'agree':
            print(json.dumps(r, ensure_ascii=False))


main()
