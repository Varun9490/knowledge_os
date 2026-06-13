// ============================================
// Constants — knowledge-os-varun
// ============================================

/** Trust level labels for display */
export const TRUST_LABELS: Record<number, string> = {
  5: 'Official Policy',
  4: 'Approved Team Doc',
  3: 'Meeting Notes',
  2: 'Slack Messages',
  1: 'Personal Notes',
};

/** Trust level colors for UI */
export const TRUST_COLORS: Record<number, string> = {
  5: '#10b981',
  4: '#3b82f6',
  3: '#f59e0b',
  2: '#8b5cf6',
  1: '#6b7280',
};

/** Hybrid search weight defaults */
export const SEARCH_WEIGHTS = {
  semantic: 0.50,
  keyword: 0.30,
  freshness: 0.10,
  trust: 0.10,
} as const;

/** Chunk size config */
export const CHUNK_CONFIG = {
  maxTokens: 512,
  overlapTokens: 64,
  parentMaxTokens: 2048,
  minChunkSize: 50,
} as const;

/** BullMQ queue names */
export const QUEUE_NAMES = {
  ingestion: 'kb-ingestion-varun',
  retrieval: 'kb-retrieval-varun',
  insight: 'kb-insight-varun',
} as const;

/** Cache key prefixes */
export const CACHE_PREFIXES = {
  exactAnswer: 'kb:cache:exact:',
  semanticAnswer: 'kb:cache:semantic:',
  documentSummary: 'kb:cache:summary:',
  sessionState: 'kb:session:',
} as const;

/** Supported file MIME types */
export const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/html',
  'text/csv',
  'application/json',
] as const;

/** Max file size for upload (50MB) */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

/** Embedding dimensions for Gemini embedding model */
export const EMBEDDING_DIMENSIONS = 768;

/** Confidence thresholds */
export const CONFIDENCE = {
  high: 0.8,
  medium: 0.5,
  low: 0.3,
  refusal: 0.2,
} as const;

/** Rate limiting */
export const RATE_LIMITS = {
  askPerMinute: 20,
  ingestPerMinute: 10,
  syncPerHour: 5,
} as const;
