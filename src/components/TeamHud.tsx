import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crosshair, LogOut, Shield, Volume2, VolumeX, X } from 'lucide-react';
import {
  ALL_POWERUPS,
  LEVEL_LABELS,
  POWERUP_META,
  PowerupType,
  Room,
  TOTAL_STARS,
  Team,
  resolveCharacter,
} from '../types/astro';
import { astroSound } from '../utils/sound';

interface TeamHudProps {
  room: Room;
  myTeam: Team;
  rivals: Team[];
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onUsePowerup: (type: PowerupType, targetId: string | null) => void;
  onExploreStar: () => void;
}

export function TeamHud({
  room,
  myTeam,
  rivals,
  muted,
  onToggleMute,
  onExit,
  onUsePowerup,
  onExploreStar,
}: TeamHudProps) {
  const [targetingPowerup, setTargetingPowerup] = useState<PowerupType | null>(null);
  const myChar = resolveCharacter(myTeam.rocket_skin);
  const nextStar = Math.min(TOTAL_STARS, myTeam.current_node + 1);
  const finished = myTeam.current_node >= TOTAL_STARS;

  const handleInventoryClick = (type: PowerupType) => {
    if ((myTeam.powerups[type] ?? 0) <= 0) return;
    const meta = POWERUP_META[type];
    astroSound.playClick();
    if (!meta.offensive) {
      onUsePowerup(type, null);
      return;
    }
    if (rivals.length === 0) return;
    setTargetingPowerup(type);
  };

  return (
    <>
      {/* TOP-LEFT FLOATING CHARACTER PLAQUE */}
      <div className="fixed left-3 top-3 z-30 flex items-center gap-2.5 sm:left-4 sm:top-4">
        <div className="card-cream flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5 sm:px-3.5 sm:py-2">
          <img
            src={myChar.img}
            alt={myChar.title}
            className="h-11 w-11 shrink-0 rounded-xl border-2 border-[#1F1B2E] object-contain sm:h-12 sm:w-12"
            style={{ backgroundColor: myChar.badgeBg }}
          />
          <div className="min-w-0 pr-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate font-game text-sm font-bold text-[#1F1B2E] sm:text-base">
                {myTeam.name}
              </span>
              <span className="rounded-md border-[1.5px] border-[#1F1B2E] bg-[#7B61FF] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                {room.code}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5 font-game text-xs font-bold text-[#3B3552]">
              <span>
                ⭐ <strong className="text-[#B58112]">{myTeam.current_node}/{TOTAL_STARS}</strong>
              </span>
              <span>
                🏆 <strong className="text-[#17786F]">{myTeam.score} pts</strong>
              </span>
              <span className="hidden text-[10px] font-bold text-[#5C5368] sm:inline">
                {LEVEL_LABELS[room.active_level]}
              </span>
              {myTeam.shield_active && (
                <span className="inline-flex items-center gap-0.5 rounded-md border border-[#1F1B2E] bg-[#FFD166] px-1.5 text-[10px] font-bold text-[#1F1B2E]">
                  <Shield className="h-3 w-3" /> Escudo
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TOP-RIGHT COMPACT UTILITY BUTTONS */}
      <div className="fixed right-3 top-3 z-30 flex items-center gap-2 sm:right-4 sm:top-4">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="btn-juicy btn-slate flex h-11 w-11 items-center justify-center rounded-xl"
        >
          {muted ? <VolumeX className="h-4 w-4 text-[#FF6B6B]" /> : <Volume2 className="h-4 w-4 text-[#FFD166]" />}
        </button>
        <button
          type="button"
          onClick={onExit}
          aria-label="Volver al inicio"
          className="btn-juicy btn-slate flex h-11 w-11 items-center justify-center rounded-xl"
        >
          <LogOut className="h-4 w-4 text-[#FFF8EB]" />
        </button>
      </div>

      {/* BOTTOM FLOATING BAR: CHETOS INVENTORY + MAIN EXPLORE CTA */}
      <div className="fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 sm:bottom-4">
        <div className="card-slate flex w-full max-w-4xl flex-wrap items-center justify-between gap-2.5 rounded-3xl px-3 py-2.5 sm:px-4">
          {/* Chetos Inventory */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ALL_POWERUPS.map((type) => {
              const meta = POWERUP_META[type];
              const count = myTeam.powerups[type] ?? 0;
              const noRivals = meta.offensive && rivals.length === 0;
              const disabled = count <= 0 || noRivals || room.status === 'paused';
              return (
                <button
                  key={type}
                  type="button"
                  disabled={disabled}
                  title={noRivals ? 'Sin rivales conectados' : meta.description}
                  onClick={() => handleInventoryClick(type)}
                  style={{
                    backgroundColor: meta.bgColor,
                    color: meta.textColor,
                    ['--btn-shadow' as string]: meta.borderDark,
                    boxShadow: `0 4px 0 ${meta.borderDark}`,
                  }}
                  className="btn-juicy flex min-h-[42px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold"
                >
                  <span className="text-base leading-none">{meta.emoji}</span>
                  <span className="hidden md:inline">{meta.shortName}</span>
                  <span className="rounded-md bg-[#1F1B2E]/20 px-1.5 py-0.5 font-mono text-[11px] font-bold">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Primary Launch Challenge CTA */}
          {!finished && (
            <button
              type="button"
              disabled={room.status === 'paused'}
              onClick={() => {
                astroSound.playClick();
                onExploreStar();
              }}
              className="btn-juicy btn-gold flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold sm:flex-none sm:text-base"
            >
              ⭐ ¡Estrella {nextStar}!
            </button>
          )}
        </div>
      </div>

      {/* Rival Target Picker (Manual use from inventory) */}
      <AnimatePresence>
        {targetingPowerup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0C1B]/75 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 8 }}
              className="card-cream w-full max-w-sm rounded-3xl p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crosshair className="h-5 w-5 text-[#FF6B6B]" />
                  <h3 className="font-game text-lg font-bold text-[#1F1B2E]">
                    {POWERUP_META[targetingPowerup].emoji} ¿A quién se lo mandas?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTargetingPowerup(null)}
                  className="btn-juicy btn-coral flex h-9 w-9 items-center justify-center rounded-xl"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mb-3 text-xs font-bold text-[#5C5368]">
                {POWERUP_META[targetingPowerup].description}
              </p>

              <div className="space-y-2">
                {rivals.map((rival) => {
                  const rc = resolveCharacter(rival.rocket_skin);
                  return (
                    <button
                      key={rival.id}
                      type="button"
                      onClick={() => {
                        const t = targetingPowerup;
                        setTargetingPowerup(null);
                        onUsePowerup(t, rival.id);
                      }}
                      className="btn-juicy btn-coral flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={rc.img}
                          alt={rc.title}
                          className="h-10 w-10 rounded-full border-2 border-[#1F1B2E] bg-[#FFF8EB] object-contain"
                        />
                        <div>
                          <div className="font-game text-sm font-bold text-white">{rival.name}</div>
                          <div className="font-mono text-[10px] font-bold text-[#FFE4E4]">
                            E{rival.current_node}/10 · {rival.score} pts
                          </div>
                        </div>
                      </div>
                      <span className="rounded-lg bg-[#1F1B2E]/25 px-2 py-1 font-game text-[11px] font-bold text-white">
                        {rival.shield_active ? '🛡️ Escudo' : '¡Enviar!'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
