import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { SkipForward } from 'lucide-react';
import {
  CharacterId,
  OFFICIAL_ASSETS,
  TRAIL_COLORS,
  TrailColor,
  resolveCharacter,
} from '../types/astro';
import { astroSound } from '../utils/sound';

interface LaunchCinematicProps {
  characterId: CharacterId;
  trailColor: TrailColor;
  teamName: string;
  onComplete: () => void;
}

type Phase = 'helmet' | 'jump' | 'liftoff';

/**
 * 3-second motion graphics launch sequence using the official transparent PNGs:
 * 1) Transparent SVG glass bubble helmet lowers & locks onto the astronaut's neck ring.
 * 2) Astronaut jumps into /characters/rocket.png on the launch pad.
 * 3) Rocket ignites with flat-vector smoke clouds, subtle shake, and blasts off!
 */
export function LaunchCinematic({
  characterId,
  trailColor,
  teamName,
  onComplete,
}: LaunchCinematicProps) {
  const charMeta = resolveCharacter(characterId);
  const trailMeta = TRAIL_COLORS.find((t) => t.id === trailColor) ?? TRAIL_COLORS[0];

  const [phase, setPhase] = useState<Phase>('helmet');
  const [helmetLocked, setHelmetLocked] = useState(false);

  // Fine-tuned helmet bubble alignment per character bounding box
  const helmetBox =
    characterId === 'cat'
      ? { left: '24%', top: '11%', width: '50%', height: '42%' }
      : characterId === 'girl'
        ? { left: '23%', top: '6%', width: '52%', height: '44%' }
        : { left: '27%', top: '8%', width: '48%', height: '41%' };

  useEffect(() => {
    const tLock = window.setTimeout(() => {
      setHelmetLocked(true);
      astroSound.playHelmetLock();
    }, 680);

    const tJump = window.setTimeout(() => {
      setPhase('jump');
      astroSound.playClick();
    }, 1250);

    const tLiftoff = window.setTimeout(() => {
      setPhase('liftoff');
      astroSound.playLaunch();
    }, 2050);

    const tDone = window.setTimeout(() => {
      onComplete();
    }, 3250);

    return () => {
      window.clearTimeout(tLock);
      window.clearTimeout(tJump);
      window.clearTimeout(tLiftoff);
      window.clearTimeout(tDone);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={
        phase === 'liftoff'
          ? {
              opacity: 1,
              x: [0, -6, 6, -4, 4, -2, 0],
              y: [0, 3, -3, 2, -2, 0, 0],
            }
          : { opacity: 1, x: 0, y: 0 }
      }
      exit={{ opacity: 0 }}
      transition={{ duration: phase === 'liftoff' ? 0.55 : 0.2 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-[#13162E]"
    >
      {/* Flat Illustrated Sky & Distant Planets */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <circle cx="160" cy="140" r="78" fill="#1D234A" />
        <circle cx="1050" cy="190" r="52" fill="#272D5C" />
        <circle cx="1010" cy="175" r="14" fill="#1F244D" />
        {/* 4-point illustrated stars */}
        {[
          [110, 290], [280, 95], [440, 210], [650, 80], [820, 145], [940, 310],
          [320, 350], [740, 295], [1120, 95], [520, 120],
        ].map(([sx, sy], i) => (
          <path
            key={i}
            d={`M ${sx} ${sy - 9} L ${sx + 2.5} ${sy - 2.5} L ${sx + 9} ${sy} L ${sx + 2.5} ${sy + 2.5} L ${sx} ${sy + 9} L ${sx - 2.5} ${sy + 2.5} L ${sx - 9} ${sy} L ${sx - 2.5} ${sy - 2.5} Z`}
            fill={i % 2 === 0 ? '#FFD166' : '#FFF8EB'}
            opacity="0.85"
          />
        ))}
        {/* Launchpad hill */}
        <path d="M 0 600 Q 600 540 1200 600 L 1200 720 L 0 720 Z" fill="#1B2040" />
        <path d="M 0 645 Q 600 600 1200 645 L 1200 720 L 0 720 Z" fill="#242B54" />
        <rect x="420" y="575" width="360" height="26" rx="8" fill="#3B457A" stroke="#1F1B2E" strokeWidth="4" />
        <rect x="455" y="601" width="26" height="44" fill="#2E3668" stroke="#1F1B2E" strokeWidth="3" />
        <rect x="719" y="601" width="26" height="44" fill="#2E3668" stroke="#1F1B2E" strokeWidth="3" />
      </svg>

      {/* Skip Button */}
      <button
        type="button"
        onClick={onComplete}
        className="btn-juicy btn-slate fixed right-4 top-4 z-50 flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
      >
        <span>Saltar</span>
        <SkipForward className="h-3.5 w-3.5" />
      </button>

      {/* Status Caption Banner */}
      <div className="fixed left-1/2 top-6 z-40 -translate-x-1/2">
        <div className="card-cream rounded-2xl px-5 py-2 text-center font-game text-sm font-bold sm:text-base">
          {phase === 'helmet' && (helmetLocked ? '¡Casco asegurado! ✓' : `Preparando a ${charMeta.name}…`)}
          {phase === 'jump' && `¡${teamName} sube a la nave!`}
          {phase === 'liftoff' && '¡3… 2… 1… ¡DESPEGUE!'}
        </div>
      </div>

      {/* Stage Area */}
      <div className="relative z-20 flex h-[470px] w-full max-w-xl items-end justify-center pb-[120px]">
        {/* Official Rocket PNG on platform */}
        <motion.div
          initial={{ y: 20, opacity: 0, scale: 0.92 }}
          animate={
            phase === 'helmet'
              ? { y: 0, opacity: 0.35, scale: 0.88, x: 95 }
              : phase === 'jump'
                ? { y: 0, opacity: 1, scale: 1, x: 0 }
                : { y: -760, opacity: 1, scale: 1.08, x: 0 }
          }
          transition={
            phase === 'liftoff'
              ? { duration: 1.05, ease: [0.45, 0, 0.85, 0.15] }
              : { type: 'spring', stiffness: 150, damping: 18 }
          }
          className="relative flex flex-col items-center"
        >
          <img
            src={OFFICIAL_ASSETS.rocket}
            alt="Cohete OrbiX"
            className="char-sticker h-56 w-56 object-contain sm:h-64 sm:w-64"
          />

          {/* Trail Color Boost Flame during Liftoff */}
          {phase === 'liftoff' && (
            <svg
              viewBox="0 0 100 130"
              className="animate-flame-bob absolute -bottom-24 h-36 w-28"
              aria-hidden="true"
            >
              <path
                d="M 22 0 Q 50 130 78 0 Z"
                fill={trailMeta.colors[2]}
              />
              <path
                d="M 32 0 Q 50 96 68 0 Z"
                fill={trailMeta.colors[1]}
              />
              <path
                d="M 40 0 Q 50 62 60 0 Z"
                fill={trailMeta.colors[0]}
              />
            </svg>
          )}
        </motion.div>

        {/* Astronaut with Descending SVG Glass Bubble Helmet */}
        {phase !== 'liftoff' && (
          <motion.div
            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={
              phase === 'helmet'
                ? { x: -42, y: 0, scale: 1, opacity: 1 }
                : { x: 0, y: -96, scale: 0.25, opacity: 0 }
            }
            transition={
              phase === 'jump'
                ? { duration: 0.62, ease: [0.22, 1, 0.36, 1] }
                : { type: 'spring', stiffness: 160, damping: 20 }
            }
            className="absolute bottom-[112px] h-56 w-56 sm:h-64 sm:w-64"
          >
            <img
              src={charMeta.img}
              alt={charMeta.title}
              className="char-sticker h-full w-full object-contain"
            />

            {/* Transparent SVG Glass Bubble Helmet lowering onto neck ring */}
            <motion.svg
              viewBox="0 0 120 120"
              initial={{ y: -150, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.58, ease: [0.34, 1.35, 0.64, 1] }}
              style={{
                position: 'absolute',
                left: helmetBox.left,
                top: helmetBox.top,
                width: helmetBox.width,
                height: helmetBox.height,
                pointerEvents: 'none',
              }}
              aria-hidden="true"
            >
              {/* Glass dome */}
              <circle
                cx="60"
                cy="58"
                r="49"
                fill="rgba(165, 243, 252, 0.22)"
                stroke="#E0F2FE"
                strokeWidth="3.5"
              />
              {/* Bottom metallic rim lining up with suit collar */}
              <path
                d="M 22 93 Q 60 108 98 93"
                fill="none"
                stroke="#94A3B8"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 22 93 Q 60 108 98 93"
                fill="none"
                stroke="#F8FAFC"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Glossy cartoon reflection arc */}
              <path
                d="M 32 38 Q 42 22 60 20"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.8"
              />
              <circle cx="28" cy="49" r="3.5" fill="#FFFFFF" opacity="0.75" />
            </motion.svg>

            {/* Lock-on Sparkle Flash */}
            {helmetLocked && (
              <motion.svg
                viewBox="0 0 40 40"
                initial={{ scale: 0, opacity: 1 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 0.45 }}
                style={{ position: 'absolute', left: '62%', top: '12%', width: 42, height: 42 }}
                aria-hidden="true"
              >
                <path
                  d="M20 2 L24 16 L38 20 L24 24 L20 38 L16 24 L2 20 L16 16 Z"
                  fill="#FFD166"
                  stroke="#1F1B2E"
                  strokeWidth="1.5"
                />
              </motion.svg>
            )}
          </motion.div>
        )}

        {/* Vector Smoke Puffs during Liftoff */}
        {phase === 'liftoff' && (
          <div className="pointer-events-none absolute bottom-[92px] flex items-center justify-center">
            {[-120, -70, -25, 25, 70, 120].map((ox, i) => (
              <motion.div
                key={i}
                initial={{ x: 0, y: 0, scale: 0.2, opacity: 0.95 }}
                animate={{
                  x: ox * 1.5,
                  y: (i % 2 === 0 ? -18 : 10),
                  scale: 1.55 + (i % 3) * 0.25,
                  opacity: 0,
                }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
                className="absolute h-16 w-16 rounded-full border-2 border-[#1F1B2E] bg-[#FFF8EB]"
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
