/* English words on the page are spoken by the device's own voice — no audio files, no API. */

let cached: SpeechSynthesisVoice | null = null

function englishVoice(): SpeechSynthesisVoice | null {
  if (cached) return cached
  const voices = window.speechSynthesis?.getVoices?.() || []
  const pick =
    voices.find((v) => /en[-_]GB/i.test(v.lang) && /female|daniel|serena|kate/i.test(v.name)) ||
    voices.find((v) => /en[-_]US/i.test(v.lang) && /samantha|google|zira|aria/i.test(v.name)) ||
    voices.find((v) => /^en[-_]/i.test(v.lang)) ||
    null
  cached = pick
  return pick
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

export function speakEnglish(text: string) {
  const clean = String(text || '').replace(/[«»"'“”]/g, ' ').trim()
  if (!clean || !canSpeak()) return false
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(clean)
    const voice = englishVoice()
    utterance.lang = voice?.lang || 'en-US'
    if (voice) utterance.voice = voice
    utterance.rate = 0.92
    window.speechSynthesis.speak(utterance)
    return true
  } catch {
    return false
  }
}

/* wrap the Latin runs inside a rendered article so each one can be tapped and heard */
export function decorateSayable(root: HTMLElement | null) {
  if (!root || !canSpeak()) return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  for (const node of nodes) {
    const text = node.nodeValue || ''
    if (!/[A-Za-z]{2}/.test(text)) continue
    const parent = node.parentElement
    if (!parent || parent.closest('button, a, code, .say')) continue
    const pieces: (string | { say: string })[] = []
    const pattern = /[A-Za-z][A-Za-z'’.&-]*(?:\s+[A-Za-z][A-Za-z'’.&-]*){0,4}/g
    let last = 0
    let match: RegExpExecArray | null
    while ((match = pattern.exec(text))) {
      if (match.index > last) pieces.push(text.slice(last, match.index))
      pieces.push({ say: match[0].trim() })
      last = match.index + match[0].length
    }
    if (last < text.length) pieces.push(text.slice(last))
    if (!pieces.some((piece) => typeof piece !== 'string')) continue
    const frag = document.createDocumentFragment()
    for (const piece of pieces) {
      if (typeof piece === 'string') {
        frag.appendChild(document.createTextNode(piece))
        continue
      }
      const span = document.createElement('span')
      span.className = 'say'
      span.setAttribute('data-say', piece.say)
      span.setAttribute('role', 'button')
      span.setAttribute('tabindex', '0')
      span.textContent = piece.say
      frag.appendChild(span)
    }
    node.parentNode?.replaceChild(frag, node)
  }
}
