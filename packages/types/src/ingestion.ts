// ============================================
// Ingestion Pipeline Types — knowledge-os-varun
// ============================================

import type { SourceType, TrustLevel, KnowledgeScope } from './database.js';

/** Base job data for all ingestion jobs */
export interface IngestionJobBase {
  workspace_id: string;
  source_id: string;
  source_type: SourceType;
  initiated_by_user_id: string | null;
}

/** File upload ingestion job */
export interface IngestFileJob extends IngestionJobBase {
  type: 'ingest-file';
  file_path: string;
  file_name: string;
  content_type: string;
  scope: KnowledgeScope;
  trust_level: TrustLevel;
}

/** URL ingestion job */
export interface IngestUrlJob extends IngestionJobBase {
  type: 'ingest-url';
  url: string;
  scope: KnowledgeScope;
  trust_level: TrustLevel;
}

/** Slack thread ingestion job */
export interface IngestSlackThreadJob extends IngestionJobBase {
  type: 'ingest-slack-thread';
  channel_id: string;
  thread_ts: string;
  scope: KnowledgeScope;
}

/** Source sync job */
export interface SyncSourceJob extends IngestionJobBase {
  type: 'sync-source';
  is_full_sync: boolean;
  last_sync_cursor: string | null;
}

/** Union type of all ingestion jobs */
export type IngestionJob = IngestFileJob | IngestUrlJob | IngestSlackThreadJob | SyncSourceJob;

/** Parsed content from any source */
export interface ParsedContent {
  title: string;
  text: string;
  content_type: string;
  metadata: Record<string, unknown>;
  word_count: number;
  language: string;
}

/** A chunk produced by the chunking pipeline */
export interface ChunkData {
  content: string;
  chunk_index: number;
  start_offset: number;
  end_offset: number;
  token_count: number;
  is_parent: boolean;
  parent_index: number | null;
  metadata: Record<string, unknown>;
}

/** Result of PII/secret detection */
export interface SecretDetectionResult {
  has_secrets: boolean;
  detections: SecretDetection[];
  sanitized_text: string;
}

export interface SecretDetection {
  type: 'api_key' | 'bearer_token' | 'password' | 'aws_key' | 'email' | 'ssn' | 'credit_card' | 'private_key';
  pattern: string;
  start: number;
  end: number;
  masked: string;
}

/** Ingestion pipeline result */
export interface IngestionResult {
  document_id: string;
  chunks_created: number;
  embeddings_created: number;
  decisions_extracted: number;
  entities_extracted: number;
  secrets_detected: number;
  processing_time_ms: number;
}
