import { motion } from 'framer-motion';
import { Check, Flag, Lock, Sparkles } from 'lucide-react';
import { TOTAL_STARS, Team } from '../types/astro';
import { astroSound } from '../utils/sound';
import { RocketAvatar } from './RocketAvatar';

interface StarMapProps {
  teams: Team[];
  myTeamId?: string | null;
  onSelectStar?: (starNumber: number) => void;
  compact?: boolean;
  disabled?: boolean;
}

interface StarNode {
  num: number;
  x: number;
  y: number;
  label: string;
}

// Panoramic constellation coordinates inside viewBox 0 0 1000 420
const STAR_NODES: StarNode[] = [
  { num: 0, x: 58, y: 310, label: 'BASE' },
  { num: 1, x: 145, y: 195, label: 'E1' },
  { num: 2, x: 245, y: 95, label: 'E2' },
  { num: 3, x: 345, y: 240, label: 'E3' },
  { num: 4, x: 445, y: 330, label: 'E4' },
  { num: 5, x: 540, y: 165, label: 'E5' },
  { num: 6, x: 635, y: 86, label: 'E6' },
  { num: 7, x: 725, y: 235, label: 'E7' },
  { num: 8, x: 805, y: 325, label: 'E8' },
  { num: 9, x: 880, y: 175, label: 'E9' },
  { num: 10, x: 942, y: 92, label: 'META' },
];

function buildSmoothPath(nodes: StarNode[]): string {
  if (nodes.length === 0) return '';
  let d = `M ${nodes[0].x} ${nodes[0].y}`;
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const mx = (prev.x + curr.x) / 2;
    d += ` C ${mx} ${prev.y}, ${mx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

const FULL_ROUTE_PATH = buildSmoothPath(STAR_NODES);

export function StarMap({
  teams,
  myTeamId,
  onSelectStar,
  compact = false,
  disabled = false,
}: StarMapProps) {
  const myTeam = myTeamId ? teams.find((t) => t.id === myTeamId) ?? null : null;
  const nextPlayableStar = myTeam ? Math.min(TOTAL_STARS, myTeam.current_node + 1) : null;

  // Group teams per node so rockets fan out neatly when sharing a star
  const teamsByNode = new Map<number, Team[]>();
  for (const t of teams) {
    const bucket = teamsByNode.get(t.current_node) ?? [];
    bucket.push(t);
    teamsByNode.set(t.current_node, bucket);
  }

  const completedPath =
    myTeam && myTeam.current_node > 0
      ? buildSmoothPath(STAR_NODES.slice(0, myTeam.current_node + 1))
      : null;

  return (
    <div
      className={`glass-panel relative overflow-hidden rounded-3xl ${
        compact ? 'p-2' : 'p-2.5 sm:p-4'
      }`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.08),transparent_70%)]" />

      <div className="relative w-full overflow-x-auto">
        <div className={`relative mx-auto ${compact ? 'min-w-[520px]' : 'min-w-[680px] lg:min-w-0'}`}>
          <svg
            viewBox="0 0 1000 420"
            className="block w-full select-none"
            role="img"
            aria-label="Mapa de constelación con 10 estrellas"
          >
            <defs>
              <filter id="astro-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Decorative orbital ellipses */}
            <ellipse cx="500" cy="210" rx="455" ry="165" fill="none" stroke="rgba(167,139,250,0.08)" strokeDasharray="5 12" />
            <ellipse cx="500" cy="210" rx="285" ry="118" fill="none" stroke="rgba(34,211,238,0.07)" />

            {/* Full dashed route */}
            <path
              d={FULL_ROUTE_PATH}
              fill="none"
              stroke="rgba(148,163,184,0.3)"
              strokeWidth={compact ? 2.5 : 3}
              strokeDasharray="8 8"
              strokeLinecap="round"
            />

            {/* Completed neon route for my team */}
            {completedPath && (
              <path
                d={completedPath}
                fill="none"
                stroke="#22d3ee"
                strokeWidth={4.5}
                strokeLinecap="round"
                filter="url(#astro-glow)"
              />
            )}

            {/* Star Nodes 0..10 */}
            {STAR_NODES.map((node) => {
              const isBase = node.num === 0;
              const isGoal = node.num === TOTAL_STARS;
              const isCompleted = Boolean(myTeam && node.num > 0 && myTeam.current_node >= node.num);
              const isNext = Boolean(
                !compact && !disabled && myTeam && myTeam.current_node < TOTAL_STARS && node.num === nextPlayableStar
              );

              const r = isGoal ? 26 : isBase ? 20 : 21;

              return (
                <g
                  key={node.num}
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
                >
                  {isNext && (
                    <>
                      <circle cx={node.x} cy={node.y} r={38} fill="transparent" />
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r + 12}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth={2.5}
                        className="animate-star-pulse"
                      />
                    </>
                  )}

                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={r}
                    fill={
                      isBase
                        ? 'rgba(30,41,59,0.9)'
                        : isCompleted
                          ? 'rgba(16,185,129,0.28)'
                          : isNext
                            ? 'rgba(251,191,36,0.25)'
                            : isGoal
                              ? 'rgba(167,139,250,0.22)'
                              : 'rgba(15,23,48,0.9)'
                    }
                    stroke={
                      isBase
                        ? '#64748b'
                        : isCompleted
                          ? '#34d399'
                          : isNext
                            ? '#fbbf24'
                            : isGoal
                              ? '#c084fc'
                              : 'rgba(56,189,248,0.45)'
                    }
                    strokeWidth={isNext || isGoal ? 3 : 2}
                    filter={isNext || isCompleted || isGoal ? 'url(#astro-glow)' : undefined}
                  />

                  {/* Center Icon / Star # */}
                  {isBase ? (
                    <foreignObject x={node.x - 10} y={node.y - 10} width="20" height="20" className="pointer-events-none">
                      <div className="flex h-full w-full items-center justify-center">
                        <Flag className="h-4 w-4 text-slate-300" />
                      </div>
                    </foreignObject>
                  ) : isCompleted ? (
                    <foreignObject x={node.x - 10} y={node.y - 10} width="20" height="20" className="pointer-events-none">
                      <div className="flex h-full w-full items-center justify-center">
                        <Check className="h-4 w-4 text-emerald-300" />
                      </div>
                    </foreignObject>
                  ) : isGoal && !isNext ? (
                    <foreignObject x={node.x - 11} y={node.y - 11} width="22" height="22" className="pointer-events-none">
                      <div className="flex h-full w-full items-center justify-center">
                        <Sparkles className="h-5 w-5 text-violet-300" />
                      </div>
                    </foreignObject>
                  ) : myTeam && node.num > nextPlayableStar! && !compact ? (
                    <foreignObject x={node.x - 9} y={node.y - 9} width="18" height="18" className="pointer-events-none">
                      <div className="flex h-full w-full items-center justify-center">
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                      </div>
                    </foreignObject>
                  ) : (
                    <text
                      x={node.x}
                      y={node.y + 5}
                      textAnchor="middle"
                      fontFamily="Orbitron, sans-serif"
                      fontWeight="700"
                      fontSize="14"
                      fill={isNext ? '#fef08a' : '#f1f5f9'}
                      className="pointer-events-none"
                    >
                      {node.num}
                    </text>
                  )}

                  {/* Label under node */}
                  <text
                    x={node.x}
                    y={node.y + r + 15}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fontSize={compact ? '10' : '11'}
                    fill={isNext ? '#fde047' : isCompleted ? '#6ee7b7' : '#94a3b8'}
                    className="pointer-events-none"
                  >
                    {isNext ? `▶ ${node.label}` : node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Animated Team Rockets positioned smoothly with Framer Motion */}
          {teams.map((team) => {
            const node = STAR_NODES[Math.max(0, Math.min(TOTAL_STARS, team.current_node))];
            const peers = teamsByNode.get(team.current_node) ?? [team];
            const peerIdx = peers.findIndex((p) => p.id === team.id);
            const spreadCount = peers.length;
            const angle = spreadCount > 1 ? (peerIdx / spreadCount) * Math.PI * 2 - Math.PI / 2 : -Math.PI / 2;
            const radiusOffset = spreadCount > 1 ? (compact ? 18 : 26) : 0;
            const dx = spreadCount > 1 ? Math.cos(angle) * radiusOffset : 0;
            const dy = spreadCount > 1 ? Math.sin(angle) * radiusOffset - 16 : -26;

            const leftPct = ((node.x + dx) / 1000) * 100;
            const topPct = ((node.y + dy) / 420) * 100;
            const isMine = team.id === myTeamId;

            return (
              <motion.div
                key={team.id}
                initial={false}
                animate={{ left: `${leftPct}%`, top: `${topPct}%` }}
                transition={{ type: 'spring', stiffness: 120, damping: 18, mass: 0.9 }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ zIndex: isMine ? 20 : 12 }}
              >
                <motion.div
                  animate={{ y: [0, -3, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex flex-col items-center"
                >
                  <RocketAvatar
                    skin={team.rocket_skin}
                    trail={team.trail_color}
                    size={compact ? 32 : isMine ? 46 : 38}
                    withTrail
                    shielded={team.shield_active}
                  />
                  <span
                    className={`mt-[-4px] max-w-[92px] truncate rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-bold shadow-lg ${
                      isMine
                        ? 'border-cyan-300 bg-cyan-950/90 text-cyan-100'
                        : 'border-slate-600 bg-slate-950/85 text-slate-200'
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
    </div>
  );
}
