// ============================================
// Environment Configuration — knowledge-os-varun
// ============================================

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';

// Try multiple paths to find the monorepo root .env
const candidates = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../../.env'),
  resolve(process.cwd(), '../../../.env'),
];

for (const envPath of candidates) {
  if (existsSync(envPath)) {
    config({ path: envPath, override: true });
    break;
  }
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

function numEnv(key: string, defaultValue: number): number {
  const raw = process.env[key];
  if (!raw) return defaultValue;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

function floatEnv(key: string, defaultValue: number): number {
  const raw = process.env[key];
  if (!raw) return defaultValue;
  const parsed = parseFloat(raw);
  return isNaN(parsed) ? defaultValue : parsed;
}

/** Validated environment configuration */
export const env = {
  // Node
  nodeEnv: optionalEnv('NODE_ENV', 'development'),
  logLevel: optionalEnv('LOG_LEVEL', 'debug'),
  isDev: optionalEnv('NODE_ENV', 'development') === 'development',

  // Slack
  slack: {
    botToken: optionalEnv('SLACK_BOT_TOKEN_VARUN', ''),
    appToken: optionalEnv('SLACK_APP_TOKEN_VARUN', ''),
    signingSecret: optionalEnv('SLACK_SIGNING_SECRET_VARUN', ''),
  },

  // Database
  database: {
    url: optionalEnv('DATABASE_URL_VARUN', 'postgresql://knowledge_os:knowledge_os_pass@localhost:5432/knowledge_os_varun'),
    host: optionalEnv('PGHOST', 'localhost'),
    port: numEnv('PGPORT', 5432),
    user: optionalEnv('PGUSER', 'knowledge_os'),
    password: optionalEnv('PGPASSWORD', 'knowledge_os_pass'),
    database: optionalEnv('PGDATABASE', 'knowledge_os_varun'),
    maxConnections: numEnv('PG_MAX_CONNECTIONS', 20),
  },

  // Redis (Upstash REST)
  redis: {
    restUrl: optionalEnv('UPSTASH_REDIS_REST_URL', ''),
    restToken: optionalEnv('UPSTASH_REDIS_REST_TOKEN', ''),
  },

  // Gemini AI
  gemini: {
    apiKey: optionalEnv('GEMINI_API_KEY_VARUN', ''),
    embeddingModel: optionalEnv('GEMINI_EMBEDDING_MODEL', 'gemini-embedding-001'),
    generationModel: optionalEnv('GEMINI_GENERATION_MODEL', 'gemini-2.0-flash'),
  },

  // Cohere (optional reranker)
  cohere: {
    apiKey: optionalEnv('COHERE_API_KEY_VARUN', ''),
  },

  // API Server
  api: {
    port: numEnv('API_PORT', 3001),
    host: optionalEnv('API_HOST', '0.0.0.0'),
  },

  // Cache
  cache: {
    exactTtl: numEnv('EXACT_CACHE_TTL', 3600),
    semanticTtl: numEnv('SEMANTIC_CACHE_TTL', 7200),
  },

  // Retrieval
  retrieval: {
    topK: numEnv('RETRIEVAL_TOP_K', 20),
    rerankK: numEnv('RETRIEVAL_RERANK_K', 5),
    citationThreshold: floatEnv('CITATION_COVERAGE_THRESHOLD', 0.7),
  },

  // Trust
  trust: {
    defaultLevel: numEnv('DEFAULT_TRUST_LEVEL', 3) as 1 | 2 | 3 | 4 | 5,
  },

  // Freshness
  freshness: {
    decayDays: numEnv('FRESHNESS_DECAY_DAYS', 90),
    alertThreshold: floatEnv('FRESHNESS_ALERT_THRESHOLD', 0.3),
  },
} as const;
