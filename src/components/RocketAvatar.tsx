import { RocketSkin, TRAIL_COLORS, TrailColor } from '../types/astro';

interface RocketAvatarProps {
  skin: RocketSkin;
  trail: TrailColor;
  size?: number;
  withTrail?: boolean;
  shielded?: boolean;
}

export function RocketAvatar({
  skin,
  trail,
  size = 64,
  withTrail = true,
  shielded = false,
}: RocketAvatarProps) {
  const palette = TRAIL_COLORS.find((t) => t.id === trail) ?? TRAIL_COLORS[0];
  const gradId = `trail-${skin}-${trail}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className="overflow-visible select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.colors[0]} stopOpacity="0.98" />
          <stop offset="50%" stopColor={palette.colors[1]} stopOpacity="0.88" />
          <stop offset="100%" stopColor={palette.colors[2]} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Active Deflector Shield Aura */}
      {shielded && (
        <circle
          cx="40"
          cy="38"
          r="34"
          fill="rgba(56,189,248,0.12)"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeDasharray="6 4"
        />
      )}

      {/* Animated Exhaust Trail */}
      {withTrail && (
        <g className="animate-rocket-flame">
          <path d="M 32 54 Q 40 79 48 54 Z" fill={`url(#${gradId})`} />
          <path d="M 35.5 54 Q 40 69 44.5 54 Z" fill={palette.colors[0]} opacity="0.92" />
          <circle cx="34" cy="68" r="2.1" fill={palette.colors[1]} opacity="0.7" />
          <circle cx="46" cy="66" r="1.8" fill={palette.colors[2]} opacity="0.65" />
        </g>
      )}

      {/* SKIN 1: Clásico Retro */}
      {skin === 'retro' && (
        <g>
          {/* Fins */}
          <path d="M 28 42 L 18 57 L 31 53 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
          <path d="M 52 42 L 62 57 L 49 53 Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />
          {/* Silver hull */}
          <path
            d="M 40 10 C 52 22 54 38 51 54 L 29 54 C 26 38 28 22 40 10 Z"
            fill="#e2e8f0"
            stroke="#94a3b8"
            strokeWidth="1.5"
          />
          {/* Red nosecone */}
          <path d="M 40 10 C 45 15 48 21 49 26 L 31 26 C 32 21 35 15 40 10 Z" fill="#ef4444" />
          {/* Porthole */}
          <circle cx="40" cy="36" r="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="38" cy="34" r="2" fill="#e0f2fe" opacity="0.9" />
          {/* Engine nozzle */}
          <rect x="33" y="53" width="14" height="4" rx="1.5" fill="#475569" />
        </g>
      )}

      {/* SKIN 2: Nave Alien (UFO Saucer) */}
      {skin === 'alien' && (
        <g>
          {/* Glass dome */}
          <path
            d="M 24 38 C 24 19 56 19 56 38 Z"
            fill="rgba(52,211,153,0.45)"
            stroke="#6ee7b7"
            strokeWidth="1.8"
          />
          {/* Cute little alien pilot */}
          <circle cx="40" cy="30" r="6" fill="#4ade80" />
          <circle cx="38" cy="29" r="1.4" fill="#070B19" />
          <circle cx="42" cy="29" r="1.4" fill="#070B19" />
          {/* Metallic saucer ring */}
          <ellipse cx="40" cy="41" rx="26" ry="10" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
          <ellipse cx="40" cy="40" rx="22" ry="6" fill="#334155" />
          {/* Glowing saucer lights */}
          <circle cx="24" cy="41" r="2.6" fill="#fbbf24" />
          <circle cx="32" cy="44" r="2.6" fill="#22d3ee" />
          <circle cx="40" cy="45" r="2.8" fill="#a78bfa" />
          <circle cx="48" cy="44" r="2.6" fill="#22d3ee" />
          <circle cx="56" cy="41" r="2.6" fill="#fbbf24" />
          {/* Tractor thruster */}
          <path d="M 30 50 L 50 50 L 46 55 L 34 55 Z" fill="#0f172a" stroke="#34d399" strokeWidth="1" />
        </g>
      )}

      {/* SKIN 3: Pixel-Art 8-bit */}
      {skin === 'pixel' && (
        <g shapeRendering="crispEdges">
          <rect x="37" y="10" width="6" height="6" fill="#f8fafc" />
          <rect x="34" y="16" width="12" height="6" fill="#38bdf8" />
          <rect x="31" y="22" width="18" height="6" fill="#f8fafc" />
          <rect x="28" y="28" width="24" height="12" fill="#e2e8f0" />
          {/* Cockpit pixel */}
          <rect x="37" y="28" width="6" height="6" fill="#0f172a" />
          <rect x="37" y="28" width="3" height="3" fill="#22d3ee" />
          {/* Side pixel wings */}
          <rect x="22" y="40" width="6" height="12" fill="#fb7185" />
          <rect x="52" y="40" width="6" height="12" fill="#fb7185" />
          <rect x="16" y="46" width="6" height="6" fill="#f43f5e" />
          <rect x="58" y="46" width="6" height="6" fill="#f43f5e" />
          {/* Body bottom */}
          <rect x="28" y="40" width="24" height="12" fill="#94a3b8" />
          <rect x="31" y="52" width="18" height="4" fill="#334155" />
        </g>
      )}

      {/* SKIN 4: Caza Neón */}
      {skin === 'neon' && (
        <g>
          {/* Outer sharp delta wings */}
          <path
            d="M 40 16 L 66 52 L 50 48 L 40 54 L 30 48 L 14 52 Z"
            fill="#1e1b4b"
            stroke="#c084fc"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Inner cyan laser stripes */}
          <path d="M 40 20 L 58 48 L 46 45 Z" fill="rgba(34,211,238,0.28)" />
          <path d="M 40 20 L 22 48 L 34 45 Z" fill="rgba(34,211,238,0.28)" />
          {/* Central sleek fuselage */}
          <path d="M 40 9 L 47 46 L 40 54 L 33 46 Z" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.8" />
          <path d="M 40 24 L 44 37 L 40 41 L 36 37 Z" fill="#22d3ee" />
          <line x1="20" y1="49" x2="31" y2="44" stroke="#f0abfc" strokeWidth="1.8" />
          <line x1="60" y1="49" x2="49" y2="44" stroke="#f0abfc" strokeWidth="1.8" />
        </g>
      )}

      {/* SKIN 5: Gato Astral */}
      {skin === 'cat' && (
        <g>
          {/* Side jet paws/wings */}
          <path d="M 24 44 L 14 55 L 27 52 Z" fill="#f472b6" />
          <path d="M 56 44 L 66 55 L 53 52 Z" fill="#f472b6" />
          {/* Cat ears! */}
          <path d="M 25 27 L 23 11 L 36 22 Z" fill="#fda4af" stroke="#fff1f2" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 55 27 L 57 11 L 44 22 Z" fill="#fda4af" stroke="#fff1f2" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 27 24 L 26 16 L 32 22 Z" fill="#fb7185" />
          <path d="M 53 24 L 54 16 L 48 22 Z" fill="#fb7185" />
          {/* Space capsule body */}
          <path
            d="M 24 38 C 24 20 56 20 56 38 L 54 54 L 26 54 Z"
            fill="#fff1f2"
            stroke="#fb7185"
            strokeWidth="2"
          />
          {/* Helmet visor */}
          <ellipse cx="40" cy="36" rx="12" ry="9" fill="#0f172a" stroke="#f472b6" strokeWidth="1.5" />
          {/* Cute glowing cat face */}
          <circle cx="35.5" cy="35" r="2" fill="#fde047" />
          <circle cx="44.5" cy="35" r="2" fill="#fde047" />
          <path d="M 38 39 L 40 41 L 42 39" fill="none" stroke="#fda4af" strokeWidth="1.5" strokeLinecap="round" />
          {/* Tiny whiskers */}
          <line x1="25" y1="36" x2="31" y2="37" stroke="#f472b6" strokeWidth="1" />
          <line x1="55" y1="36" x2="49" y2="37" stroke="#f472b6" strokeWidth="1" />
          {/* Pink heart badge */}
          <rect x="33" y="53" width="14" height="4" rx="2" fill="#be123c" />
        </g>
      )}
    </svg>
  );
}
