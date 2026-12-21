import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { Challenge, ChallengeStage, validateStageAnswer } from '../data/challenges';
import { ActiveEffect, CharacterId, resolveCharacter } from '../types/astro';
import { astroSound } from '../utils/sound';

interface ChallengeModalProps {
  starNumber: number;
  challenge: Challenge;
  characterId: CharacterId;
  activeEffect: ActiveEffect | null;
  paused: boolean;
  onRecordWrongAnswer: () => Promise<void>;
  onCompleteStar: (elapsedMs: number) => Promise<void>;
  onClose: () => void;
}

const TYPE_BADGES: Record<ChallengeStage['type'], { label: string; bg: string }> = {
  algebra: { label: 'Álgebra / Ecuaciones', bg: '#2EC4B6' },
  crypto: { label: 'Criptograma / Lógica', bg: '#7B61FF' },
  riddle: { label: 'Acertijo / Física', bg: '#FF6B6B' },
};

function progressKey(starNumber: number): string {
  return `orbix_star_progress_${starNumber}`;
}

function loadSavedProgress(starNumber: number): { stageIdx: number; startedAt: number } {
  try {
    const raw = window.sessionStorage.getItem(progressKey(starNumber));
    if (raw) {
      const parsed = JSON.parse(raw) as { stageIdx?: number; startedAt?: number };
      const stageIdx = Math.max(0, Math.min(2, Number(parsed.stageIdx ?? 0)));
      const startedAt = Number(parsed.startedAt ?? Date.now());
      return { stageIdx, startedAt };
    }
  } catch {
    /* ignore */
  }
  return { stageIdx: 0, startedAt: Date.now() };
}

function saveProgress(starNumber: number, stageIdx: number, startedAt: number): void {
  try {
    window.sessionStorage.setItem(progressKey(starNumber), JSON.stringify({ stageIdx, startedAt }));
  } catch {
    /* ignore */
  }
}

export function clearStarProgress(starNumber?: number): void {
  try {
    if (starNumber !== undefined) {
      window.sessionStorage.removeItem(progressKey(starNumber));
    } else {
      for (let i = 1; i <= 10; i++) {
        window.sessionStorage.removeItem(progressKey(i));
      }
    }
  } catch {
    /* ignore */
  }
}

function fmtMmSs(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function ChallengeModal({
  starNumber,
  challenge,
  characterId,
  activeEffect,
  paused,
  onRecordWrongAnswer,
  onCompleteStar,
  onClose,
}: ChallengeModalProps) {
  const charMeta = resolveCharacter(characterId);
  const initial = loadSavedProgress(starNumber);

  const [stageIdx, setStageIdx] = useState(initial.stageIdx);
  const [startedAt] = useState(initial.startedAt);
  const [answer, setAnswer] = useState('');
  const [elapsedSec, setElapsedSec] = useState(() =>
    Math.floor((Date.now() - initial.startedAt) / 1000)
  );
  const [submitting, setSubmitting] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const stage = challenge.stages[Math.min(stageIdx, 2)];

  // Persist phase progress so freezes / closing modal never lose completed phases
  useEffect(() => {
    saveProgress(starNumber, stageIdx, startedAt);
  }, [starNumber, stageIdx, startedAt]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
      if (!paused) {
        setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
      }
      setCooldownSec((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [startedAt, paused]);

  const isGravityFlipped = Boolean(
    activeEffect?.type === 'gravity' && (activeEffect.expiresAt ?? 0) > nowMs
  );
  const gravityRemaining = isGravityFlipped
    ? Math.max(1, Math.ceil(((activeEffect!.expiresAt ?? nowMs) - nowMs) / 1000))
    : 0;

  const isBlockedByAsteroids = activeEffect?.type === 'asteroids';
  const speedBonusActive = elapsedSec < 180;
  const badge = TYPE_BADGES[stage.type];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || paused || isBlockedByAsteroids || cooldownSec > 0 || !answer.trim()) return;
    setSubmitting(true);

    const ok = validateStageAnswer(stage, answer);
    if (!ok) {
      astroSound.playError();
      setCooldownSec(4);
      setFeedback({
        type: 'err',
        text: '¡No coincide! Repasa las operaciones en papel (espera 4 s para reintentar).',
      });
      await onRecordWrongAnswer();
      setSubmitting(false);
      return;
    }

    // Correct!
    astroSound.playSuccess();
    if (stageIdx < 2) {
      const next = stageIdx + 1;
      setFeedback({
        type: 'ok',
        text: `¡Fase ${stageIdx + 1} superada! Avanzando a la Fase ${next + 1} de 3…`,
      });
      window.setTimeout(() => {
        setStageIdx(next);
        setAnswer('');
        setShowHint(false);
        setFeedback(null);
        setSubmitting(false);
      }, 650);
      return;
    }

    // All 3 phases solved -> Complete Star!
    setFeedback({ type: 'ok', text: `¡Estrella ${starNumber} completada al 100%!` });
    clearStarProgress(starNumber);
    await onCompleteStar(Date.now() - startedAt);
    setSubmitting(false);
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
        aria-label={`Misión Estrella ${starNumber}`}
        className="card-cream relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl p-5 sm:p-6"
      >
        {/* Gravity Alert Pill */}
        {isGravityFlipped && (
          <div className="mb-3 flex items-center justify-center gap-2 rounded-xl border-2 border-[#1F1B2E] bg-[#7B61FF] px-3 py-1.5 font-game text-xs font-bold text-white">
            <RotateCcw className="h-4 w-4 animate-spin" />
            ¡Gravedad invertida por {activeEffect?.byTeamName}! ({gravityRemaining}s)
          </div>
        )}

        {/* Header */}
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
                  ESTRELLA {starNumber} · {challenge.title}
                </span>
                <span
                  className="rounded-lg border-2 border-[#1F1B2E] px-2 py-0.5 font-game text-[10px] font-bold text-white"
                  style={{ backgroundColor: badge.bg }}
                >
                  {badge.label}
                </span>
              </div>
              <h3 className="mt-1 font-game text-lg font-bold text-[#1F1B2E] sm:text-xl">
                {stage.title}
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

        {/* 3-Phase Progress Stepper */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {challenge.stages.map((st, idx) => {
            const done = idx < stageIdx;
            const current = idx === stageIdx;
            return (
              <div
                key={st.id}
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#1F1B2E] px-2 py-1.5 font-game text-[11px] font-bold ${
                  done
                    ? 'bg-[#2EC4B6] text-[#0D2D2A]'
                    : current
                      ? 'bg-[#FFD166] text-[#1F1B2E]'
                      : 'bg-[#EFE2C8] text-[#7A7088]'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : <span>{idx + 1}.</span>}
                <span>
                  {st.type === 'algebra' ? 'Álgebra' : st.type === 'crypto' ? 'Código' : 'Enigma'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Timer Strip */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#EFE2C8] bg-[#FFFDF8] px-3.5 py-2 font-game text-xs font-bold text-[#3B3552]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className={`h-4 w-4 ${speedBonusActive ? 'text-[#2EC4B6]' : 'text-[#8C8398]'}`} />
            {fmtMmSs(elapsedSec)} · Fase {stageIdx + 1} de 3
          </span>
          <span className={speedBonusActive ? 'text-[#17786F]' : 'text-[#6D647B]'}>
            {speedBonusActive ? '🎁 < 03:00: ¡Ganas cheto o boost!' : `+${challenge.points} pts al terminar`}
          </span>
        </div>

        {/* Prompt & Featured Slate Expression */}
        <p className="mt-4 text-sm font-bold leading-relaxed text-[#2D283E] sm:text-[15px]">
          {stage.prompt}
        </p>

        {stage.expression && (
          <div className="mt-3 break-words rounded-2xl border-[3px] border-[#1F1B2E] bg-[#1B2040] px-4 py-4 text-center font-mono text-base font-bold tracking-wide text-[#FFD166] shadow-[0_4px_0_#0A0C1B] sm:text-xl">
            {stage.expression}
          </div>
        )}

        {/* Optional Hint */}
        {stage.hint && (
          <div className="mt-3">
            {showHint ? (
              <div className="rounded-xl border-2 border-[#1F1B2E] bg-[#FEF3C7] px-3 py-2 text-xs font-bold text-[#5C3D00]">
                <Sparkles className="mr-1 inline h-3.5 w-3.5 text-[#D97706]" />
                {stage.hint}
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
                ¿Necesitas una pista del Comandante?
              </button>
            )}
          </div>
        )}

        {/* Direct Numeric / Text Input (no random guessing!) */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            key={stage.id}
            type="text"
            inputMode={stage.inputMode === 'numeric' ? 'decimal' : 'text'}
            value={answer}
            autoFocus
            onChange={(e) => {
              setAnswer(e.target.value);
              if (feedback?.type === 'err') setFeedback(null);
            }}
            placeholder={
              stage.inputMode === 'numeric'
                ? 'Resultado numérico (ej: -3 o 0.5)'
                : 'Palabra descifrada completa'
            }
            disabled={submitting || paused || isBlockedByAsteroids}
            className="input-illustrated h-12 flex-1 rounded-2xl px-4 font-mono text-base font-bold uppercase"
          />
          <button
            type="submit"
            disabled={submitting || paused || isBlockedByAsteroids || cooldownSec > 0 || !answer.trim()}
            className="btn-juicy btn-turquoise flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold"
          >
            {cooldownSec > 0 ? (
              <span>Espera {cooldownSec}s</span>
            ) : feedback?.type === 'ok' ? (
              <Check className="h-4 w-4" />
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>{stageIdx < 2 ? 'Siguiente fase' : '¡Completar!'}</span>
              </>
            )}
          </button>
        </form>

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
