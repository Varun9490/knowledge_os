// ============================================
// Hashing Utilities — knowledge-os-varun
// ============================================

import { createHash } from 'crypto';

/** SHA-256 hash of content for deduplication and versioning */
export function contentHash(content: string): string {
  return createHash('sha256').update(content, 'utf-8').digest('hex');
}

/** Normalize a question for cache lookups (lowercase, trim, collapse whitespace) */
export function normalizeQuestion(question: string): string {
  return question.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[?.!]+$/, '');
}

/** Hash a normalized question for exact cache key */
export function questionHash(question: string): string {
  const normalized = normalizeQuestion(question);
  return createHash('sha256').update(normalized, 'utf-8').digest('hex');
}

/** Generate a unique request ID */
export function generateRequestId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  return `req_${timestamp}_${random}`;
}
