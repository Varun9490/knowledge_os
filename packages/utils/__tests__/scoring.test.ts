// ============================================
// Scoring Utilities — Test Suite
// Tests: computeFreshnessScore, normalizeTrust, computeHybridScore,
//        reciprocalRankFusion, confidenceLabel
// ============================================

import { describe, it, expect } from 'vitest';
import { computeFreshnessScore, normalizeTrust, computeHybridScore, reciprocalRankFusion, confidenceLabel } from '../src/scoring';

// ----- computeFreshnessScore -----
describe('computeFreshnessScore', () => {
  it('returns approximately 1.0 for a just-updated document', () => {
    const score = computeFreshnessScore(new Date());
    expect(score).toBeGreaterThan(0.99);
    expect(score).toBeLessThanOrEqual(1.0);
  });

  it('returns a decayed score for a document updated 90 days ago (default decay)', () => {
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const score = computeFreshnessScore(ninetyDaysAgo);
    // e^(-90/90) = e^(-1) ≈ 0.368
    expect(score).toBeCloseTo(0.368, 1);
  });

  it('returns a lower score for a very old document (365 days)', () => {
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    const score = computeFreshnessScore(oneYearAgo);
    // e^(-365/90) ≈ 0.017
    expect(score).toBeLessThan(0.05);
    expect(score).toBeGreaterThanOrEqual(0);
  });

  it('clamps the result to [0, 1]', () => {
    const score1 = computeFreshnessScore(new Date());
    expect(score1).toBeLessThanOrEqual(1);
    expect(score1).toBeGreaterThanOrEqual(0);

    const veryOld = new Date(Date.now() - 10000 * 24 * 60 * 60 * 1000);
    const score2 = computeFreshnessScore(veryOld);
    expect(score2).toBeGreaterThanOrEqual(0);
    expect(score2).toBeLessThanOrEqual(1);
  });

  it('respects custom decay days — shorter decay means faster drop', () => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const scoreDefault = computeFreshnessScore(thirtyDaysAgo, 90); // slow decay
    const scoreFast = computeFreshnessScore(thirtyDaysAgo, 30);    // fast decay
    expect(scoreFast).toBeLessThan(scoreDefault);
  });

  it('returns e^(-1) for days equal to decayDays', () => {
    const customDecay = 45;
    const daysAgo = new Date(Date.now() - customDecay * 24 * 60 * 60 * 1000);
    const score = computeFreshnessScore(daysAgo, customDecay);
    expect(score).toBeCloseTo(Math.exp(-1), 1);
  });
});

// ----- normalizeTrust -----
describe('normalizeTrust', () => {
  it('maps trust=1 to 0.0', () => {
    expect(normalizeTrust(1)).toBe(0);
  });

  it('maps trust=5 to 1.0', () => {
    expect(normalizeTrust(5)).toBe(1);
  });

  it('maps trust=3 to 0.5', () => {
    expect(normalizeTrust(3)).toBe(0.5);
  });

  it('maps trust=2 to 0.25', () => {
    expect(normalizeTrust(2)).toBe(0.25);
  });

  it('maps trust=4 to 0.75', () => {
    expect(normalizeTrust(4)).toBe(0.75);
  });

  it('clamps trust below 1 to 0', () => {
    expect(normalizeTrust(0)).toBe(0);
    expect(normalizeTrust(-5)).toBe(0);
  });

  it('clamps trust above 5 to 1', () => {
    expect(normalizeTrust(10)).toBe(1);
    expect(normalizeTrust(100)).toBe(1);
  });
});

// ----- computeHybridScore -----
describe('computeHybridScore', () => {
  it('blends all four scoring signals with default weights', () => {
    const score = computeHybridScore(0.9, 0.8, 0.7, 4);
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it('returns 0 when all input signals are 0', () => {
    const score = computeHybridScore(0, 0, 0, 1);
    // Trust=1 → normalizeTrust(1)=0, so everything is 0
    expect(score).toBe(0);
  });

  it('accepts custom weights object', () => {
    const customWeights = { semantic: 0.5, keyword: 0.2, freshness: 0.2, trust: 0.1 };
    const score = computeHybridScore(1.0, 1.0, 1.0, 5, customWeights);
    // 0.5*1 + 0.2*1 + 0.2*1 + 0.1*1.0 = 1.0
    expect(score).toBeCloseTo(1.0, 5);
  });

  it('gives higher score when trust is higher', () => {
    const scoreLow = computeHybridScore(0.5, 0.5, 0.5, 1);
    const scoreHigh = computeHybridScore(0.5, 0.5, 0.5, 5);
    expect(scoreHigh).toBeGreaterThan(scoreLow);
  });

  it('gives higher score when freshness is higher', () => {
    const scoreStale = computeHybridScore(0.5, 0.5, 0.1, 3);
    const scoreFresh = computeHybridScore(0.5, 0.5, 0.9, 3);
    expect(scoreFresh).toBeGreaterThan(scoreStale);
  });
});

// ----- reciprocalRankFusion -----
describe('reciprocalRankFusion', () => {
  interface TestItem { id: string; name: string; }

  it('merges two ranked lists correctly', () => {
    const list1: TestItem[] = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
    const list2: TestItem[] = [{ id: 'b', name: 'B' }, { id: 'c', name: 'C' }];

    const result = reciprocalRankFusion([list1, list2], (item) => item.id);

    expect(result.size).toBe(3); // a, b, c
    // 'b' appears in both lists, so it should have the highest combined score
    const bScore = result.get('b')!.score;
    const aScore = result.get('a')!.score;
    expect(bScore).toBeGreaterThan(aScore);
  });

  it('deduplicates items by key function', () => {
    const list1: TestItem[] = [{ id: 'x', name: 'X' }];
    const list2: TestItem[] = [{ id: 'x', name: 'X' }];

    const result = reciprocalRankFusion([list1, list2], (item) => item.id);
    expect(result.size).toBe(1);
  });

  it('handles empty lists', () => {
    const result = reciprocalRankFusion([], (item: TestItem) => item.id);
    expect(result.size).toBe(0);
  });

  it('handles single list', () => {
    const list1: TestItem[] = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
    const result = reciprocalRankFusion([list1], (item) => item.id, 60);

    // Rank 0: 1/(60+0+1) = 1/61, Rank 1: 1/(60+1+1) = 1/62
    const aScore = result.get('a')!.score;
    const bScore = result.get('b')!.score;
    expect(aScore).toBeCloseTo(1 / 61, 5);
    expect(bScore).toBeCloseTo(1 / 62, 5);
    expect(aScore).toBeGreaterThan(bScore);
  });

  it('respects custom k parameter', () => {
    const list: TestItem[] = [{ id: 'a', name: 'A' }];
    const resultK10 = reciprocalRankFusion([list], (item) => item.id, 10);
    const resultK100 = reciprocalRankFusion([list], (item) => item.id, 100);

    // Higher k → lower individual scores (more dampening)
    expect(resultK10.get('a')!.score).toBeGreaterThan(resultK100.get('a')!.score);
  });
});

// ----- confidenceLabel -----
describe('confidenceLabel', () => {
  it('returns "high" for score >= 0.8', () => {
    expect(confidenceLabel(0.8)).toBe('high');
    expect(confidenceLabel(0.95)).toBe('high');
    expect(confidenceLabel(1.0)).toBe('high');
  });

  it('returns "medium" for score >= 0.5 and < 0.8', () => {
    expect(confidenceLabel(0.5)).toBe('medium');
    expect(confidenceLabel(0.6)).toBe('medium');
    expect(confidenceLabel(0.79)).toBe('medium');
  });

  it('returns "low" for score < 0.5', () => {
    expect(confidenceLabel(0.0)).toBe('low');
    expect(confidenceLabel(0.1)).toBe('low');
    expect(confidenceLabel(0.49)).toBe('low');
  });

  it('handles boundary values correctly', () => {
    expect(confidenceLabel(0.8)).toBe('high');   // exact boundary
    expect(confidenceLabel(0.5)).toBe('medium');  // exact boundary
  });
});
