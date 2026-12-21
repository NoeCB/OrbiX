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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E6091]/72 p-4"
    >
      <div className="animate-frost pointer-events-none absolute inset-0 border-[14px] border-[#A5F3FC]" />

      <motion.div
        initial={{ scale: 0.85 }}
        animate={{ scale: 1 }}
        className="card-cream relative max-w-sm rounded-3xl p-7 text-center"
      >
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#1F1B2E] bg-[#72DDF7]">
          <Snowflake className="h-10 w-10 animate-spin text-[#1F1B2E]" style={{ animationDuration: '6s' }} />
        </div>
        <h2 className="font-game text-3xl font-bold text-[#1F1B2E]">
          ¡CONGELADOS!
        </h2>
        <p className="mt-2 text-sm font-bold text-[#3B3552]">
          <strong>{effect.byTeamName}</strong> os lanzó un Rayo Congelador.
        </p>
        <div className="mt-4 inline-block rounded-2xl border-[3px] border-[#1F1B2E] bg-[#1B2040] px-6 py-2 font-game text-5xl font-bold text-[#72DDF7]">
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
      yPct: 20 + ((i * 22) % 55) + Math.random() * 5,
      size: 68 + (i % 3) * 14,
      speedSec: 2.6 + (i % 4) * 0.65,
      rotation: (i * 55) % 360,
    }));
  }, [effect.startedAt, effect.asteroidsRemaining]);

  const [aliveIds, setAliveIds] = useState<number[]>(() => initialRocks.map((r) => r.id));

  const handleBlast = (id: number) => {
    astroSound.playAsteroidHit();
    setAliveIds((prev) => {
      const next = prev.filter((x) => x !== id);
      if (next.length === 0) setTimeout(onCleared, 160);
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 overflow-hidden bg-[#13162E]/65"
    >
      <div className="pointer-events-none absolute inset-x-0 top-5 flex justify-center px-4">
        <div className="card-cream rounded-2xl px-5 py-3 text-center">
          <div className="font-game text-sm font-bold text-[#1F1B2E] sm:text-base">
            ☄️ ¡Lluvia de asteroides de {effect.byTeamName}!
          </div>
          <div className="text-xs font-bold text-[#5C5368]">
            Pulsa los <strong className="text-[#C94242]">{aliveIds.length}</strong> asteroides para despejar la nave
          </div>
        </div>
      </div>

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
                x: [0, 24, -18, 0],
                y: [0, -20, 16, 0],
                rotate: [rock.rotation, rock.rotation + 360],
              }}
              exit={{ scale: 1.7, opacity: 0 }}
              transition={{
                x: { duration: rock.speedSec, repeat: Infinity, ease: 'easeInOut' },
                y: { duration: rock.speedSec * 1.15, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: rock.speedSec * 2.4, repeat: Infinity, ease: 'linear' },
                scale: { duration: 0.2 },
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
              <svg viewBox="0 0 80 80" className="char-sticker h-full w-full">
                <path
                  d="M22 14 L46 8 L68 24 L72 48 L56 68 L30 72 L10 54 L12 28 Z"
                  fill="#8D8076"
                  stroke="#1F1B2E"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <circle cx="32" cy="30" r="8" fill="#6B5F56" />
                <circle cx="52" cy="46" r="6" fill="#544A42" />
                <circle cx="34" cy="54" r="5" fill="#6B5F56" />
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C1B]/80 p-4"
    >
      <div className="card-cream max-w-sm rounded-3xl p-7 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#1F1B2E] bg-[#FFD166]">
          <Pause className="h-8 w-8 text-[#1F1B2E]" />
        </div>
        <h2 className="font-game text-2xl font-bold text-[#1F1B2E]">
          ¡Misión en pausa!
        </h2>
        <p className="mt-2 text-sm font-bold text-[#3B3552]">
          Ojos a la pizarra: la profesora reanudará los tableros en un instante.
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
          initial={{ opacity: 0, y: -24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.95 }}
          className="pointer-events-none fixed left-1/2 top-20 z-50 w-[92vw] max-w-md -translate-x-1/2"
        >
          <div className="card-cream rounded-2xl px-4 py-2.5 text-center font-game text-xs font-bold text-[#1F1B2E] sm:text-sm">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
