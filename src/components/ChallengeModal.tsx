import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { Challenge } from '../data/challenges';
import { ActiveEffect, CharacterId, resolveCharacter } from '../types/astro';
import { astroSound } from '../utils/sound';

interface ChallengeModalProps {
  starNumber: number;
  challenge: Challenge;
  characterId: CharacterId;
  activeEffect: ActiveEffect | null;
  paused: boolean;
  onSubmitAnswer: (answer: string, elapsedMs: number) => Promise<boolean>;
  onClose: () => void;
}

const TYPE_BADGES: Record<Challenge['type'], { label: string; bg: string }> = {
  algebra: { label: 'Álgebra / Ecuaciones', bg: '#2EC4B6' },
  crypto: { label: 'Criptograma / Lógica', bg: '#7B61FF' },
  riddle: { label: 'Acertijo / Física', bg: '#FF6B6B' },
};

export function ChallengeModal({
  starNumber,
  challenge,
  characterId,
  activeEffect,
  paused,
  onSubmitAnswer,
  onClose,
}: ChallengeModalProps) {
  const charMeta = resolveCharacter(characterId);
  const [answer, setAnswer] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [openedAt] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setAnswer('');
    setFeedback(null);
    setShowHint(false);
  }, [challenge.id]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      if (!paused) {
        setElapsedSec(Math.floor((Date.now() - openedAt) / 1000));
      }
    }, 300);
    return () => window.clearInterval(id);
  }, [openedAt, paused]);

  const isGravityFlipped = Boolean(
    activeEffect?.type === 'gravity' && (activeEffect.expiresAt ?? 0) > nowMs
  );
  const gravityRemaining = isGravityFlipped
    ? Math.max(1, Math.ceil(((activeEffect!.expiresAt ?? nowMs) - nowMs) / 1000))
    : 0;

  const isBlockedByAsteroids = activeEffect?.type === 'asteroids';
  const speedBonusActive = elapsedSec < 45;
  const badge = TYPE_BADGES[challenge.type];

  const handleSubmit = async (val: string) => {
    if (submitting || paused || isBlockedByAsteroids || !val.trim()) return;
    setSubmitting(true);
    const ok = await onSubmitAnswer(val, Date.now() - openedAt);
    setSubmitting(false);
    if (ok) {
      setFeedback({ type: 'ok', text: '¡Exacto! ¡Genial trabajo!' });
    } else {
      setFeedback({ type: 'err', text: '¡Uy, casi! Revisa signos y cuentas.' });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0D1D]/78 p-3 sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          rotate: isGravityFlipped ? 180 : 0,
        }}
        exit={{ opacity: 0, scale: 0.92, y: 14 }}
        transition={{ type: 'spring', stiffness: 190, damping: 20 }}
        role="dialog"
        aria-label={`Enigma Estrella ${starNumber}`}
        className="card-cream relative w-full max-w-lg rounded-3xl p-5 sm:p-6"
      >
        {/* Gravity Alert Pill */}
        {isGravityFlipped && (
          <div className="mb-3 flex items-center justify-center gap-2 rounded-xl border-2 border-[#1F1B2E] bg-[#7B61FF] px-3 py-1.5 font-game text-xs font-bold text-white">
            <RotateCcw className="h-4 w-4 animate-spin" />
            ¡Gravedad invertida por {activeEffect?.byTeamName}! ({gravityRemaining}s)
          </div>
        )}

        {/* Header with Portrait */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <img
              src={charMeta.img}
              alt={charMeta.title}
              className="h-14 w-14 shrink-0 rounded-2xl border-[2.5px] border-[#1F1B2E] object-contain"
              style={{ backgroundColor: charMeta.badgeBg }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-lg border-2 border-[#1F1B2E] bg-[#FFD166] px-2 py-0.5 font-game text-[11px] font-bold text-[#1F1B2E]">
                  ESTRELLA {starNumber}
                </span>
                <span className="rounded-lg border-2 border-[#1F1B2E] bg-[#1B2040] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {challenge.level}.º ESO
                </span>
                <span
                  className="rounded-lg border-2 border-[#1F1B2E] px-2 py-0.5 font-game text-[10px] font-bold text-white"
                  style={{ backgroundColor: badge.bg }}
                >
                  {badge.label}
                </span>
              </div>
              <h3 className="mt-1 font-game text-xl font-bold text-[#1F1B2E]">
                {challenge.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              astroSound.playClick();
              onClose();
            }}
            aria-label="Cerrar reto"
            className="btn-juicy btn-coral flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Timer Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#EFE2C8] bg-[#FFFDF8] px-3.5 py-2 font-game text-xs font-bold text-[#3B3552]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className={`h-4 w-4 ${speedBonusActive ? 'text-[#2EC4B6]' : 'text-[#8C8398]'}`} />
            {elapsedSec}s
          </span>
          <span className={speedBonusActive ? 'text-[#17786F]' : 'text-[#6D647B]'}>
            {speedBonusActive ? '🎁 <45 s: ¡Ganas un cheto o boost!' : `+${challenge.points} pts al resolver`}
          </span>
        </div>

        {/* Prompt & Featured Slate Expression */}
        <p className="mt-4 text-sm font-bold leading-relaxed text-[#2D283E]">
          {challenge.prompt}
        </p>

        {challenge.expression && (
          <div className="mt-3 rounded-2xl border-[3px] border-[#1F1B2E] bg-[#1B2040] px-4 py-4 text-center font-mono text-xl font-bold tracking-wide text-[#FFD166] shadow-[0_4px_0_#0A0C1B] sm:text-2xl">
            {challenge.expression}
          </div>
        )}

        {/* Optional Hint */}
        {challenge.hint && (
          <div className="mt-3">
            {showHint ? (
              <div className="rounded-xl border-2 border-[#1F1B2E] bg-[#FEF3C7] px-3 py-2 text-xs font-bold text-[#5C3D00]">
                <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[#D97706]" />
                {challenge.hint}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  astroSound.playClick();
                  setShowHint(true);
                }}
                className="font-game text-xs font-bold text-[#7B61FF] underline decoration-2 underline-offset-2"
              >
                ¿Necesitas una pista?
              </button>
            )}
          </div>
        )}

        {/* Inputs */}
        <div className="mt-4">
          {challenge.inputMode === 'choice' && challenge.options ? (
            <div className="grid grid-cols-2 gap-2.5">
              {challenge.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={submitting || paused || isBlockedByAsteroids}
                  onClick={() => handleSubmit(opt)}
                  className="btn-juicy btn-violet min-h-[52px] rounded-2xl px-3 font-mono text-base font-bold"
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit(answer);
              }}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="text"
                inputMode={challenge.inputMode === 'numeric' ? 'decimal' : 'text'}
                value={answer}
                autoFocus
                onChange={(e) => {
                  setAnswer(e.target.value);
                  if (feedback?.type === 'err') setFeedback(null);
                }}
                placeholder={
                  challenge.inputMode === 'numeric'
                    ? 'Número (ej: -3 o 4)'
                    : 'Palabra clave'
                }
                disabled={submitting || paused || isBlockedByAsteroids}
                className="input-illustrated h-12 flex-1 rounded-2xl px-4 font-mono text-base font-bold"
              />
              <button
                type="submit"
                disabled={submitting || paused || isBlockedByAsteroids || !answer.trim()}
                className="btn-juicy btn-turquoise flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold"
              >
                {feedback?.type === 'ok' ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                Enviar
              </button>
            </form>
          )}
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`mt-3 rounded-xl border-2 border-[#1F1B2E] px-3.5 py-2 text-center font-game text-xs font-bold ${
              feedback.type === 'ok'
                ? 'bg-[#2EC4B6] text-[#0D2D2A]'
                : 'bg-[#FF6B6B] text-white'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
