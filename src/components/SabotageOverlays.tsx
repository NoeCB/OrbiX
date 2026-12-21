import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Snowflake } from 'lucide-react';
import { ActiveEffect } from '../types/astro';
import { astroSound } from '../utils/sound';

interface AsteroidItem {
  id: number;
  xPct: number;
  yPct: number;
  size: number;
  speedSec: number;
  rotation: number;
}

export function FreezeOverlay({
  effect,
  onExpired,
}: {
  effect: ActiveEffect;
  onExpired: () => void;
}) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(1, Math.ceil(((effect.expiresAt ?? Date.now() + 12000) - Date.now()) / 1000))
  );

  useEffect(() => {
    astroSound.playFreeze();
    const id = window.setInterval(() => {
      const rem = Math.ceil(((effect.expiresAt ?? Date.now()) - Date.now()) / 1000);
      if (rem <= 0) {
        setRemaining(0);
        window.clearInterval(id);
        onExpired();
      } else {
        setRemaining(rem);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [effect.expiresAt, effect.startedAt, onExpired]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-cyan-950/75 p-4 backdrop-blur-md"
    >
      {/* Frost border glow */}
      <div className="animate-frost pointer-events-none absolute inset-0 border-[12px] border-cyan-300/45 shadow-[inset_0_0_120px_rgba(34,211,238,0.6)]" />

      <motion.div
        initial={{ scale: 0.85 }}
        animate={{ scale: 1 }}
        className="glass-panel relative max-w-sm rounded-3xl border-2 border-cyan-300/70 p-7 text-center shadow-[0_0_50px_rgba(34,211,238,0.4)]"
      >
        <Snowflake className="mx-auto mb-3 h-14 w-14 animate-spin text-cyan-200" style={{ animationDuration: '7s' }} />
        <h2 className="font-orbitron text-2xl font-extrabold text-cyan-100">
          ¡CONGELADOS!
        </h2>
        <p className="mt-2 text-sm text-cyan-50/90">
          <strong>{effect.byTeamName}</strong> ha lanzado un Rayo Congelador sobre vuestra nave.
        </p>
        <div className="mt-5 font-orbitron text-5xl font-extrabold text-white">
          {remaining}s
        </div>
      </motion.div>
    </motion.div>
  );
}

export function AsteroidOverlay({
  effect,
  onCleared,
}: {
  effect: ActiveEffect;
  onCleared: () => void;
}) {
  const initialRocks = useMemo<AsteroidItem[]>(() => {
    const count = effect.asteroidsRemaining ?? 6;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      xPct: 14 + ((i * 15) % 72) + Math.random() * 6,
      yPct: 18 + ((i * 23) % 58) + Math.random() * 5,
      size: 64 + (i % 3) * 14,
      speedSec: 2.8 + (i % 4) * 0.65,
      rotation: (i * 55) % 360,
    }));
  }, [effect.startedAt, effect.asteroidsRemaining]);

  const [aliveIds, setAliveIds] = useState<number[]>(() => initialRocks.map((r) => r.id));

  const handleBlast = (id: number) => {
    astroSound.playAsteroidHit();
    setAliveIds((prev) => {
      const next = prev.filter((x) => x !== id);
      if (next.length === 0) {
        setTimeout(onCleared, 180);
      }
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 overflow-hidden bg-slate-950/65 backdrop-blur-[2px]"
    >
      {/* Top Warning Banner */}
      <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center px-4">
        <div className="rounded-2xl border border-amber-400/70 bg-amber-950/90 px-5 py-3 text-center shadow-[0_0_30px_rgba(251,191,36,0.4)]">
          <div className="font-orbitron text-sm font-bold text-amber-200 sm:text-base">
            ☄️ ¡LLUVIA DE ASTEROIDES DE {effect.byTeamName.toUpperCase()}!
          </div>
          <div className="mt-0.5 font-mono text-xs text-amber-100">
            Haz clic en los <strong>{aliveIds.length}</strong> asteroides restantes para despejar la nave
          </div>
        </div>
      </div>

      {/* Floating Clickable Asteroids */}
      <AnimatePresence>
        {initialRocks
          .filter((r) => aliveIds.includes(r.id))
          .map((rock) => (
            <motion.button
              key={rock.id}
              type="button"
              onClick={() => handleBlast(rock.id)}
              initial={{ scale: 0, opacity: 0 }}
              animate={{
                scale: 1,
                opacity: 1,
                x: [0, 26, -20, 0],
                y: [0, -22, 18, 0],
                rotate: [rock.rotation, rock.rotation + 360],
              }}
              exit={{ scale: 1.6, opacity: 0 }}
              transition={{
                x: { duration: rock.speedSec, repeat: Infinity, ease: 'easeInOut' },
                y: { duration: rock.speedSec * 1.15, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: rock.speedSec * 2.5, repeat: Infinity, ease: 'linear' },
                scale: { duration: 0.2 },
                opacity: { duration: 0.2 },
              }}
              aria-label="Destruir asteroide"
              style={{
                position: 'absolute',
                left: `${rock.xPct}%`,
                top: `${rock.yPct}%`,
                width: rock.size,
                height: rock.size,
              }}
              className="flex cursor-crosshair items-center justify-center rounded-full focus:outline-none"
            >
              <svg viewBox="0 0 80 80" className="h-full w-full drop-shadow-[0_0_16px_rgba(251,146,60,0.65)]">
                <path
                  d="M22 14 L46 8 L68 24 L72 48 L56 68 L30 72 L10 54 L12 28 Z"
                  fill="#57534e"
                  stroke="#fb923c"
                  strokeWidth="3"
                />
                <circle cx="32" cy="30" r="8" fill="#44403c" />
                <circle cx="52" cy="46" r="6" fill="#292524" />
                <circle cx="34" cy="54" r="5" fill="#44403c" />
                <circle cx="48" cy="24" r="4" fill="#78716c" />
              </svg>
            </motion.button>
          ))}
      </AnimatePresence>
    </motion.div>
  );
}

export function GlobalPauseOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-md"
    >
      <div className="glass-panel neon-border-amber max-w-sm rounded-3xl p-7 text-center">
        <Pause className="mx-auto mb-3 h-12 w-12 text-amber-300" />
        <h2 className="font-orbitron text-2xl font-extrabold text-amber-200">
          MISIÓN EN PAUSA
        </h2>
        <p className="mt-2 text-sm text-slate-200">
          ¡Atención a la pizarra! La profesora reanudará los tableros en un momento.
        </p>
      </div>
    </motion.div>
  );
}

export function SabotageToast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.96 }}
          className="pointer-events-none fixed left-1/2 top-4 z-50 w-[92vw] max-w-md -translate-x-1/2"
        >
          <div className="glass-panel neon-border-amber rounded-2xl px-4 py-3 text-center font-heading text-xs font-bold text-white shadow-2xl sm:text-sm">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
