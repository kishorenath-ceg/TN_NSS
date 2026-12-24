export function TamilEmblemBadge({ className = 'w-64 h-64 sm:w-80 sm:h-80' }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 360" className={className} role="img" aria-label="Anna University Tamil Nadu NSS Cultural Emblem">
      <defs>
        <radialGradient id="saffronGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#f7b35c" />
          <stop offset="70%" stopColor="#e8933a" />
          <stop offset="100%" stopColor="#d27323" />
        </radialGradient>
        <linearGradient id="gopuramGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8441a" />
          <stop offset="100%" stopColor="#7a2c0d" />
        </linearGradient>
      </defs>

      {/* Outer Dashed Heritage Ring */}
      <circle cx="180" cy="180" r="168" fill="none" stroke="#1e3a2b" strokeWidth="2.5" strokeDasharray="6 6" opacity="0.45" />
      <circle cx="180" cy="180" r="154" fill="url(#saffronGlow)" stroke="#1e3a2b" strokeWidth="4" />
      <circle cx="180" cy="180" r="142" fill="none" stroke="#f5f0e1" strokeWidth="2" strokeDasharray="4 5" opacity="0.7" />

      {/* Sunburst Rays */}
      {Array.from({ length: 16 }).map((_, idx) => {
        const angle = (idx * 22.5 * Math.PI) / 180
        const x1 = 180 + Math.cos(angle) * 106
        const y1 = 180 + Math.sin(angle) * 106
        const x2 = 180 + Math.cos(angle) * 134
        const y2 = 180 + Math.sin(angle) * 134
        return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f5f0e1" strokeWidth="2" opacity="0.55" />
      })}

      {/* Stylized Tamil Nadu Temple Gopuram & Anna University Clock Tower */}
      <g transform="translate(180, 178)">
        {/* Lush Hills */}
        <path d="M-112 52 Q-55 8 0 36 Q55 10 112 52 L112 84 L-112 84 Z" fill="#1e3a2b" />
        <path d="M-100 66 Q-20 35 60 66 L100 84 L-100 84 Z" fill="#14271d" />

        {/* Left Coconut Palm */}
        <path d="M-82 58 Q-76 22 -64 -2" stroke="#f5f0e1" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M-64 -2 Q-86 -10 -96 4 M-64 -2 Q-76 -22 -52 -18 M-64 -2 Q-46 -12 -38 2" stroke="#1e3a2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />

        {/* Right Coconut Palm */}
        <path d="M84 58 Q78 22 66 -2" stroke="#f5f0e1" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M66 -2 Q88 -10 98 4 M66 -2 Q78 -22 54 -18 M66 -2 Q48 -12 40 2" stroke="#1e3a2b" strokeWidth="3.5" fill="none" strokeLinecap="round" />

        {/* Center Temple Gopuram + Red-Brick CEG Clock Tower Silhouette */}
        <polygon points="-36,54 -26,-16 26,-16 36,54" fill="url(#gopuramGrad)" stroke="#f5f0e1" strokeWidth="2" />
        <polygon points="-24,-16 -16,-48 16,-48 24,-16" fill="#a8441a" stroke="#f5f0e1" strokeWidth="2" />
        <polygon points="-14,-48 -7,-74 7,-74 14,-48" fill="#1e3a2b" stroke="#f5f0e1" strokeWidth="2" />
        <rect x="-12" y="-85" width="24" height="10" rx="5" fill="#e8933a" stroke="#f5f0e1" strokeWidth="1.5" />
        <circle cx="0" cy="-91" r="4" fill="#f5f0e1" />

        {/* Archway & NSS 8-Spoke Wheel */}
        <path d="M-12 54 L-12 24 A12 12 0 0 1 12 24 L12 54 Z" fill="#f5f0e1" />
        <circle cx="0" cy="-2" r="14" fill="#f5f0e1" stroke="#1e3a2b" strokeWidth="2.5" />
        <circle cx="0" cy="-2" r="9" fill="#a8441a" />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * 45 * Math.PI) / 180
          return (
            <line
              key={i}
              x1={0}
              y1={-2}
              x2={Math.cos(a) * 9}
              y2={-2 + Math.sin(a) * 9}
              stroke="#f5f0e1"
              strokeWidth="1.3"
            />
          )
        })}
      </g>

      {/* Bottom Ribbon Pill */}
      <rect x="78" y="254" width="204" height="32" rx="16" fill="#1e3a2b" stroke="#f5f0e1" strokeWidth="2" />
      <text x="180" y="275" textAnchor="middle" fill="#f5f0e1" fontSize="13" fontWeight="700" fontFamily="Source Sans 3, sans-serif" letterSpacing="2">
        400 UNITS · TAMIL NADU
      </text>
    </svg>
  )
}

export function BannerCulturalMotif({ variant = 'lamp' }: { variant?: 'lamp' | 'camp' | 'scroll' }) {
  return (
    <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
      <div className="absolute inset-0 rounded-full bg-[#e8933a] shadow-lg" />
      <div className="absolute inset-2 rounded-full border-2 border-dashed border-[#1e3a2b]/35" />
      <svg viewBox="0 0 180 180" className="relative h-36 w-36" aria-hidden="true">
        {variant === 'lamp' && (
          <g transform="translate(90, 96)">
            {/* Traditional Tamil Kuthuvilakku (Brass Lamp) */}
            <ellipse cx="0" cy="-42" rx="9" ry="16" fill="#fff7db" />
            <ellipse cx="0" cy="-40" rx="5" ry="10" fill="#a8441a" />
            <path d="M-24 -20 Q0 -6 24 -20 L14 -6 L-14 -6 Z" fill="#1e3a2b" />
            <rect x="-5" y="-6" width="10" height="44" rx="4" fill="#1e3a2b" />
            <ellipse cx="0" cy="40" rx="28" ry="8" fill="#1e3a2b" />
            <path d="M-38 -16 Q-20 -36 0 -22 Q20 -36 38 -16" fill="none" stroke="#f5f0e1" strokeWidth="2.5" strokeDasharray="3 4" />
          </g>
        )}
        {variant === 'camp' && (
          <g transform="translate(90, 95)">
            {/* Special Camp Tent + Trees */}
            <polygon points="0,-42 -48,26 48,26" fill="#1e3a2b" stroke="#f5f0e1" strokeWidth="2.5" />
            <polygon points="0,-42 -16,26 16,26" fill="#a8441a" />
            <path d="M-56 26 L56 26" stroke="#f5f0e1" strokeWidth="3" strokeLinecap="round" />
            <circle cx="-46" cy="-12" r="14" fill="#1e3a2b" />
            <rect x="-48" y="2" width="4" height="24" fill="#1e3a2b" />
            <circle cx="46" cy="-8" r="12" fill="#1e3a2b" />
            <rect x="44" y="4" width="4" height="22" fill="#1e3a2b" />
          </g>
        )}
        {variant === 'scroll' && (
          <g transform="translate(90, 92)">
            {/* Official Certificate & Seal Illustration */}
            <rect x="-42" y="-34" width="84" height="68" rx="8" fill="#f5f0e1" stroke="#1e3a2b" strokeWidth="3" />
            <line x1="-26" y1="-16" x2="26" y2="-16" stroke="#1e3a2b" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="-26" y1="-2" x2="26" y2="-2" stroke="#9c5a12" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="-26" y1="12" x2="8" y2="12" stroke="#9c5a12" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="22" cy="18" r="13" fill="#a8441a" stroke="#1e3a2b" strokeWidth="2" />
            <path d="M16 18 L20 22 L28 14" stroke="#f5f0e1" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  )
}

export function DravidianWaveHorizon() {
  return (
    <div className="relative w-full overflow-hidden bg-[#f5f0e1] pt-8 leading-none">
      <svg
        viewBox="0 0 1440 200"
        className="block h-28 w-full sm:h-40 lg:h-48"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Warm Saffron Sun */}
        <circle cx="720" cy="128" r="88" fill="#e8933a" />
        <circle cx="720" cy="128" r="70" fill="#f4b15d" opacity="0.5" />

        {/* Gopuram & Campus Silhouettes */}
        <g fill="#a8441a" opacity="0.92">
          <polygon points="680,120 694,54 746,54 760,120" />
          <polygon points="698,54 708,24 732,24 742,54" />
          <rect x="711" y="14" width="18" height="10" rx="4" />
          <rect x="520" y="88" width="90" height="40" rx="4" />
          <rect x="830" y="92" width="84" height="36" rx="4" />
        </g>

        {/* Ochre Rolling Wave */}
        <path
          d="M0 120 Q240 66 480 118 T960 115 T1440 108 L1440 200 L0 200 Z"
          fill="#e8933a"
        />
        {/* Terracotta Cultural Wave */}
        <path
          d="M0 142 Q320 92 640 138 T1280 130 L1440 136 L1440 200 L0 200 Z"
          fill="#a8441a"
        />
        {/* Deep Forest Green Footer Transition Wave */}
        <path
          d="M0 162 Q360 126 720 158 T1440 154 L1440 200 L0 200 Z"
          fill="#1e3a2b"
        />
      </svg>
    </div>
  )
}
