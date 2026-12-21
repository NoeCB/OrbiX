import { motion } from 'framer-motion';
import { Check, Lock } from 'lucide-react';
import {
  OFFICIAL_ASSETS,
  TOTAL_STARS,
  TRAIL_COLORS,
  Team,
  resolveCharacter,
} from '../types/astro';
import { astroSound } from '../utils/sound';

interface StarMapProps {
  teams: Team[];
  myTeamId?: string | null;
  onSelectStar?: (starNumber: number) => void;
  compact?: boolean;
  disabled?: boolean;
}

interface CelestialNode {
  num: number;
  x: number;
  y: number;
  label: string;
  kind:
    | 'base'
    | 'moon'
    | 'coralPlanet'
    | 'goldStar'
    | 'ringedSaturn'
    | 'satellite'
    | 'violetPlanet'
    | 'novaStar'
    | 'icePlanet'
    | 'comet'
    | 'wormhole';
}

// Asymmetric, epic constellation route across 1200x680 (no boring sine wave!)
const NODES: CelestialNode[] = [
  { num: 0, x: 105, y: 525, label: 'BASE', kind: 'base' },
  { num: 1, x: 205, y: 365, label: 'E1', kind: 'moon' },
  { num: 2, x: 165, y: 175, label: 'E2', kind: 'coralPlanet' },
  { num: 3, x: 355, y: 135, label: 'E3', kind: 'goldStar' },
  { num: 4, x: 435, y: 315, label: 'E4', kind: 'ringedSaturn' },
  { num: 5, x: 375, y: 515, label: 'E5', kind: 'satellite' },
  { num: 6, x: 610, y: 465, label: 'E6', kind: 'violetPlanet' },
  { num: 7, x: 655, y: 225, label: 'E7', kind: 'novaStar' },
  { num: 8, x: 845, y: 145, label: 'E8', kind: 'icePlanet' },
  { num: 9, x: 895, y: 365, label: 'E9', kind: 'comet' },
  { num: 10, x: 1075, y: 235, label: 'KEPLER-X', kind: 'wormhole' },
];

function buildConstellationPath(nodes: CelestialNode[]): string {
  if (nodes.length === 0) return '';
  let d = `M ${nodes[0].x} ${nodes[0].y}`;
  for (let i = 1; i < nodes.length; i++) {
    const p = nodes[i - 1];
    const c = nodes[i];
    const cx = (p.x + c.x) / 2 + (i % 2 === 0 ? -24 : 24);
    const cy = (p.y + c.y) / 2 + (i % 2 === 0 ? 18 : -18);
    d += ` Q ${cx} ${cy}, ${c.x} ${c.y}`;
  }
  return d;
}

const FULL_PATH = buildConstellationPath(NODES);

function starAngleToNext(nodeIdx: number): number {
  const cur = NODES[Math.max(0, Math.min(TOTAL_STARS, nodeIdx))];
  const next = NODES[Math.max(0, Math.min(TOTAL_STARS, nodeIdx + (nodeIdx < TOTAL_STARS ? 1 : -1)))];
  const dx = next.x - cur.x;
  const dy = next.y - cur.y;
  // Rocket PNG points UP (-90deg), so add 90deg to atan2(dy, dx)
  return (Math.atan2(dy, dx) * 180) / Math.PI + 90;
}

function CelestialGraphic({
  kind,
  isCompleted,
  isNext,
}: {
  kind: CelestialNode['kind'];
  isCompleted: boolean;
  isNext: boolean;
}) {
  const stroke = isCompleted ? '#2EC4B6' : isNext ? '#FFD166' : '#1F1B2E';

  if (kind === 'base') {
    return (
      <g>
        <circle r="24" fill="#2E3668" stroke="#FFF8EB" strokeWidth="3" />
        <rect x="-11" y="-8" width="22" height="16" rx="4" fill="#FFF8EB" stroke="#1F1B2E" strokeWidth="2" />
        <rect x="-4" y="-15" width="8" height="7" rx="2" fill="#FF6B6B" stroke="#1F1B2E" strokeWidth="1.8" />
        <circle cx="0" cy="0" r="3.5" fill="#2EC4B6" />
      </g>
    );
  }
  if (kind === 'moon') {
    return (
      <g>
        <circle r="22" fill="#E9E4D8" stroke={stroke} strokeWidth="3.5" />
        <circle cx="-7" cy="-5" r="5" fill="#CBC3B2" />
        <circle cx="8" cy="6" r="4" fill="#CBC3B2" />
        <circle cx="6" cy="-9" r="2.5" fill="#CBC3B2" />
      </g>
    );
  }
  if (kind === 'coralPlanet') {
    return (
      <g>
        <circle r="24" fill="#FF6B6B" stroke={stroke} strokeWidth="3.5" />
        <path d="M -22 -4 Q 0 -13 22 -2" fill="none" stroke="#FF9B9B" strokeWidth="4" />
        <path d="M -21 9 Q 0 1 21 10" fill="none" stroke="#E05252" strokeWidth="4" />
      </g>
    );
  }
  if (kind === 'goldStar' || kind === 'novaStar') {
    return (
      <g>
        <path
          d="M 0 -26 L 7.5 -9 L 26 -7 L 12 6 L 16 24 L 0 15 L -16 24 L -12 6 L -26 -7 L -7.5 -9 Z"
          fill={kind === 'goldStar' ? '#FFD166' : '#FF9F1C'}
          stroke={stroke}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle r="5" fill="#FFF8EB" />
      </g>
    );
  }
  if (kind === 'ringedSaturn') {
    return (
      <g>
        <ellipse cx="0" cy="2" rx="37" ry="11" fill="none" stroke="#FFD166" strokeWidth="6" transform="rotate(-18)" />
        <circle r="21" fill="#2EC4B6" stroke={stroke} strokeWidth="3.5" />
        <path d="M -19 -4 Q 0 -11 19 -3" fill="none" stroke="#7AE5DC" strokeWidth="3.5" />
        <path d="M -34 11 Q 0 21 34 -7" fill="none" stroke="#FFD166" strokeWidth="4" />
      </g>
    );
  }
  if (kind === 'satellite') {
    return (
      <g>
        <rect x="-32" y="-7" width="18" height="14" rx="2" fill="#3B82F6" stroke="#1F1B2E" strokeWidth="2.5" />
        <rect x="14" y="-7" width="18" height="14" rx="2" fill="#3B82F6" stroke="#1F1B2E" strokeWidth="2.5" />
        <rect x="-12" y="-12" width="24" height="24" rx="5" fill="#FFF8EB" stroke={stroke} strokeWidth="3" />
        <circle r="5" fill="#FF6B6B" />
      </g>
    );
  }
  if (kind === 'violetPlanet') {
    return (
      <g>
        <circle r="24" fill="#7B61FF" stroke={stroke} strokeWidth="3.5" />
        <circle cx="-8" cy="-6" r="5" fill="#9E8AFF" />
        <circle cx="28" cy="-16" r="7" fill="#FFF8EB" stroke="#1F1B2E" strokeWidth="2" />
      </g>
    );
  }
  if (kind === 'icePlanet') {
    return (
      <g>
        <circle r="23" fill="#72DDF7" stroke={stroke} strokeWidth="3.5" />
        <path d="M -12 -14 L -4 -4 L -15 4" fill="none" stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" />
        <circle cx="9" cy="7" r="4.5" fill="#E0F7FF" />
      </g>
    );
  }
  if (kind === 'comet') {
    return (
      <g>
        <path d="M -36 16 Q -18 0 -4 -6 L 6 8 Q -12 16 -36 16 Z" fill="#FFD166" opacity="0.85" />
        <circle r="19" fill="#FFF8EB" stroke={stroke} strokeWidth="3.5" />
        <circle cx="-5" cy="-4" r="4" fill="#FF9F1C" />
      </g>
    );
  }
  // Wormhole Goal (Kepler-X)
  return (
    <g>
      <circle r="36" fill="#7B61FF" stroke="#FFD166" strokeWidth="4" />
      <circle r="26" fill="#2EC4B6" stroke="#1F1B2E" strokeWidth="3" />
      <circle r="15" fill="#13162E" stroke="#FFF8EB" strokeWidth="3" />
      <circle r="6" fill="#FFD166" />
    </g>
  );
}

export function StarMap({
  teams,
  myTeamId,
  onSelectStar,
  compact = false,
  disabled = false,
}: StarMapProps) {
  const myTeam = myTeamId ? teams.find((t) => t.id === myTeamId) ?? null : null;
  const nextPlayableStar = myTeam ? Math.min(TOTAL_STARS, myTeam.current_node + 1) : null;

  const teamsByNode = new Map<number, Team[]>();
  for (const t of teams) {
    const arr = teamsByNode.get(t.current_node) ?? [];
    arr.push(t);
    teamsByNode.set(t.current_node, arr);
  }

  const completedPath =
    myTeam && myTeam.current_node > 0
      ? buildConstellationPath(NODES.slice(0, myTeam.current_node + 1))
      : null;

  return (
    <div
      className={
        compact
          ? 'relative w-full overflow-x-auto rounded-2xl border-[2.5px] border-[#2E3668] bg-[#13162E] p-2'
          : 'relative flex h-full w-full items-center justify-center overflow-x-auto'
      }
    >
      <div
        className={`relative mx-auto w-full ${
          compact ? 'min-w-[540px]' : 'min-w-[780px] max-w-[1380px] px-2 lg:min-w-0'
        }`}
      >
        <svg
          viewBox="0 0 1200 680"
          className="block h-auto w-full select-none"
          role="img"
          aria-label="Constelación Ruta de Kepler con 10 estrellas"
        >
          {/* Decorative background star chart rings */}
          <circle cx="600" cy="340" r="300" fill="none" stroke="rgba(255,248,235,0.06)" strokeWidth="2" strokeDasharray="6 12" />
          <circle cx="600" cy="340" r="460" fill="none" stroke="rgba(255,209,102,0.06)" strokeWidth="1.5" strokeDasharray="4 16" />

          {/* Dashed Constellation Route */}
          <path
            d={FULL_PATH}
            fill="none"
            stroke="rgba(255,248,235,0.28)"
            strokeWidth="5"
            strokeDasharray="12 14"
            strokeLinecap="round"
          />

          {/* Completed Route in Solid Illustrated Turquoise */}
          {completedPath && (
            <path
              d={completedPath}
              fill="none"
              stroke="#2EC4B6"
              strokeWidth="6"
              strokeLinecap="round"
            />
          )}

          {/* 11 Illustrated Celestial Destinations */}
          {NODES.map((node) => {
            const isBase = node.num === 0;
            const isCompleted = Boolean(myTeam && node.num > 0 && myTeam.current_node >= node.num);
            const isNext = Boolean(
              !compact && !disabled && myTeam && myTeam.current_node < TOTAL_STARS && node.num === nextPlayableStar
            );
            const isLocked = Boolean(!compact && !isBase && myTeam && node.num > (nextPlayableStar ?? 1));

            return (
              <g
                key={node.num}
                transform={`translate(${node.x}, ${node.y})`}
                role={isNext ? 'button' : undefined}
                tabIndex={isNext ? 0 : -1}
                onClick={() => {
                  if (isNext && onSelectStar) {
                    astroSound.playClick();
                    onSelectStar(node.num);
                  }
                }}
                onKeyDown={(e) => {
                  if (isNext && onSelectStar && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    astroSound.playClick();
                    onSelectStar(node.num);
                  }
                }}
                style={{ cursor: isNext ? 'pointer' : 'default' }}
                opacity={isLocked ? 0.65 : 1}
              >
                {/* Big tap hit target */}
                {isNext && <circle r="48" fill="transparent" />}

                {/* Pulsing solid ring on next star */}
                {isNext && (
                  <circle
                    r="38"
                    fill="none"
                    stroke="#FFD166"
                    strokeWidth="4"
                    strokeDasharray="10 8"
                    className="animate-node-ring"
                  />
                )}

                <CelestialGraphic kind={node.kind} isCompleted={isCompleted} isNext={isNext} />

                {/* Corner status badge (check or lock) */}
                {isCompleted && (
                  <g transform="translate(18, -18)">
                    <circle r="11" fill="#2EC4B6" stroke="#1F1B2E" strokeWidth="2.5" />
                    <foreignObject x="-7" y="-7" width="14" height="14">
                      <div className="flex h-full w-full items-center justify-center">
                        <Check className="h-3.5 w-3.5 stroke-[3] text-[#1F1B2E]" />
                      </div>
                    </foreignObject>
                  </g>
                )}

                {isLocked && (
                  <g transform="translate(18, -18)">
                    <circle r="11" fill="#1B2040" stroke="#FFF8EB" strokeWidth="2" />
                    <foreignObject x="-6" y="-6" width="12" height="12">
                      <div className="flex h-full w-full items-center justify-center">
                        <Lock className="h-3 w-3 text-[#FFF8EB]" />
                      </div>
                    </foreignObject>
                  </g>
                )}

                {/* Crisp solid pill label under destination */}
                <g transform={`translate(0, ${node.kind === 'wormhole' ? 49 : 38})`}>
                  <rect
                    x={node.kind === 'wormhole' ? -44 : isNext ? -34 : -24}
                    y="-12"
                    width={node.kind === 'wormhole' ? 88 : isNext ? 68 : 48}
                    height="22"
                    rx="11"
                    fill={isNext ? '#FFD166' : isCompleted ? '#2EC4B6' : '#1B2040'}
                    stroke="#1F1B2E"
                    strokeWidth="2.5"
                  />
                  <text
                    y="3"
                    textAnchor="middle"
                    fontFamily="Fredoka, sans-serif"
                    fontWeight="700"
                    fontSize={node.kind === 'wormhole' ? '11' : '12'}
                    fill={isNext || isCompleted ? '#1F1B2E' : '#FFF8EB'}
                  >
                    {isNext ? `¡${node.label}!` : node.label}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Official Rocket PNGs + Character Badges flying between nodes! */}
        {teams.map((team) => {
          const node = NODES[Math.max(0, Math.min(TOTAL_STARS, team.current_node))];
          const peers = teamsByNode.get(team.current_node) ?? [team];
          const peerIdx = peers.findIndex((p) => p.id === team.id);
          const count = peers.length;
          const angleSpread = count > 1 ? (peerIdx / count) * Math.PI * 2 - Math.PI / 2 : -Math.PI / 2;
          const rad = count > 1 ? (compact ? 24 : 34) : 0;
          const dx = count > 1 ? Math.cos(angleSpread) * rad : 0;
          const dy = count > 1 ? Math.sin(angleSpread) * rad - 28 : -36;

          const leftPct = ((node.x + dx) / 1200) * 100;
          const topPct = ((node.y + dy) / 680) * 100;
          const rot = starAngleToNext(team.current_node);
          const charMeta = resolveCharacter(team.rocket_skin);
          const trailMeta = TRAIL_COLORS.find((tr) => tr.id === team.trail_color) ?? TRAIL_COLORS[0];
          const isMine = team.id === myTeamId;

          return (
            <motion.div
              key={team.id}
              initial={false}
              animate={{ left: `${leftPct}%`, top: `${topPct}%` }}
              transition={{ type: 'spring', stiffness: 105, damping: 17 }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              style={{ zIndex: isMine ? 25 : 15 }}
            >
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                className="relative flex flex-col items-center"
              >
                {/* Shield ring */}
                {team.shield_active && (
                  <div
                    className="absolute -inset-2 rounded-full border-[3px] border-dashed border-[#FFD166]"
                    style={{ backgroundColor: 'rgba(255,209,102,0.14)' }}
                  />
                )}

                {/* Official Rocket PNG rotated toward destination */}
                <div className="relative" style={{ transform: `rotate(${rot}deg)` }}>
                  <div
                    className="absolute left-1/2 -bottom-2 h-4 w-3 -translate-x-1/2 rounded-full animate-flame-bob"
                    style={{ backgroundColor: trailMeta.solid }}
                  />
                  <img
                    src={OFFICIAL_ASSETS.rocket}
                    alt={`Cohete de ${team.name}`}
                    className="char-sticker object-contain"
                    style={{ width: compact ? 38 : isMine ? 58 : 48, height: compact ? 38 : isMine ? 58 : 48 }}
                  />
                </div>

                {/* Circular Character Portrait Badge */}
                <img
                  src={charMeta.img}
                  alt={charMeta.title}
                  className="absolute -right-2 -top-1 rounded-full border-2 border-[#1F1B2E] bg-[#FFF8EB] object-contain"
                  style={{ width: compact ? 19 : 26, height: compact ? 19 : 26 }}
                />

                {/* Solid Nameplate */}
                <span
                  className={`mt-[-3px] max-w-[100px] truncate rounded-full border-2 border-[#1F1B2E] px-2 py-0.5 font-game text-[9px] font-bold shadow-[0_2px_0_#0A0C1B] sm:text-[10px] ${
                    isMine
                      ? 'bg-[#FFD166] text-[#1F1B2E]'
                      : 'bg-[#FFF8EB] text-[#1F1B2E]'
                  }`}
                >
                  {team.name}
                  {team.active_effect?.type === 'freeze' && ' ❄️'}
                  {team.active_effect?.type === 'asteroids' && ' ☄️'}
                  {team.active_effect?.type === 'gravity' && ' 🔄'}
                </span>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
