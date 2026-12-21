import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import {
  GameEvent,
  POWERUP_META,
  PowerupType,
  Room,
  TOTAL_STARS,
  Team,
  resolveCharacter,
} from '../types/astro';
import { getChallengeForStar } from '../data/challenges';
import {
  SINGLE_ROOM_CODE,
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
import { ChallengeModal, clearStarProgress } from '../components/ChallengeModal';
import {
  AsteroidOverlay,
  FreezeOverlay,
  GlobalPauseOverlay,
  SabotageToast,
} from '../components/SabotageOverlays';
import { DialogueOverlay, DialogueScene } from '../components/DialogueOverlay';

export function PlayPage() {
  const { roomCode: rawCode } = useParams<{ roomCode: string }>();
  const roomCode = normalizeRoomCode(rawCode || SINGLE_ROOM_CODE);
  const navigate = useNavigate();

  const [room, setRoom] = useState<Room | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [, setEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStar, setActiveStar] = useState<number | null>(null);
  const [dialogue, setDialogue] = useState<DialogueScene | null>(null);
  const [alertAckedKey, setAlertAckedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => astroSound.isMuted());

  const toastTimerRef = useRef<number | null>(null);
  const welcomedRef = useRef(false);
  const seenEffectKeyRef = useRef<string | null>(null);
  const myTeamId = getMyTeamId(roomCode);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3400);
  }, []);

  // Seamless live refresh via Realtime (NO browser page reload!)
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

  // Redirect gently if kicked from room
  useEffect(() => {
    if (!loading && myTeamId && !myTeam) {
      clearMyTeamId(roomCode);
      navigate(`/?room=${roomCode}`, { replace: true });
    }
  }, [loading, myTeamId, myTeam, roomCode, navigate]);

  // 1) WELCOME LAYTON DIALOGUE (once when entering map)
  useEffect(() => {
    if (!myTeam || welcomedRef.current) return;
    welcomedRef.current = true;
    const myChar = resolveCharacter(myTeam.rocket_skin);
    setDialogue({
      kind: 'standard',
      id: `welcome-${myTeam.id}`,
      lines: [
        {
          speaker: 'commander',
          text: `¡Ah, hola, ${myTeam.name}! Bienvenidos a la expedición OrbiX. Vuestra misión es cruzar la Ruta de Kepler hasta el portal Kepler-X.`,
        },
        {
          speaker: 'astronaut',
          text: myChar.id === 'cat'
            ? '¡Miau! ¡Conseguiríamos un montón de premios y chetos en cada estrella!'
            : '¡Estamos listos, Comandante! ¡Vamos a por la Estrella 1!',
        },
      ],
      ctaLabel: '¡Al mapa!',
    });
  }, [myTeam]);

  // 2) INCOMING SABOTAGE ALERT (Scared Commander BEFORE effect activates!)
  const activeEffectKey = myTeam?.active_effect
    ? `${myTeam.active_effect.type}-${myTeam.active_effect.startedAt}`
    : null;

  useEffect(() => {
    const eff = myTeam?.active_effect;
    if (!eff || !activeEffectKey) {
      seenEffectKeyRef.current = null;
      return;
    }
    if (seenEffectKeyRef.current !== activeEffectKey) {
      seenEffectKeyRef.current = activeEffectKey;
      setDialogue({
        kind: 'sabotage_alert',
        id: `alert-${activeEffectKey}`,
        powerup: eff.type,
        attackerName: eff.byTeamName,
      });
    }
  }, [myTeam?.active_effect, activeEffectKey]);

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
    return getChallengeForStar('mix', activeStar, room.code);
  }, [activeStar, room]);

  const rivals = useMemo(
    () => teams.filter((t) => t.id !== myTeamId),
    [teams, myTeamId]
  );

  // Clear saved phase progress if the teacher resets the room
  useEffect(() => {
    if (myTeam && myTeam.current_node === 0) {
      clearStarProgress();
    }
  }, [myTeam?.current_node]);

  // 3) SOLVING ALL 3 PHASES OF A STAR → CELEBRATION & BOOST / SABOTAGE LAYTON DIALOGUE!
  const handleRecordWrongAnswer = useCallback(async () => {
    if (!activeStar || !myTeamId) return;
    await recordWrongAnswer(roomCode, myTeamId, activeStar);
  }, [roomCode, myTeamId, activeStar]);

  const handleCompleteStar = async (elapsedMs: number): Promise<void> => {
    if (!activeChallenge || !activeStar || !myTeamId || !myTeam) return;

    const res = await submitCorrectAnswer(
      roomCode,
      myTeamId,
      activeStar,
      elapsedMs,
      activeChallenge.points
    );
    astroSound.playSuccess();
    setActiveStar(null);

    if (res.team.current_node >= TOTAL_STARS) {
      astroSound.playVictory();
      setDialogue({
        kind: 'standard',
        id: `win-${Date.now()}`,
        lines: [
          {
            speaker: 'commander',
            text: `¡INCREÍBLE, ${myTeam.name}! ¡Habéis completado las 10 estrellas de la Ruta de Kepler con ${res.team.score} puntos!`,
          },
        ],
        ctaLabel: '¡Ver podio!',
      });
      return;
    }

    if (res.earnedPowerup) {
      const pMeta = POWERUP_META[res.earnedPowerup];
      if (pMeta.offensive) {
        setDialogue({
          kind: 'reward_sabotage',
          id: `rew-sab-${Date.now()}`,
          powerup: res.earnedPowerup,
          bonusReason: res.bonusReason || '¡Excelente trabajo!',
          rivals,
        });
      } else {
        setDialogue({
          kind: 'reward_boost',
          id: `rew-bst-${Date.now()}`,
          powerup: res.earnedPowerup,
          bonusReason: res.bonusReason || '¡Excelente trabajo!',
        });
      }
      return;
    }

    setDialogue({
      kind: 'standard',
      id: `next-${Date.now()}`,
      lines: [
        {
          speaker: 'commander',
          text: `¡Brutal, ${myTeam.name}! Ahora ponemos rumbo a la Estrella ${res.team.current_node + 1}. ¡A por ella!`,
        },
      ],
      ctaLabel: '¡Seguir viaje!',
    });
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

  const handleCloseDialogue = useCallback(() => {
    if (dialogue?.kind === 'sabotage_alert' && activeEffectKey) {
      setAlertAckedKey(activeEffectKey);
    }
    setDialogue(null);
  }, [dialogue?.kind, activeEffectKey]);

  if (loading || !room || !myTeam) {
    return (
      <div className="relative z-10 flex min-h-[100dvh] items-center justify-center px-4">
        <div className="card-cream rounded-3xl px-6 py-4 font-game text-base font-bold text-[#1F1B2E]">
          Conectando con la Ruta de Kepler ({roomCode})…
        </div>
      </div>
    );
  }

  const myChar = resolveCharacter(myTeam.rocket_skin);
  const nextStar = Math.min(TOTAL_STARS, myTeam.current_node + 1);
  const finished = myTeam.current_node >= TOTAL_STARS;
  const sabotageEffectReady = Boolean(
    myTeam.active_effect && activeEffectKey && alertAckedKey === activeEffectKey
  );

  return (
    <div className="relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden">
      <SabotageToast message={toastMsg} />

      {/* Full-Viewport Constellation Map (100% of screen, no boxed frame!) */}
      <div className="flex h-full w-full items-center justify-center pb-20 pt-20">
        <StarMap
          teams={teams}
          myTeamId={myTeam.id}
          disabled={room.status === 'paused' || finished || Boolean(dialogue)}
          onSelectStar={(n) => setActiveStar(n)}
        />
      </div>

      {/* Minimal Floating HUD */}
      <TeamHud
        room={room}
        myTeam={myTeam}
        rivals={rivals}
        muted={muted}
        onToggleMute={() => setMuted(astroSound.toggleMute())}
        onExit={() => {
          clearMyTeamId(roomCode);
          navigate('/');
        }}
        onUsePowerup={handleUsePowerup}
        onExploreStar={() => setActiveStar(nextStar)}
      />

      {/* Victory Podium Card (Star 10 reached) */}
      <AnimatePresence>
        {finished && !dialogue && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0D1D]/72 p-4"
          >
            <div className="card-cream w-full max-w-md rounded-3xl p-6 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-[3px] border-[#1F1B2E] bg-[#FFD166]">
                <Trophy className="h-9 w-9 text-[#1F1B2E]" />
              </div>
              <h2 className="font-game text-2xl font-bold text-[#1F1B2E]">
                ¡Misión Kepler Completada!
              </h2>
              <p className="mt-1 text-sm font-bold text-[#5C5368]">
                {myTeam.name} · <strong className="text-[#17786F]">{myTeam.score} pts</strong>
              </p>

              <div className="mt-4 space-y-2 text-left">
                {teams.slice(0, 5).map((t, idx) => {
                  const tc = resolveCharacter(t.rocket_skin);
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#1F1B2E] bg-[#FFFDF8] px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-game text-base">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                        </span>
                        <img
                          src={tc.img}
                          alt={tc.title}
                          className="h-8 w-8 rounded-full border border-[#1F1B2E] bg-[#EFE2C8] object-contain"
                        />
                        <span className="font-game text-sm font-bold text-[#1F1B2E]">{t.name}</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#17786F]">
                        {t.score} pts
                      </span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  clearMyTeamId(roomCode);
                  navigate('/');
                }}
                className="btn-juicy btn-gold mt-5 h-12 w-full rounded-2xl text-sm font-bold"
              >
                Volver al Lobby
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Challenge Modal */}
      <AnimatePresence>
        {activeStar && activeChallenge && !finished && (
          <ChallengeModal
            starNumber={activeStar}
            challenge={activeChallenge}
            characterId={myChar.id}
            activeEffect={sabotageEffectReady ? myTeam.active_effect : null}
            paused={room.status === 'paused'}
            onRecordWrongAnswer={handleRecordWrongAnswer}
            onCompleteStar={handleCompleteStar}
            onClose={() => setActiveStar(null)}
          />
        )}
      </AnimatePresence>

      {/* Professor Layton Dialogue System */}
      <AnimatePresence>
        {dialogue && (
          <DialogueOverlay
            scene={dialogue}
            teamName={myTeam.name}
            characterId={myChar.id}
            onClose={handleCloseDialogue}
            onActivateBoost={(p) => {
              setDialogue(null);
              handleUsePowerup(p, null);
            }}
            onSendSabotage={(p, targetId) => {
              setDialogue(null);
              handleUsePowerup(p, targetId);
            }}
          />
        )}
      </AnimatePresence>

      {/* Global Pause & Sabotage Overlays (after Commander alert) */}
      <AnimatePresence>
        {room.status === 'paused' && <GlobalPauseOverlay />}
      </AnimatePresence>

      <AnimatePresence>
        {room.status !== 'paused' && sabotageEffectReady && myTeam.active_effect?.type === 'freeze' && (
          <FreezeOverlay effect={myTeam.active_effect} onExpired={handleClearEffect} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {room.status !== 'paused' && sabotageEffectReady && myTeam.active_effect?.type === 'asteroids' && (
          <AsteroidOverlay effect={myTeam.active_effect} onCleared={handleClearEffect} />
        )}
      </AnimatePresence>
    </div>
  );
}
