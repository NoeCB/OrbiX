import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  LogOut,
  Rocket,
  Trophy,
} from 'lucide-react';
import {
  GameEvent,
  POWERUP_META,
  PowerupType,
  Room,
  TOTAL_STARS,
  Team,
} from '../types/astro';
import { getChallengeForStar, validateChallengeAnswer } from '../data/challenges';
import {
  clearMyTeamId,
  clearTeamEffect,
  ensureRoom,
  getEvents,
  getMyTeamId,
  getTeams,
  normalizeRoomCode,
  recordWrongAnswer,
  submitCorrectAnswer,
  subscribeRoom,
  usePowerup,
} from '../services/gameBackend';
import { astroSound } from '../utils/sound';
import { TeamHud } from '../components/TeamHud';
import { StarMap } from '../components/StarMap';
import { ChallengeModal } from '../components/ChallengeModal';
import {
  AsteroidOverlay,
  FreezeOverlay,
  GlobalPauseOverlay,
  SabotageToast,
} from '../components/SabotageOverlays';
import { RocketAvatar } from '../components/RocketAvatar';

export function PlayPage() {
  const { roomCode: rawCode } = useParams<{ roomCode: string }>();
  const roomCode = normalizeRoomCode(rawCode || 'MATES1');
  const navigate = useNavigate();

  const [room, setRoom] = useState<Room | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStar, setActiveStar] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => astroSound.isMuted());

  const toastTimerRef = useRef<number | null>(null);
  const lastEffectKeyRef = useRef<string | null>(null);
  const myTeamId = getMyTeamId(roomCode);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3600);
  }, []);

  const refresh = useCallback(async () => {
    const [r, t, ev] = await Promise.all([
      ensureRoom(roomCode),
      getTeams(roomCode),
      getEvents(roomCode),
    ]);
    setRoom(r);
    setTeams(t);
    setEvents(ev);
    setLoading(false);
  }, [roomCode]);

  useEffect(() => {
    if (!myTeamId) {
      navigate(`/?room=${roomCode}`, { replace: true });
      return;
    }
    refresh();
    const unsub = subscribeRoom(roomCode, () => {
      refresh();
    });
    return () => {
      unsub();
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [roomCode, myTeamId, navigate, refresh]);

  const myTeam = useMemo(
    () => teams.find((t) => t.id === myTeamId) ?? null,
    [teams, myTeamId]
  );

  // If kicked from room, send back to lobby gracefully
  useEffect(() => {
    if (!loading && myTeamId && teams.length >= 0 && !myTeam) {
      clearMyTeamId(roomCode);
      navigate(`/?room=${roomCode}`, { replace: true });
    }
  }, [loading, myTeamId, myTeam, teams.length, roomCode, navigate]);

  // Trigger audio/toast when a new sabotage lands on us
  useEffect(() => {
    const eff = myTeam?.active_effect;
    if (!eff) {
      lastEffectKeyRef.current = null;
      return;
    }
    const key = `${eff.type}-${eff.startedAt}`;
    if (lastEffectKeyRef.current !== key) {
      lastEffectKeyRef.current = key;
      if (eff.type === 'gravity') {
        astroSound.playGravityFlip();
        showToast(`🔄 ¡${eff.byTeamName} activó Gravedad Invertida!`);
      } else if (eff.type === 'asteroids') {
        astroSound.playLaser();
        showToast(`☄️ ¡${eff.byTeamName} lanzó una Lluvia de Asteroides!`);
      }
    }
  }, [myTeam?.active_effect, showToast]);

  // Auto-expire gravity effect after timer ends
  useEffect(() => {
    const eff = myTeam?.active_effect;
    if (!eff || eff.type !== 'gravity' || !eff.expiresAt || !myTeamId) return;
    const msLeft = eff.expiresAt - Date.now();
    if (msLeft <= 0) {
      clearTeamEffect(roomCode, myTeamId);
      return;
    }
    const timer = window.setTimeout(() => {
      clearTeamEffect(roomCode, myTeamId);
    }, msLeft + 80);
    return () => window.clearTimeout(timer);
  }, [myTeam?.active_effect, myTeamId, roomCode]);

  const activeChallenge = useMemo(() => {
    if (!activeStar || !room) return null;
    return getChallengeForStar(room.active_level, activeStar, room.code);
  }, [activeStar, room]);

  const rivals = useMemo(
    () => teams.filter((t) => t.id !== myTeamId),
    [teams, myTeamId]
  );

  const handleSubmitAnswer = async (answer: string, elapsedMs: number): Promise<boolean> => {
    if (!activeChallenge || !activeStar || !myTeamId) return false;
    const ok = validateChallengeAnswer(activeChallenge, answer);
    if (!ok) {
      astroSound.playError();
      await recordWrongAnswer(roomCode, myTeamId, activeStar);
      return false;
    }

    const res = await submitCorrectAnswer(
      roomCode,
      myTeamId,
      activeStar,
      elapsedMs,
      activeChallenge.points
    );
    astroSound.playSuccess();

    if (res.team.current_node >= TOTAL_STARS) {
      astroSound.playVictory();
      showToast('🏆 ¡ENHORABUENA! Habéis completado las 10 estrellas.');
    } else if (res.earnedPowerup) {
      showToast(
        `${res.bonusReason} Ganasteis ${POWERUP_META[res.earnedPowerup].emoji} ${POWERUP_META[res.earnedPowerup].name}.`
      );
    } else {
      showToast(`⭐ ¡Estrella ${activeStar} conquistada!`);
    }

    setTimeout(() => setActiveStar(null), 500);
    return true;
  };

  const handleUsePowerup = async (type: PowerupType, targetId: string | null) => {
    if (!myTeamId) return;
    if (type === 'hyperspace') astroSound.playHyperspace();
    else if (type === 'shield') astroSound.playShield();
    else astroSound.playLaser();

    const result = await usePowerup(roomCode, myTeamId, targetId, type);
    showToast(result.message);
  };

  const handleClearEffect = useCallback(() => {
    if (myTeamId) clearTeamEffect(roomCode, myTeamId);
  }, [roomCode, myTeamId]);

  if (loading || !room || !myTeam) {
    return (
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center">
        <div className="glass-panel rounded-2xl px-6 py-4 font-orbitron text-sm text-cyan-200">
          Sincronizando telemetría de la sala {roomCode}…
        </div>
      </div>
    );
  }

  const nextStar = Math.min(TOTAL_STARS, myTeam.current_node + 1);
  const finished = myTeam.current_node >= TOTAL_STARS;

  return (
    <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:px-5">
      <SabotageToast message={toastMsg} />

      <TeamHud
        room={room}
        myTeam={myTeam}
        rivals={rivals}
        muted={muted}
        onToggleMute={() => setMuted(astroSound.toggleMute())}
        onUsePowerup={handleUsePowerup}
      />

      {/* Interactive Star Map */}
      <StarMap
        teams={teams}
        myTeamId={myTeam.id}
        disabled={room.status === 'paused' || finished}
        onSelectStar={(n) => setActiveStar(n)}
      />

      {/* Quick Action Bar + Live Event Ticker */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
        {/* CTA / Victory Card */}
        {!finished ? (
          <div className="glass-panel flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Siguiente objetivo
              </div>
              <div className="font-orbitron text-lg font-bold text-white">
                Estrella {nextStar} de {TOTAL_STARS}
              </div>
              <p className="text-xs text-slate-300">
                Toca la estrella brillante en el mapa o pulsa el botón. ¡Si resuelves en &lt;30 s ganas un power-up!
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={room.status === 'paused'}
                onClick={() => {
                  astroSound.playClick();
                  setActiveStar(nextStar);
                }}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-5 font-orbitron text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-[0_0_24px_-6px_rgba(251,191,36,0.7)] active:scale-95 disabled:opacity-45"
              >
                <Rocket className="h-4 w-4" />
                Abrir Reto E{nextStar}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearMyTeamId(roomCode);
                  navigate('/');
                }}
                aria-label="Salir al lobby"
                className="flex min-h-[48px] w-12 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900/80 text-slate-300 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-panel neon-border-amber rounded-2xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Trophy className="h-10 w-10 text-amber-300" />
                <div>
                  <h2 className="font-orbitron text-xl font-extrabold text-amber-200">
                    ¡MISIÓN COMPLETADA!
                  </h2>
                  <p className="text-xs text-slate-200">
                    Puntuación final: <strong className="font-mono text-emerald-300">{myTeam.score} pts</strong> · Podio en vivo:
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearMyTeamId(roomCode);
                  navigate('/');
                }}
                className="min-h-[44px] rounded-xl border border-slate-600 bg-slate-900 px-4 text-xs font-bold text-slate-100 active:scale-95"
              >
                Volver al Lobby
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {teams.slice(0, 3).map((t, idx) => (
                <div
                  key={t.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-950/70 px-3 py-2"
                >
                  <span className="text-lg">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</span>
                  <RocketAvatar skin={t.rocket_skin} trail={t.trail_color} size={28} withTrail={false} />
                  <div className="min-w-0">
                    <div className="truncate font-heading text-xs font-bold text-white">{t.name}</div>
                    <div className="font-mono text-[10px] text-amber-200">{t.score} pts · E{t.current_node}</div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Mini Live Events Feed */}
        <div className="glass-panel rounded-2xl p-3.5">
          <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
            <Activity className="h-3.5 w-3.5" />
            Radar en vivo
          </div>
          <div className="max-h-[120px] space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
            {events.length === 0 ? (
              <p className="text-slate-500">Sin eventos recientes.</p>
            ) : (
              events.slice(0, 8).map((ev) => (
                <div key={ev.id} className="rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-slate-200">
                  {String(ev.payload?.message ?? ev.type)}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Active Challenge Modal */}
      <AnimatePresence>
        {activeStar && activeChallenge && !finished && (
          <ChallengeModal
            starNumber={activeStar}
            challenge={activeChallenge}
            activeEffect={myTeam.active_effect}
            paused={room.status === 'paused'}
            onSubmitAnswer={handleSubmitAnswer}
            onClose={() => setActiveStar(null)}
          />
        )}
      </AnimatePresence>

      {/* Sabotage & Global Pause Overlays */}
      <AnimatePresence>
        {room.status === 'paused' && <GlobalPauseOverlay />}
      </AnimatePresence>

      <AnimatePresence>
        {room.status !== 'paused' && myTeam.active_effect?.type === 'freeze' && (
          <FreezeOverlay effect={myTeam.active_effect} onExpired={handleClearEffect} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {room.status !== 'paused' && myTeam.active_effect?.type === 'asteroids' && (
          <AsteroidOverlay effect={myTeam.active_effect} onCleared={handleClearEffect} />
        )}
      </AnimatePresence>
    </div>
  );
}
