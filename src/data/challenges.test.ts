import { describe, expect, it } from 'vitest';
import { EsoLevel, RoomLevel } from '../types/astro';
import {
  CHALLENGES,
  caesarShift,
  getChallengeForStar,
  validateChallengeAnswer,
} from './challenges';

describe('ASTRO-ESO challenge bank verification', () => {
  it('has 10 challenges for each ESO level (1..4) covering algebra, crypto, and riddle', () => {
    for (const lvl of [1, 2, 3, 4] as EsoLevel[]) {
      const subset = CHALLENGES.filter((c) => c.level === lvl);
      expect(subset.length).toBeGreaterThanOrEqual(10);
      expect(subset.some((c) => c.type === 'algebra')).toBe(true);
      expect(subset.some((c) => c.type === 'crypto')).toBe(true);
      expect(subset.some((c) => c.type === 'riddle')).toBe(true);
    }
  });

  it('every quadratic validNumbers entry strictly satisfies a*r^2 + b*r + c = 0', () => {
    const quads = CHALLENGES.filter((c) => c.quad);
    expect(quads.length).toBeGreaterThanOrEqual(4);
    for (const q of quads) {
      const [a, b, c] = q.quad!;
      expect(q.validNumbers && q.validNumbers.length > 0).toBe(true);
      for (const r of q.validNumbers!) {
        expect(a * r * r + b * r + c).toBeCloseTo(0, 9);
        expect(validateChallengeAnswer(q, String(r))).toBe(true);
      }
    }
  });

  it('every choice challenge contains at least one valid option', () => {
    const choices = CHALLENGES.filter((c) => c.inputMode === 'choice');
    for (const ch of choices) {
      expect(ch.options && ch.options.length >= 2).toBe(true);
      expect(ch.options!.some((opt) => validateChallengeAnswer(ch, opt))).toBe(true);
    }
  });

  it('every Caesar cipher challenge matches algorithmic shift exactly', () => {
    expect(caesarShift('LUNA', 1)).toBe('MVOB');
    expect(caesarShift('NAVE', 2)).toBe('PCXG');
    expect(caesarShift('MARTE', 3)).toBe('PDUWH');
    expect(caesarShift('ORBITA', -1)).toBe(CHALLENGES.find((c) => c.id === 'l2-cry-3')!.expression);
    expect(caesarShift('ASTRO', 4)).toBe(CHALLENGES.find((c) => c.id === 'l3-cry-1')!.expression);
    expect(caesarShift('COSMOS', 5)).toBe(CHALLENGES.find((c) => c.id === 'l4-cry-1')!.expression);
  });

  it('getChallengeForStar produces 10 unique challenges for every RoomLevel', () => {
    const levels: RoomLevel[] = ['1', '2', '3', '4', 'mix'];
    for (const lvl of levels) {
      const ids = new Set<string>();
      for (let star = 1; star <= 10; star++) {
        const ch = getChallengeForStar(lvl, star, 'MATES1');
        expect(ch).toBeDefined();
        ids.add(ch.id);
      }
      expect(ids.size).toBe(10);
    }
  });
});
