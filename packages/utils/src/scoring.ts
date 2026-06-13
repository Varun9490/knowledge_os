// ============================================
// Scoring Utilities — knowledge-os-varun
// ============================================

import { SEARCH_WEIGHTS } from '@knowledge-os-varun/config';

/** Compute freshness score based on days since last update (1.0 = fresh, 0.0 = stale) */
export function computeFreshnessScore(lastUpdated: Date, decayDays: number = 90): number {
  const daysSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
  // Exponential decay
  const score = Math.exp(-daysSinceUpdate / decayDays);
  return Math.max(0, Math.min(1, score));
}

/** Normalize trust level (1-5) to 0-1 scale */
export function normalizeTrust(trustLevel: number): number {
  return Math.max(0, Math.min(1, (trustLevel - 1) / 4));
}

/** Compute final hybrid search score */
export function computeHybridScore(
  semanticScore: number,
  keywordScore: number,
  freshnessScore: number,
  trustLevel: number,
  weights = SEARCH_WEIGHTS
): number {
  const trustNormalized = normalizeTrust(trustLevel);
  return (
    weights.semantic * semanticScore +
    weights.keyword * keywordScore +
    weights.freshness * freshnessScore +
    weights.trust * trustNormalized
  );
}

/** Reciprocal Rank Fusion for merging multiple ranked result lists */
export function reciprocalRankFusion<T>(
  rankedLists: T[][],
  getKey: (item: T) => string,
  k: number = 60
): Map<string, { item: T; score: number }> {
  const scores = new Map<string, { item: T; score: number }>();

  for (const list of rankedLists) {
    for (let rank = 0; rank < list.length; rank++) {
      const item = list[rank]!;
      const key = getKey(item);
      const rrfScore = 1 / (k + rank + 1);

      const existing = scores.get(key);
      if (existing) {
        existing.score += rrfScore;
      } else {
        scores.set(key, { item, score: rrfScore });
      }
    }
  }

  return scores;
}

/** Compute confidence label from score */
export function confidenceLabel(score: number): 'high' | 'medium' | 'low' {
  if (score >= 0.8) return 'high';
  if (score >= 0.5) return 'medium';
  return 'low';
}
