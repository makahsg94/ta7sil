import { useState } from 'react'
import { splitParagraphs, calloutFor, TONES } from '../lib/callouts'
export function AnnotatedProse({ html, className }: { html: string; className?: string }) {
  const [lit, setLit] = useState<number | null>(null)
  const blocks = splitParagraphs(html)
  if (blocks.length < 2) {
    return <article className={className} dangerouslySetInnerHTML={{ __html: html }} />
  }
  let cardIndex = 0
  return (
    <div className={className ? `${className} anno-prose` : 'anno-prose'}>
      {blocks.map((block, i) => {
        const callout = calloutFor(block)
        let side = ''
        let tone = ''
        if (callout && cardIndex < 6) {
          tone = TONES[cardIndex % TONES.length]
          side = cardIndex % 2 === 0 ? 'right' : 'left'
          cardIndex += 1
        } else if (callout) {
          // أكتر من ٦ كروت في القسم يبقى كتير — بنوقف عند ٦
          return <div key={i} className="anno-row" dangerouslySetInnerHTML={{ __html: block.html }} />
        }
        if (!callout) {
          return <div key={i} className="anno-row" dangerouslySetInnerHTML={{ __html: block.html }} />
        }
        return (
          <div key={i} className={`anno-row has-card side-${side} ${lit === i ? 'lit' : ''}`}>
            <div className="anno-main" dangerouslySetInnerHTML={{ __html: block.html }} />
            <button
              type="button"
              className={`anno-card tone-${tone}`}
              onClick={() => setLit(lit === i ? null : i)}
              aria-pressed={lit === i}
            >
              <span className="anno-head">{callout.head}</span>
              <span className="anno-body">{callout.body}</span>
              <svg className="anno-arrow" viewBox="0 0 60 34" aria-hidden="true">
                <path d={side === 'right' ? 'M2 30C18 30 30 20 58 6' : 'M58 30C42 30 30 20 2 6'} />
                <circle cx={side === 'right' ? 58 : 2} cy={6} r="2.6" />
              </svg>
            </button>
          </div>
        )
      })}
    </div>
  )
}
