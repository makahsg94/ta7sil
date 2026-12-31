import json, re, difflib, collections

BANK = "/downloads/بنك اسئلة المراجعة النهائية 2027 ادارة الاعمال-b85519c2.txt"
LIGS = {'\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'ft', '\ufb06': 'st'}
AR2L = {'أ': 'A', 'ا': 'A', 'ب': 'B', 'ج': 'C', 'د': 'D'}


def clean(s):
    for k, v in LIGS.items():
        s = s.replace(k, v)
    for ch in ('\u200e', '\u200f', '\u202a', '\u202b', '\u202c', '\u061c', '\u0640'):
        s = s.replace(ch, '')
    return s


def norm(s):
    s = clean(s).lower()
    s = re.sub(r'[^\w\u0600-\u06FF ]+', ' ', s)
    s = re.sub(r'[إأآا]', 'ا', s)
    s = re.sub(r'[ىي]', 'ي', s)
    s = re.sub(r'ة', 'ه', s)
    return re.sub(r'\s+', ' ', s).strip()


def main():
    lines = [clean(l).rstrip() for l in open(BANK, encoding='utf-8')]
    # locate the MCQ section and the answer key for it
    start = next(i for i, l in enumerate(lines) if 'السؤال الثاني' in l and 'اختر' in l)
    key_start = next(i for i, l in enumerate(lines) if 'نموذج اإلجابات' in l or 'نموذج الإجابات' in l)
    key_mcq = next(i for i, l in enumerate(lines) if i > key_start and 'السؤال الثاني' in l and 'االختيار' in l.replace('الاختيار', 'االختيار'))
    body = lines[start + 1:key_start]
    keylines = lines[key_mcq:]

    QRE = re.compile(r'^\s*\.?\s*(\d{1,3})\s*[\.\)]?\s*(.*)$')
    ORE = re.compile(r'^\s*([أابجد])\s*[\)\.]\s*(.*)$')
    items, cur, opt = [], None, None
    for line in body:
        if not line.strip():
            continue
        om = ORE.match(line)
        if om and cur is not None:
            opt = AR2L.get(om.group(1))
            cur['options'][opt] = [om.group(2).strip()]
            continue
        qm = QRE.match(line)
        if qm and (cur is None or cur['options']):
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

    key = {}
    for line in keylines:
        for letter, num in re.findall(r'([أابجد])\s*(\d{1,3})', line):
            key[int(num)] = AR2L[letter]

    db = [r for x in json.load(open('/tmp/q1.json')) for r in x['results']]
    optrows = [r for x in json.load(open('/tmp/q2.json')) for r in x['results']]
    by = collections.defaultdict(list)
    for r in optrows:
        by[r['question_id']].append(r)
    mg = [q for q in db if q['subject'] == 'إدارة أعمال']
    print('source mcq items', len(items), 'key entries', len(key))
    verdicts = collections.Counter()
    out = []
    for q in mg:
        n = norm(q['text'])
        best, score = None, 0.0
        for it in items:
            r = difflib.SequenceMatcher(None, n, norm(it['stem'])).ratio()
            if r > score:
                best, score = it, r
        correct = [o for o in by[q['id']] if o['is_correct']]
        ctext = norm(correct[0]['text']) if correct else ''
        rec = {'id': q['id'], 'match': round(score, 2), 'src_num': best['num'] if best else None,
               'src_letter': key.get(best['num']) if best else None,
               'db_correct': correct[0]['text'] if correct else None, 'stem': q['text'][:60]}
        if not best or score < 0.5:
            rec['verdict'] = 'no-source-match'
        else:
            letter = key.get(best['num'])
            stext = norm(best['options'].get(letter, ''))
            rec['src_option'] = best['options'].get(letter, '')
            ok = bool(stext) and (ctext in stext or stext in ctext or difflib.SequenceMatcher(None, ctext, stext).ratio() > 0.75)
            rec['verdict'] = 'agree' if ok else 'check'
        verdicts[rec['verdict']] += 1
        out.append(rec)
    json.dump(out, open('/tmp/mg_review.json', 'w'), ensure_ascii=False, indent=1)
    print('verdicts', dict(verdicts))
    for r in out:
        if r['verdict'] != 'agree':
            print(json.dumps(r, ensure_ascii=False))


main()
