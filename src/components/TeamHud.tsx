import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Crosshair,
  Shield,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ALL_POWERUPS,
  LEVEL_LABELS,
  POWERUP_META,
  PowerupType,
  Room,
  TOTAL_STARS,
  Team,
} from '../types/astro';
import { IS_SUPABASE_CONFIGURED } from '../services/supabaseClient';
import { astroSound } from '../utils/sound';
import { RocketAvatar } from './RocketAvatar';

interface TeamHudProps {
  room: Room;
  myTeam: Team;
  rivals: Team[];
  muted: boolean;
  onToggleMute: () => void;
  onUsePowerup: (type: PowerupType, targetId: string | null) => void;
}

export function TeamHud({
  room,
  myTeam,
  rivals,
  muted,
  onToggleMute,
  onUsePowerup,
}: TeamHudProps) {
  const [targetingPowerup, setTargetingPowerup] = useState<PowerupType | null>(null);

  const handleInventoryClick = (type: PowerupType) => {
    const count = myTeam.powerups[type] ?? 0;
    if (count <= 0) return;
    const meta = POWERUP_META[type];
    astroSound.playClick();

    if (!meta.offensive) {
      onUsePowerup(type, null);
      return;
    }

    if (rivals.length === 0) {
      return;
    }
    setTargetingPowerup(type);
  };

  return (
    <>
      <header className="glass-panel sticky top-0 z-30 rounded-2xl p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Team identity */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/35 bg-slate-950/75">
              <RocketAvatar
                skin={myTeam.rocket_skin}
                trail={myTeam.trail_color}
                size={40}
                withTrail={false}
                shielded={myTeam.shield_active}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-orbitron text-sm font-bold text-white sm:text-base">
                  {myTeam.name}
                </span>
                <span className="rounded-md border border-violet-400/35 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-200">
                  {room.code}
                </span>
                <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                  {LEVEL_LABELS[room.active_level]}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 font-mono text-xs text-slate-300">
                <span>
                  Estrella{' '}
                  <strong className="text-amber-300">
                    {myTeam.current_node}/{TOTAL_STARS}
                  </strong>
                </span>
                <span>
                  Puntos <strong className="text-emerald-300">{myTeam.score}</strong>
                </span>
                {myTeam.shield_active && (
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Shield className="h-3.5 w-3.5" /> Escudo activo
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Connection status + Mute */}
          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold sm:inline-flex ${
                IS_SUPABASE_CONFIGURED
                  ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-amber-400/35 bg-amber-500/10 text-amber-200'
              }`}
            >
              {IS_SUPABASE_CONFIGURED ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {IS_SUPABASE_CONFIGURED ? 'Supabase Live' : 'Demo Local'}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-slate-200 active:scale-95"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
            </button>
          </div>
        </div>

        {/* Power-ups / Chetos Inventory */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-700/60 pt-3">
          <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Chetos:
          </span>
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
                title={noRivals ? 'Esperando rivales en la sala' : meta.description}
                onClick={() => handleInventoryClick(type)}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-transform active:scale-95 disabled:opacity-35 ${meta.colorClass}`}
              >
                <span>{meta.emoji}</span>
                <span className="hidden sm:inline">{meta.shortName}</span>
                <span className="rounded-md bg-slate-950/70 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Rival Target Selector Modal */}
      <AnimatePresence>
        {targetingPowerup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 8 }}
              className="glass-panel neon-border-violet w-full max-w-sm rounded-3xl p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crosshair className="h-5 w-5 text-amber-300" />
                  <h3 className="font-orbitron text-sm font-bold text-white">
                    {POWERUP_META[targetingPowerup].emoji} Elegir objetivo
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setTargetingPowerup(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mb-3 text-xs text-slate-300">
                {POWERUP_META[targetingPowerup].description}
              </p>

              <div className="space-y-2">
                {rivals.map((rival) => (
                  <button
                    key={rival.id}
                    type="button"
                    onClick={() => {
                      const t = targetingPowerup;
                      setTargetingPowerup(null);
                      onUsePowerup(t, rival.id);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-3 py-2.5 text-left transition-colors hover:border-amber-400/60 active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2.5">
                      <RocketAvatar
                        skin={rival.rocket_skin}
                        trail={rival.trail_color}
                        size={34}
                        withTrail={false}
                        shielded={rival.shield_active}
                      />
                      <div>
                        <div className="font-heading text-sm font-bold text-white">
                          {rival.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          Estrella {rival.current_node}/10 · {rival.score} pts
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-rose-200">
                      {rival.shield_active ? '🛡️ Escudo' : 'Atacar'}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
