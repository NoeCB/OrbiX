import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { Challenge } from '../data/challenges';
import { ActiveEffect } from '../types/astro';
import { astroSound } from '../utils/sound';

interface ChallengeModalProps {
  starNumber: number;
  challenge: Challenge;
  activeEffect: ActiveEffect | null;
  paused: boolean;
  onSubmitAnswer: (answer: string, elapsedMs: number) => Promise<boolean>;
  onClose: () => void;
}

const TYPE_BADGES: Record<Challenge['type'], { label: string; cls: string }> = {
  algebra: { label: 'Álgebra / 2.º Grado', cls: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200' },
  crypto: { label: 'Criptograma / Lógica', cls: 'border-violet-400/40 bg-violet-500/15 text-violet-200' },
  riddle: { label: 'Acertijo / Física', cls: 'border-amber-400/40 bg-amber-500/15 text-amber-200' },
};

export function ChallengeModal({
  starNumber,
  challenge,
  activeEffect,
  paused,
  onSubmitAnswer,
  onClose,
}: ChallengeModalProps) {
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
  const speedBonusActive = elapsedSec < 30;
  const badge = TYPE_BADGES[challenge.type];

  const handleSubmit = async (valueToSend: string) => {
    if (submitting || paused || isBlockedByAsteroids || !valueToSend.trim()) return;
    setSubmitting(true);
    const ok = await onSubmitAnswer(valueToSend, Date.now() - openedAt);
    setSubmitting(false);
    if (ok) {
      setFeedback({ type: 'ok', text: '¡Correcto! Motores al máximo rumbo a la estrella…' });
    } else {
      setFeedback({ type: 'err', text: 'Respuesta incorrecta. ¡Revisa signos y operaciones!' });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/78 p-3 backdrop-blur-sm sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          rotate: isGravityFlipped ? 180 : 0,
        }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 180, damping: 20 }}
        role="dialog"
        aria-label={`Reto Estrella ${starNumber}`}
        className="glass-panel neon-border-cyan relative w-full max-w-lg rounded-3xl p-5 sm:p-6"
      >
        {/* Gravity Alert Pill */}
        {isGravityFlipped && (
          <div className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-violet-400/60 bg-violet-500/25 px-3 py-1.5 font-mono text-xs font-bold text-violet-100">
            <RotateCcw className="h-4 w-4 animate-spin" />
            ¡Gravedad Invertida por {activeEffect?.byTeamName}! ({gravityRemaining}s)
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-orbitron text-[11px] font-bold text-amber-200">
                ESTRELLA {starNumber}
              </span>
              <span className="rounded-md border border-slate-600 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                {challenge.level}.º ESO
              </span>
              <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
            <h3 className="mt-2 font-orbitron text-lg font-bold text-white sm:text-xl">
              {challenge.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              astroSound.playClick();
              onClose();
            }}
            aria-label="Cerrar reto"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 text-slate-300 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Timer & Speed Bonus */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/70 bg-slate-950/65 px-3 py-2 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <Clock className={`h-4 w-4 ${speedBonusActive ? 'text-emerald-300' : 'text-slate-400'}`} />
            {elapsedSec}s
          </span>
          <span className={speedBonusActive ? 'font-bold text-emerald-300' : 'text-slate-400'}>
            {speedBonusActive
              ? '⚡ <30 s: ¡Ganas Power-up!'
              : `+${challenge.points} pts al resolver`}
          </span>
        </div>

        {/* Prompt & Featured Expression */}
        <p className="mt-4 text-sm leading-relaxed text-slate-200">{challenge.prompt}</p>

        {challenge.expression && (
          <div className="mt-3 rounded-2xl border border-cyan-400/30 bg-slate-950/85 px-4 py-4 text-center font-mono text-xl font-bold tracking-wide text-cyan-200 sm:text-2xl">
            {challenge.expression}
          </div>
        )}

        {/* Optional Hint Toggle */}
        {challenge.hint && (
          <div className="mt-2.5">
            {showHint ? (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
                {challenge.hint}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  astroSound.playClick();
                  setShowHint(true);
                }}
                className="text-xs font-semibold text-amber-300 underline decoration-amber-400/50 underline-offset-2"
              >
                Ver pista rápida
              </button>
            )}
          </div>
        )}

        {/* Input Modes */}
        <div className="mt-4">
          {challenge.inputMode === 'choice' && challenge.options ? (
            <div className="grid grid-cols-2 gap-2.5">
              {challenge.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={submitting || paused || isBlockedByAsteroids}
                  onClick={() => handleSubmit(opt)}
                  className="min-h-[52px] rounded-2xl border border-cyan-400/40 bg-slate-900/85 px-3 font-mono text-base font-bold text-white transition-all hover:border-cyan-300 hover:bg-cyan-500/20 active:scale-95 disabled:opacity-45"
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
                    ? 'Escribe un número (ej: -3 o 4)'
                    : 'Escribe la palabra clave'
                }
                disabled={submitting || paused || isBlockedByAsteroids}
                className="h-12 flex-1 rounded-2xl border border-cyan-400/40 bg-slate-950/85 px-4 font-mono text-base font-bold text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/30 disabled:opacity-45"
              />
              <button
                type="submit"
                disabled={submitting || paused || isBlockedByAsteroids || !answer.trim()}
                className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-500 px-5 font-orbitron text-xs font-bold uppercase tracking-wide text-slate-950 active:scale-95 disabled:opacity-45"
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
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-center text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
