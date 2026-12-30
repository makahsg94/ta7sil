const p = new URLSearchParams(location.search)
const m = p.get('m') || '1'
const w = p.get('w') || '390'
if (p.get('embed')) document.body.classList.add('embed')
const frame = document.getElementById('frame')
if (frame) frame.classList.toggle('wide', w !== '390')
const el = document.getElementById('m' + m)
if (el) el.classList.add('on')
const label = document.getElementById('label')
if (label) label.textContent = 'mockup ' + m + ' · ' + (w === '390' ? '390' : 'desktop')
