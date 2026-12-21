import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Shield, Zap } from 'lucide-react';
import {
  CharacterId,
  OFFICIAL_ASSETS,
  POWERUP_META,
  PowerupType,
  Team,
  resolveCharacter,
} from '../types/astro';
import { astroSound } from '../utils/sound';

export interface DialogueLine {
  speaker: 'commander' | 'astronaut';
  text: string;
}

export type DialogueScene =
  | {
      kind: 'standard';
      id: string;
      lines: DialogueLine[];
      ctaLabel?: string;
    }
  | {
      kind: 'reward_boost';
      id: string;
      powerup: PowerupType;
      bonusReason: string;
    }
  | {
      kind: 'reward_sabotage';
      id: string;
      powerup: PowerupType;
      bonusReason: string;
      rivals: Team[];
    }
  | {
      kind: 'sabotage_alert';
      id: string;
      powerup: PowerupType;
      attackerName: string;
    };

interface DialogueOverlayProps {
  scene: DialogueScene;
  teamName: string;
  characterId: CharacterId;
  onClose: () => void;
  onActivateBoost?: (powerup: PowerupType) => void;
  onSendSabotage?: (powerup: PowerupType, targetTeamId: string) => void;
}

/**
 * Reusable Professor Layton-style Visual Novel Dialogue Overlay.
 * Left: Commander (/characters/commander.png or /characters/commander-alert.png).
 * Right: Chosen Astronaut (boy/girl/cat PNG flipped horizontally to face left).
 */
export function DialogueOverlay({
  scene,
  teamName,
  characterId,
  onClose,
  onActivateBoost,
  onSendSabotage,
}: DialogueOverlayProps) {
  const charMeta = resolveCharacter(characterId);
  const isAlert = scene.kind === 'sabotage_alert';

  // Compute dialogue lines for this scene
  const lines: DialogueLine[] = (() => {
    if (scene.kind === 'standard') return scene.lines;
    if (scene.kind === 'reward_boost') {
      const p = POWERUP_META[scene.powerup];
      return [
        {
          speaker: 'commander',
          text: `¡Olé, ${teamName}! ${scene.bonusReason} Habéis ganado una mejora para vuestra nave: ${p.emoji} ${p.name}. ${p.description}.`,
        },
      ];
    }
    if (scene.kind === 'reward_sabotage') {
      const p = POWERUP_META[scene.powerup];
      return [
        {
          speaker: 'commander',
          text: `¡Vaya hallazgo, ${teamName}! ${scene.bonusReason} Habéis conseguido ${p.emoji} ${p.name}. ¿A qué equipo rival se lo queréis mandar?`,
        },
      ];
    }
    const p = POWERUP_META[scene.powerup];
    return [
      {
        speaker: 'commander',
        text: `¡¡Oh, no!! ¡El equipo ${scene.attackerName} nos acaba de lanzar ${p.emoji} ${p.name}! ¡Sujetaos fuerte!`,
      },
    ];
  })();

  const [lineIdx, setLineIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [sendingToName, setSendingToName] = useState<string | null>(null);

  const activeLine = lines[Math.min(lineIdx, lines.length - 1)];
  const fullText = activeLine.text;
  const isTyping = typedCount < fullText.length;

  useEffect(() => {
    setLineIdx(0);
    setTypedCount(0);
    setSendingToName(null);
  }, [scene.id]);

  // Alert sound on sabotage incoming
  useEffect(() => {
    if (isAlert) {
      astroSound.playAlert();
      const auto = window.setTimeout(onClose, 3600);
      return () => window.clearTimeout(auto);
    }
  }, [isAlert, onClose]);

  // Typewriter effect with soft Layton blips
  useEffect(() => {
    if (typedCount >= fullText.length) return;
    const id = window.setTimeout(() => {
      setTypedCount((prev) => {
        const next = Math.min(fullText.length, prev + 2);
        if (next % 4 === 0 && fullText[next - 1] !== ' ') {
          astroSound.playDialogueBlip(activeLine.speaker === 'commander');
        }
        return next;
      });
    }, 22);
    return () => window.clearTimeout(id);
  }, [typedCount, fullText, activeLine.speaker]);

  const advanceStandard = () => {
    if (sendingToName) return;
    if (isTyping) {
      setTypedCount(fullText.length);
      return;
    }
    if (scene.kind === 'standard') {
      if (lineIdx < lines.length - 1) {
        astroSound.playClick();
        setLineIdx((i) => i + 1);
        setTypedCount(0);
      } else {
        astroSound.playClick();
        onClose();
      }
    } else if (scene.kind === 'sabotage_alert') {
      astroSound.playClick();
      onClose();
    }
  };

  // Keyboard support (Space / Enter) for standard/alert dialogues
  useEffect(() => {
    if (scene.kind === 'reward_boost' || scene.kind === 'reward_sabotage') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advanceStandard();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleFireAtRival = (rival: Team) => {
    if (scene.kind !== 'reward_sabotage' || sendingToName) return;
    astroSound.playLaser();
    setSendingToName(rival.name);
    window.setTimeout(() => {
      onSendSabotage?.(scene.powerup, rival.id);
    }, 850);
  };

  const commanderSpeaking = activeLine.speaker === 'commander';
  const astronautSpeaking = activeLine.speaker === 'astronaut';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col justify-end bg-[#0B0D1D]/70 px-3 pb-4 pt-12 sm:px-6 sm:pb-6"
    >
      {/* Flying Sabotage Send Mini-Animation */}
      <AnimatePresence>
        {sendingToName && scene.kind === 'reward_sabotage' && (
          <motion.div
            initial={{ scale: 0.4, x: -160, y: 120, opacity: 1 }}
            animate={{ scale: 1.4, x: 180, y: -140, opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeInOut' }}
            className="pointer-events-none fixed left-1/2 top-1/2 z-[60] -translate-x-1/2 -translate-y-1/2 text-6xl"
          >
            {POWERUP_META[scene.powerup].emoji}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto flex w-full max-w-4xl flex-col items-center">
        {/* Two Large Character Busts Facing Each Other */}
        <div className="pointer-events-none relative -mb-5 flex w-full items-end justify-between px-1 sm:-mb-7 sm:px-6">
          {/* LEFT: Commander (normal or SCARED alert!) */}
          <motion.div
            animate={
              isAlert
                ? { x: [-7, 7, -6, 6, -3, 3, 0], y: [0, -5, 0] }
                : commanderSpeaking
                  ? { y: [0, -8, 0], scale: 1.02 }
                  : { y: 0, scale: 0.96 }
            }
            transition={
              isAlert
                ? { duration: 0.45, repeat: Infinity, repeatDelay: 0.3 }
                : { duration: 0.9, repeat: commanderSpeaking ? Infinity : 0, ease: 'easeInOut' }
            }
            className={`relative h-40 w-40 transition-all sm:h-56 sm:w-56 ${
              commanderSpeaking || isAlert ? 'brightness-100 opacity-100' : 'brightness-75 opacity-80'
            }`}
          >
            <img
              src={isAlert ? OFFICIAL_ASSETS.commanderAlert : OFFICIAL_ASSETS.commander}
              alt={isAlert ? 'Comandante asustado' : 'Comandante Kepler'}
              className="char-sticker h-full w-full object-contain object-bottom"
            />
          </motion.div>

          {/* RIGHT: Team's Chosen Astronaut (mirrored to face Commander!) */}
          <motion.div
            animate={
              isAlert
                ? { x: [4, -4, 3, -3, 0], y: [0, 3, 0] }
                : astronautSpeaking
                  ? { y: [0, -8, 0], scale: 1.02 }
                  : { y: 0, scale: 0.96 }
            }
            transition={
              isAlert
                ? { duration: 0.35, repeat: Infinity, repeatDelay: 0.4 }
                : { duration: 0.9, repeat: astronautSpeaking ? Infinity : 0, ease: 'easeInOut' }
            }
            className={`relative h-36 w-36 transition-all sm:h-52 sm:w-52 ${
              astronautSpeaking || isAlert ? 'brightness-100 opacity-100' : 'brightness-75 opacity-80'
            }`}
          >
            <img
              src={charMeta.img}
              alt={charMeta.title}
              style={{ transform: 'scaleX(-1)' }}
              className="char-sticker h-full w-full object-contain object-bottom"
            />
          </motion.div>
        </div>

        {/* Cream Illustrated Layton Dialogue Box */}
        <div
          onClick={
            scene.kind === 'standard' || scene.kind === 'sabotage_alert'
              ? advanceStandard
              : undefined
          }
          className={`card-cream relative z-10 w-full rounded-3xl p-4 pt-6 sm:p-6 sm:pt-7 ${
            scene.kind === 'standard' || scene.kind === 'sabotage_alert' ? 'cursor-pointer' : ''
          }`}
        >
          {/* Nameplate Tab */}
          <div
            className="absolute -top-4 left-5 rounded-xl border-[2.5px] border-[#1F1B2E] px-4 py-1 font-game text-xs font-bold tracking-wide text-white shadow-[0_3px_0_#1F1B2E] sm:text-sm"
            style={{
              backgroundColor: isAlert
                ? '#FF6B6B'
                : commanderSpeaking
                  ? '#1B2040'
                  : charMeta.accent,
              color: !commanderSpeaking && charMeta.id === 'cat' ? '#1F1B2E' : '#FFFDF8',
            }}
          >
            {commanderSpeaking
              ? isAlert
                ? '¡ALERTA! Comandante Kepler'
                : 'Comandante Kepler'
              : `${charMeta.name} (${teamName})`}
          </div>

          {/* Typewriter Text */}
          <p className="min-h-[3.5rem] text-[15px] font-bold leading-relaxed text-[#1F1B2E] sm:text-lg">
            {sendingToName
              ? `¡Pium! ¡${POWERUP_META[scene.kind === 'reward_sabotage' ? scene.powerup : 'freeze'].name} enviado directo a ${sendingToName}!`
              : fullText.slice(0, typedCount)}
          </p>

          {/* Interactive Actions by Scene Type */}
          {scene.kind === 'reward_boost' && !isTyping && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  astroSound.playClick();
                  onActivateBoost?.(scene.powerup);
                }}
                className="btn-juicy btn-turquoise flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold"
              >
                {scene.powerup === 'shield' ? <Shield className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
                ¡Activar {POWERUP_META[scene.powerup].shortName} ahora!
              </button>
              <button
                type="button"
                onClick={() => {
                  astroSound.playClick();
                  onClose();
                }}
                className="btn-juicy btn-cream min-h-[48px] rounded-2xl px-5 text-sm font-bold"
              >
                Guardar en mochila
              </button>
            </div>
          )}

          {scene.kind === 'reward_sabotage' && !isTyping && !sendingToName && (
            <div className="mt-4 space-y-3">
              {scene.rivals.length > 0 ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {scene.rivals.map((rival) => {
                    const rc = resolveCharacter(rival.rocket_skin);
                    return (
                      <button
                        key={rival.id}
                        type="button"
                        onClick={() => handleFireAtRival(rival)}
                        className="btn-juicy btn-coral flex min-h-[54px] items-center gap-2.5 rounded-2xl px-3 py-2 text-left"
                      >
                        <img
                          src={rc.img}
                          alt={rc.title}
                          className="h-10 w-10 shrink-0 rounded-full border-2 border-[#1F1B2E] bg-[#FFF8EB] object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-game text-sm font-bold leading-tight text-white">
                            {rival.name}
                          </div>
                          <div className="font-mono text-[10px] font-bold text-[#FFE4E4]">
                            E{rival.current_node}/10 {rival.shield_active ? '· 🛡️ Escudo' : '· ¡Atacar!'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl border-2 border-[#EFE2C8] bg-[#FFFDF8] px-3 py-2 text-xs font-bold text-[#5C5368]">
                  Aún no hay otros equipos conectados. ¡Se guardó en tu mochila de chetos!
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    astroSound.playClick();
                    onClose();
                  }}
                  className="btn-juicy btn-gold min-h-[44px] rounded-2xl px-5 text-xs font-bold"
                >
                  Guardar para luego
                </button>
              </div>
            </div>
          )}

          {/* Blinking Continue Arrow for Standard / Alert */}
          {(scene.kind === 'standard' || scene.kind === 'sabotage_alert') && (
            <div className="mt-3 flex items-center justify-end gap-2">
              {scene.kind === 'standard' && lineIdx === lines.length - 1 && !isTyping && scene.ctaLabel ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    advanceStandard();
                  }}
                  className="btn-juicy btn-gold rounded-2xl px-5 py-2.5 text-sm font-bold"
                >
                  {scene.ctaLabel}
                </button>
              ) : scene.kind === 'sabotage_alert' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                  className="btn-juicy btn-coral rounded-2xl px-5 py-2.5 text-sm font-bold"
                >
                  ¡Aguantad!
                </button>
              ) : (
                <span className="animate-arrow-bob inline-flex items-center gap-1 rounded-lg bg-[#FFD166] px-2.5 py-1 font-game text-xs font-bold text-[#1F1B2E] border-2 border-[#1F1B2E]">
                  {isTyping ? '···' : 'Pulsa ▼'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
