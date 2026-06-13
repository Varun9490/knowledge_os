// ============================================
// Config & Constants — Test Suite
// Tests: env, SEARCH_WEIGHTS, CHUNK_CONFIG, TRUST_LABELS, etc.
// ============================================

import { describe, it, expect } from 'vitest';
import { SEARCH_WEIGHTS, CHUNK_CONFIG, TRUST_LABELS, TRUST_COLORS, CONFIDENCE, RATE_LIMITS, SUPPORTED_MIME_TYPES, MAX_FILE_SIZE, EMBEDDING_DIMENSIONS, QUEUE_NAMES, CACHE_PREFIXES } from '../src/constants';

// ----- SEARCH_WEIGHTS -----
describe('SEARCH_WEIGHTS', () => {
  it('has all four weight fields', () => {
    expect(SEARCH_WEIGHTS).toHaveProperty('semantic');
    expect(SEARCH_WEIGHTS).toHaveProperty('keyword');
    expect(SEARCH_WEIGHTS).toHaveProperty('freshness');
    expect(SEARCH_WEIGHTS).toHaveProperty('trust');
  });

  it('weights sum to 1.0', () => {
    const sum = SEARCH_WEIGHTS.semantic + SEARCH_WEIGHTS.keyword + SEARCH_WEIGHTS.freshness + SEARCH_WEIGHTS.trust;
    expect(sum).toBeCloseTo(1.0, 5);
  });

  it('all weights are between 0 and 1', () => {
    for (const [, v] of Object.entries(SEARCH_WEIGHTS)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});

// ----- CHUNK_CONFIG -----
describe('CHUNK_CONFIG', () => {
  it('maxTokens is a positive number', () => {
    expect(CHUNK_CONFIG.maxTokens).toBeGreaterThan(0);
  });

  it('parentMaxTokens is greater than maxTokens', () => {
    expect(CHUNK_CONFIG.parentMaxTokens).toBeGreaterThan(CHUNK_CONFIG.maxTokens);
  });

  it('overlapTokens is less than maxTokens', () => {
    expect(CHUNK_CONFIG.overlapTokens).toBeLessThan(CHUNK_CONFIG.maxTokens);
  });

  it('minChunkSize is positive', () => {
    expect(CHUNK_CONFIG.minChunkSize).toBeGreaterThan(0);
  });
});

// ----- TRUST_LABELS -----
describe('TRUST_LABELS', () => {
  it('has labels for levels 1-5', () => {
    for (let i = 1; i <= 5; i++) {
      expect(TRUST_LABELS[i]).toBeDefined();
      expect(typeof TRUST_LABELS[i]).toBe('string');
      expect(TRUST_LABELS[i]!.length).toBeGreaterThan(0);
    }
  });
});

// ----- TRUST_COLORS -----
describe('TRUST_COLORS', () => {
  it('has hex color strings for levels 1-5', () => {
    for (let i = 1; i <= 5; i++) {
      expect(TRUST_COLORS[i]).toBeDefined();
      expect(TRUST_COLORS[i]).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

// ----- CONFIDENCE -----
describe('CONFIDENCE', () => {
  it('high > medium > low > refusal', () => {
    expect(CONFIDENCE.high).toBeGreaterThan(CONFIDENCE.medium);
    expect(CONFIDENCE.medium).toBeGreaterThan(CONFIDENCE.low);
    expect(CONFIDENCE.low).toBeGreaterThan(CONFIDENCE.refusal);
  });

  it('all values are between 0 and 1', () => {
    for (const [, v] of Object.entries(CONFIDENCE)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});

// ----- RATE_LIMITS -----
describe('RATE_LIMITS', () => {
  it('askPerMinute is a positive number', () => {
    expect(RATE_LIMITS.askPerMinute).toBeGreaterThan(0);
  });

  it('ingestPerMinute is a positive number', () => {
    expect(RATE_LIMITS.ingestPerMinute).toBeGreaterThan(0);
  });

  it('syncPerHour is a positive number', () => {
    expect(RATE_LIMITS.syncPerHour).toBeGreaterThan(0);
  });
});

// ----- SUPPORTED_MIME_TYPES -----
describe('SUPPORTED_MIME_TYPES', () => {
  it('includes PDF', () => {
    expect(SUPPORTED_MIME_TYPES).toContain('application/pdf');
  });

  it('includes DOCX', () => {
    expect(SUPPORTED_MIME_TYPES).toContain('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  });

  it('includes text/plain', () => {
    expect(SUPPORTED_MIME_TYPES).toContain('text/plain');
  });

  it('includes text/markdown', () => {
    expect(SUPPORTED_MIME_TYPES).toContain('text/markdown');
  });
});

// ----- Other constants -----
describe('Other constants', () => {
  it('MAX_FILE_SIZE is 50MB', () => {
    expect(MAX_FILE_SIZE).toBe(50 * 1024 * 1024);
  });

  it('EMBEDDING_DIMENSIONS is 768 (Gemini)', () => {
    expect(EMBEDDING_DIMENSIONS).toBe(768);
  });

  it('QUEUE_NAMES has all three queues', () => {
    expect(QUEUE_NAMES.ingestion).toBeDefined();
    expect(QUEUE_NAMES.retrieval).toBeDefined();
    expect(QUEUE_NAMES.insight).toBeDefined();
  });

  it('CACHE_PREFIXES has required prefix keys', () => {
    expect(CACHE_PREFIXES.exactAnswer).toBeDefined();
    expect(CACHE_PREFIXES.semanticAnswer).toBeDefined();
    expect(CACHE_PREFIXES.documentSummary).toBeDefined();
    expect(CACHE_PREFIXES.sessionState).toBeDefined();
  });
});
