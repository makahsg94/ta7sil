import { Link } from 'react-router-dom'
import { Icon } from './ui'

type Tile = { key: string; value: string; label: string; tone: 'lilac' | 'sky' | 'amber'; icon: string }

/** هيرو الداشبورد: خلفية كريمي دافئة، تحية بالاسم، رسم خاص بينا، ودودل باستيل. */
export function DashHero({
  name,
  subline,
  ctaLabel,
  ctaTo,
  float,
  tiles,
}: {
  name: string
  subline: string
  ctaLabel: string
  ctaTo: string
  float: { value: string; label: string }
  tiles: Tile[]
}) {
  return (
    <section className="dhero">
      <span className="dhero-blob" aria-hidden="true" />
      <svg className="dhero-doodles" viewBox="0 0 360 220" aria-hidden="true" preserveAspectRatio="none">
        {/* شرارة */}
        <path d="M28 26l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#b9a6f0" opacity=".85" />
        {/* خط متعرّج */}
        <path d="M300 34c8-6 16 6 24 0s16 6 24 0" stroke="#7fc8b6" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* قوس منقّط */}
        <path d="M250 96a34 34 0 0 1 68 0" stroke="#f0b775" strokeWidth="3" fill="none" strokeDasharray="2 7" strokeLinecap="round" />
        {/* شرارة تانية */}
        <path d="M196 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#f4a7a0" opacity=".9" />
        {/* خط صغير */}
        <path d="M40 120c10 0 10 12 20 12" stroke="#e9a0c0" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>

      <div className="dhero-body">
        <p className="dhero-hello">أهلًا، {name} · منصة تحصيل</p>
        <h1 className="dhero-title">تحصيل: كمّل من حيث وقفت</h1>
        <p className="dhero-sub">{subline}</p>
        <Link className="dhero-cta" to={ctaTo}>
          {ctaLabel}
          <Icon name="arrow" size={16} />
        </Link>
      </div>

      <div className="dhero-art" aria-hidden="true">
        <svg viewBox="0 0 180 200">
          {/* القوس الأصفر */}
          <path d="M24 196V96a66 66 0 0 1 132 0v100z" fill="#f6d488" />
          {/* الطالب: راس، جسم، شنطة وكتب */}
          <circle cx="90" cy="104" r="17" fill="#0f2e2a" />
          <path d="M74 104a16 16 0 0 1 32 0z" fill="#12352e" />
          <rect x="72" y="124" width="36" height="46" rx="12" fill="#0f2e2a" />
          <rect x="66" y="128" width="12" height="34" rx="6" fill="#12352e" />
          <rect x="102" y="128" width="12" height="34" rx="6" fill="#12352e" />
          <rect x="78" y="128" width="24" height="30" rx="6" fill="#f4f9f7" opacity=".9" />
          <rect x="82" y="134" width="16" height="3" rx="1.5" fill="#b9b0a0" />
          <rect x="82" y="141" width="12" height="3" rx="1.5" fill="#b9b0a0" />
          <rect x="104" y="146" width="18" height="8" rx="2" fill="#d6336c" />
          <rect x="104" y="156" width="22" height="8" rx="2" fill="#2f9e44" />
          <rect x="104" y="166" width="16" height="8" rx="2" fill="#3b5bdb" />
        </svg>
      </div>

      <div className="dhero-float">
        <b className="num" dir="ltr">
          {float.value}
        </b>
        <span>{float.label}</span>
      </div>

      <div className="dhero-tiles">
        {tiles.map((tile) => (
          <div key={tile.key} className={`dtile dtile-${tile.tone}`}>
            <span className="dtile-icon">
              <Icon name={tile.icon} size={16} />
            </span>
            <span className="dtile-body">
              <b className="num" dir="ltr">
                {tile.value}
              </b>
              <span>{tile.label}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
