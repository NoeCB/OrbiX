import { describe, expect, it } from 'vitest';
import {
  STAR_MISSIONS,
  caesarShift,
  getChallengeForStar,
  numericKeyToWord,
  validateStageAnswer,
} from './challenges';

describe('OrbiX 45-minute multi-stage challenge bank', () => {
  it('has 10 stars × 3 stages (30 challenges) covering algebra, crypto, and riddle on every star', () => {
    expect(STAR_MISSIONS.length).toBe(10);
    for (let i = 0; i < 10; i++) {
      const star = getChallengeForStar('mix', i + 1, 'MATES1');
      expect(star.star).toBe(i + 1);
      expect(star.stages.length).toBe(3);
      expect(star.stages[0].type).toBe('algebra');
      expect(star.stages[1].type).toBe('crypto');
      expect(star.stages[2].type).toBe('riddle');
    }
  });

  it('every quadratic stage satisfies a*r² + b*r + c = 0 for all valid roots', () => {
    const quads = STAR_MISSIONS.flatMap((m) => m.stages).filter((s) => s.quad);
    expect(quads.length).toBeGreaterThanOrEqual(3);
    for (const st of quads) {
      const [a, b, c] = st.quad!;
      for (const r of st.validNumbers!) {
        expect(a * r * r + b * r + c).toBeCloseTo(0, 9);
        expect(validateStageAnswer(st, String(r))).toBe(true);
      }
    }
  });

  it('every Caesar cipher stage matches algorithmic shift strictly', () => {
    const caesars = STAR_MISSIONS.flatMap((m) => m.stages).filter((s) => s.caesar);
    expect(caesars.length).toBeGreaterThanOrEqual(5);
    for (const st of caesars) {
      const { word, shift } = st.caesar!;
      expect(caesarShift(word, shift)).toBe(st.expression);
      expect(validateStageAnswer(st, word)).toBe(true);
    }
  });

  it('every numeric-key crypto stage maps A=1..Z=26 strictly to the answer word', () => {
    const numericCryptos = STAR_MISSIONS.flatMap((m) => m.stages).filter((s) => s.numericKey);
    expect(numericCryptos.length).toBeGreaterThanOrEqual(5);
    for (const st of numericCryptos) {
      const decoded = numericKeyToWord(st.numericKey!);
      expect(decoded).toBe(st.validTexts![0]);
      expect(validateStageAnswer(st, decoded)).toBe(true);
    }
  });

  it('every single stage accepts its solution and rejects blank input', () => {
    for (const mission of STAR_MISSIONS) {
      for (const st of mission.stages) {
        expect(validateStageAnswer(st, '')).toBe(false);
        if (st.inputMode === 'numeric') {
          expect(st.validNumbers && st.validNumbers.length > 0).toBe(true);
          expect(validateStageAnswer(st, String(st.validNumbers![0]))).toBe(true);
        } else {
          expect(st.validTexts && st.validTexts.length > 0).toBe(true);
          expect(validateStageAnswer(st, st.validTexts![0])).toBe(true);
        }
      }
    }
  });
});
