export type AvatarLook = {
  skin: string
  hair: string
  hairColor: string
  shirt: string
  accessory: 'none' | 'glasses'
  face: 'round' | 'oval'
}

export const DEFAULT_LOOK: AvatarLook = {
  skin: '#e8b98f',
  hair: 'short',
  hairColor: '#2b2118',
  shirt: '#0c4a3d',
  accessory: 'none',
  face: 'oval',
}

export const SKIN_TONES = ['#f3d3b3', '#e8b98f', '#d19a6a', '#a9713f', '#7a4b26']
export const HAIR_COLORS = ['#2b2118', '#4a3527', '#6d4b2f', '#1a1a1a', '#8a8a8a']
export const SHIRT_COLORS = ['#0c4a3d', '#0b3a30', '#1d6a4c', '#96650d', '#a1372f', '#3c4f47', '#4b3a8f']
export const HAIR_STYLES: { id: string; label: string }[] = [
  { id: 'short', label: 'قصير' },
  { id: 'side', label: 'جانبي' },
  { id: 'curly', label: 'كيرلي' },
  { id: 'long', label: 'طويل' },
  { id: 'bun', label: 'كعكة' },
]

export function Avatar({ look, size = 96 }: { look: AvatarLook; size?: number }) {
  const headRx = look.face === 'round' ? 30 : 26
  const headRy = look.face === 'round' ? 30 : 32
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="شكل المساعد">
      <circle cx="50" cy="50" r="48" fill="var(--surface-2)" />
      <path d="M18 96c4-16 15-24 32-24s28 8 32 24z" fill={look.shirt} />
      <path d="M50 72c-8 0-14 4-17 10h34c-3-6-9-10-17-10z" fill={look.shirt} opacity="0.75" />
      <ellipse cx="50" cy="47" rx={headRx} ry={headRy} fill={look.skin} />
      {look.hair === 'short' && <path d={`M${50 - headRx} 42c0-16 12-24 ${headRx} -24s${headRx} 8 ${headRx} 24c-6-8-16-11-${headRx}-11s-${headRx - 6} 3-${headRx} 11z`} fill={look.hairColor} />}
      {look.hair === 'side' && <path d={`M${50 - headRx} 44c-2-18 10-26 26-26 14 0 26 8 26 22 0 4-2 6-4 6-2-12-12-16-24-16-12 0-20 4-24 14z`} fill={look.hairColor} />}
      {look.hair === 'curly' && <g fill={look.hairColor}>{[38, 46, 54, 62].map((x, i) => <circle key={x} cx={x} cy={26 + (i % 2) * 3} r="8" />)}<circle cx="33" cy="34" r="7" /><circle cx="67" cy="34" r="7" /></g>}
      {look.hair === 'long' && <path d={`M${50 - headRx} 40c0-14 10-22 ${headRx} -22s${headRx} 8 ${headRx} 22v34c0 4-4 6-8 4 3-12 2-26-${headRx - 2}-30-${headRx - 4} 4-${headRx - 6} 18-${headRx - 3} 30-4 2-8 0-8-4z`} fill={look.hairColor} />}
      {look.hair === 'bun' && <g fill={look.hairColor}><circle cx="50" cy="16" r="9" /><path d={`M${50 - headRx} 44c0-14 10-22 ${headRx} -22s${headRx} 8 ${headRx} 22c-6-9-16-12-${headRx}-12s-${headRx - 6} 3-${headRx} 12z`} /></g>}
      <circle cx="41" cy="46" r="2.6" fill="#20272b" />
      <circle cx="59" cy="46" r="2.6" fill="#20272b" />
      <path d="M45 58c3 2.5 7 2.5 10 0" stroke="#8a5a3b" strokeWidth="2" fill="none" strokeLinecap="round" />
      {look.accessory === 'glasses' && (
        <g stroke="#20272b" strokeWidth="1.8" fill="none">
          <rect x="34" y="41" width="13" height="10" rx="3" />
          <rect x="53" y="41" width="13" height="10" rx="3" />
          <path d="M47 46h6" />
        </g>
      )}
    </svg>
  )
}
