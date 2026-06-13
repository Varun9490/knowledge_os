// ============================================
// Database Entity Types — knowledge-os-varun
// ============================================

/** Scope levels for knowledge access control */
export type KnowledgeScope = 'personal' | 'team' | 'org';

/** Source types for connected data sources */
export type SourceType =
  | 'google_drive'
  | 'google_docs'
  | 'notion'
  | 'gmail'
  | 'slack_thread'
  | 'slack_channel'
  | 'url'
  | 'file_upload';

/** Trust levels for source ranking (1-5) */
export type TrustLevel = 1 | 2 | 3 | 4 | 5;

/** Sync job status */
export type SyncStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

/** Document processing status */
export type DocumentStatus = 'pending' | 'processing' | 'indexed' | 'failed' | 'archived';

/** Decision status */
export type DecisionStatus = 'active' | 'superseded' | 'revoked' | 'pending';

/** Feedback type */
export type FeedbackType = 'helpful' | 'not_helpful' | 'outdated' | 'incorrect_citation';

/** Contradiction severity */
export type ContradictionSeverity = 'low' | 'medium' | 'high' | 'critical';

// --- Core Entities ---

export interface Workspace {
  id: string;
  slack_team_id: string;
  name: string;
  domain: string;
  settings: WorkspaceSettings;
  created_at: Date;
  updated_at: Date;
}

export interface WorkspaceSettings {
  default_trust_level: TrustLevel;
  freshness_decay_days: number;
  auto_answer_enabled: boolean;
  monitored_channels: string[];
  retrieval_top_k: number;
  rerank_top_k: number;
  citation_threshold: number;
}

export interface User {
  id: string;
  workspace_id: string;
  slack_user_id: string;
  display_name: string;
  email: string | null;
  avatar_url: string | null;
  role: 'admin' | 'member' | 'viewer';
  created_at: Date;
  updated_at: Date;
}

export interface Team {
  id: string;
  workspace_id: string;
  name: string;
  slack_channel_id: string | null;
  member_user_ids: string[];
  created_at: Date;
}

export interface Channel {
  id: string;
  workspace_id: string;
  slack_channel_id: string;
  name: string;
  is_monitored: boolean;
  memory_scope: KnowledgeScope;
  created_at: Date;
  updated_at: Date;
}

export interface Source {
  id: string;
  workspace_id: string;
  type: SourceType;
  name: string;
  config: Record<string, unknown>;
  trust_level: TrustLevel;
  is_active: boolean;
  last_synced_at: Date | null;
  sync_interval_minutes: number;
  created_at: Date;
  updated_at: Date;
}

export interface SourceSyncJob {
  id: string;
  source_id: string;
  status: SyncStatus;
  documents_processed: number;
  documents_total: number;
  error_message: string | null;
  started_at: Date;
  completed_at: Date | null;
}

export interface Document {
  id: string;
  workspace_id: string;
  source_id: string;
  source_type: SourceType;
  external_id: string | null;
  title: string;
  content_type: string;
  url: string | null;
  owner_user_id: string | null;
  channel_id: string | null;
  scope: KnowledgeScope;
  trust_level: TrustLevel;
  freshness_score: number;
  status: DocumentStatus;
  version: number;
  checksum: string;
  word_count: number;
  metadata: Record<string, unknown>;
  last_synced_at: Date;
  last_accessed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  version: number;
  content_snapshot: string;
  checksum: string;
  changed_by_user_id: string | null;
  change_summary: string | null;
  created_at: Date;
}

export interface Chunk {
  id: string;
  document_id: string;
  parent_chunk_id: string | null;
  content: string;
  chunk_index: number;
  start_offset: number;
  end_offset: number;
  token_count: number;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export interface Embedding {
  id: string;
  chunk_id: string;
  model: string;
  vector: number[];
  dimensions: number;
  created_at: Date;
}

export interface Decision {
  id: string;
  workspace_id: string;
  document_id: string | null;
  chunk_id: string | null;
  topic: string;
  decision_text: string;
  reason: string | null;
  owner_user_id: string | null;
  owner_name: string | null;
  status: DecisionStatus;
  tags: string[];
  source_url: string | null;
  decided_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface Entity {
  id: string;
  workspace_id: string;
  type: 'person' | 'project' | 'team' | 'tool' | 'system' | 'policy' | 'meeting';
  name: string;
  description: string | null;
  metadata: Record<string, unknown>;
  mention_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface Relationship {
  id: string;
  workspace_id: string;
  source_entity_id: string;
  target_entity_id: string;
  relationship_type: string;
  weight: number;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export interface Question {
  id: string;
  workspace_id: string;
  user_id: string | null;
  slack_channel_id: string | null;
  slack_thread_ts: string | null;
  question_text: string;
  normalized_text: string;
  is_answered: boolean;
  answer_id: string | null;
  ask_count: number;
  created_at: Date;
  updated_at: Date;
}

export interface Answer {
  id: string;
  question_id: string;
  answer_text: string;
  confidence_score: number;
  model_used: string;
  generation_time_ms: number;
  chunk_ids_used: string[];
  is_cached: boolean;
  cache_hit_type: 'exact' | 'semantic' | null;
  created_at: Date;
}

export interface Citation {
  id: string;
  answer_id: string;
  chunk_id: string;
  document_id: string;
  relevance_score: number;
  excerpt: string;
  created_at: Date;
}

export interface SemanticCache {
  id: string;
  workspace_id: string;
  question_hash: string;
  question_text: string;
  question_embedding: number[];
  answer_text: string;
  chunk_ids: string[];
  scope: KnowledgeScope;
  source_version_hash: string;
  hit_count: number;
  expires_at: Date;
  created_at: Date;
  updated_at: Date;
}

export interface Feedback {
  id: string;
  answer_id: string;
  user_id: string;
  type: FeedbackType;
  comment: string | null;
  created_at: Date;
}

export interface AuditLog {
  id: string;
  workspace_id: string;
  user_id: string | null;
  slack_channel_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  question: string | null;
  answer_id: string | null;
  sources_used: string[];
  confidence: number | null;
  metadata: Record<string, unknown>;
  created_at: Date;
}

export interface Contradiction {
  id: string;
  workspace_id: string;
  document_a_id: string;
  chunk_a_id: string;
  document_b_id: string;
  chunk_b_id: string;
  description: string;
  excerpt_a: string;
  excerpt_b: string;
  severity: ContradictionSeverity;
  is_resolved: boolean;
  resolved_by_user_id: string | null;
  resolved_at: Date | null;
  created_at: Date;
}

export interface Expert {
  id: string;
  workspace_id: string;
  user_id: string | null;
  name: string;
  topics: string[];
  authorship_score: number;
  contribution_score: number;
  citation_score: number;
  overall_score: number;
  document_count: number;
  last_active_at: Date;
  created_at: Date;
  updated_at: Date;
}
