-- ============================================
-- Knowledge OS Varun — Core Schema
-- PostgreSQL 16+ with pgvector
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE knowledge_scope AS ENUM ('personal', 'team', 'org');
CREATE TYPE source_type AS ENUM ('google_drive', 'google_docs', 'notion', 'gmail', 'slack_thread', 'slack_channel', 'url', 'file_upload');
CREATE TYPE sync_status AS ENUM ('pending', 'running', 'completed', 'failed', 'cancelled');
CREATE TYPE document_status AS ENUM ('pending', 'processing', 'indexed', 'failed', 'archived');
CREATE TYPE decision_status AS ENUM ('active', 'superseded', 'revoked', 'pending');
CREATE TYPE feedback_type AS ENUM ('helpful', 'not_helpful', 'outdated', 'incorrect_citation');
CREATE TYPE contradiction_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE user_role AS ENUM ('admin', 'member', 'viewer');
CREATE TYPE entity_type AS ENUM ('person', 'project', 'team', 'tool', 'system', 'policy', 'meeting');

-- ============================================
-- WORKSPACES
-- ============================================

CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slack_team_id VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  domain VARCHAR(255),
  settings JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- USERS
-- ============================================

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  slack_user_id VARCHAR(64) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, slack_user_id)
);

CREATE INDEX idx_users_workspace ON users(workspace_id);
CREATE INDEX idx_users_slack_id ON users(slack_user_id);

-- ============================================
-- TEAMS
-- ============================================

CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  slack_channel_id VARCHAR(64),
  member_user_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_teams_workspace ON teams(workspace_id);

-- ============================================
-- CHANNELS
-- ============================================

CREATE TABLE channels (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  slack_channel_id VARCHAR(64) NOT NULL,
  name VARCHAR(255) NOT NULL,
  is_monitored BOOLEAN NOT NULL DEFAULT false,
  memory_scope knowledge_scope NOT NULL DEFAULT 'org',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, slack_channel_id)
);

CREATE INDEX idx_channels_workspace ON channels(workspace_id);
CREATE INDEX idx_channels_monitored ON channels(workspace_id, is_monitored) WHERE is_monitored = true;

-- ============================================
-- SOURCES (connected data sources)
-- ============================================

CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type source_type NOT NULL,
  name VARCHAR(255) NOT NULL,
  config JSONB NOT NULL DEFAULT '{}',
  trust_level SMALLINT NOT NULL DEFAULT 3 CHECK (trust_level BETWEEN 1 AND 5),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  sync_interval_minutes INTEGER NOT NULL DEFAULT 60,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sources_workspace ON sources(workspace_id);
CREATE INDEX idx_sources_active ON sources(workspace_id, is_active) WHERE is_active = true;

-- ============================================
-- SOURCE SYNC JOBS
-- ============================================

CREATE TABLE source_sync_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  status sync_status NOT NULL DEFAULT 'pending',
  documents_processed INTEGER NOT NULL DEFAULT 0,
  documents_total INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_sync_jobs_source ON source_sync_jobs(source_id);
CREATE INDEX idx_sync_jobs_status ON source_sync_jobs(status);

-- ============================================
-- DOCUMENTS
-- ============================================

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  source_type source_type NOT NULL,
  external_id VARCHAR(512),
  title VARCHAR(1024) NOT NULL,
  content_type VARCHAR(128) NOT NULL DEFAULT 'text/plain',
  url TEXT,
  owner_user_id UUID REFERENCES users(id),
  channel_id UUID REFERENCES channels(id),
  scope knowledge_scope NOT NULL DEFAULT 'org',
  trust_level SMALLINT NOT NULL DEFAULT 3 CHECK (trust_level BETWEEN 1 AND 5),
  freshness_score REAL NOT NULL DEFAULT 1.0 CHECK (freshness_score BETWEEN 0 AND 1),
  status document_status NOT NULL DEFAULT 'pending',
  version INTEGER NOT NULL DEFAULT 1,
  checksum VARCHAR(64) NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}',
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_documents_workspace ON documents(workspace_id);
CREATE INDEX idx_documents_source ON documents(source_id);
CREATE INDEX idx_documents_status ON documents(workspace_id, status);
CREATE INDEX idx_documents_scope ON documents(workspace_id, scope);
CREATE INDEX idx_documents_freshness ON documents(workspace_id, freshness_score);
CREATE INDEX idx_documents_external ON documents(source_id, external_id);
-- Full-text search on document titles
CREATE INDEX idx_documents_title_fts ON documents USING gin(to_tsvector('english', title));

-- ============================================
-- DOCUMENT VERSIONS
-- ============================================

CREATE TABLE document_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  content_snapshot TEXT NOT NULL,
  checksum VARCHAR(64) NOT NULL,
  changed_by_user_id UUID REFERENCES users(id),
  change_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(document_id, version)
);

CREATE INDEX idx_doc_versions_document ON document_versions(document_id);

-- ============================================
-- CHUNKS (parent-child hierarchy)
-- ============================================

CREATE TABLE chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  parent_chunk_id UUID REFERENCES chunks(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  start_offset INTEGER NOT NULL DEFAULT 0,
  end_offset INTEGER NOT NULL DEFAULT 0,
  token_count INTEGER NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chunks_document ON chunks(document_id);
CREATE INDEX idx_chunks_parent ON chunks(parent_chunk_id);
-- Full-text search on chunk content
CREATE INDEX idx_chunks_content_fts ON chunks USING gin(to_tsvector('english', content));

-- ============================================
-- EMBEDDINGS (pgvector)
-- ============================================

CREATE TABLE embeddings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chunk_id UUID NOT NULL REFERENCES chunks(id) ON DELETE CASCADE,
  model VARCHAR(128) NOT NULL DEFAULT 'gemini-embedding-001',
  vector vector(768) NOT NULL,
  dimensions INTEGER NOT NULL DEFAULT 768,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_embeddings_chunk ON embeddings(chunk_id);
-- HNSW index for fast approximate nearest neighbor search
CREATE INDEX idx_embeddings_vector ON embeddings USING hnsw (vector vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- ============================================
-- DECISIONS
-- ============================================

CREATE TABLE decisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  chunk_id UUID REFERENCES chunks(id) ON DELETE SET NULL,
  topic VARCHAR(512) NOT NULL,
  decision_text TEXT NOT NULL,
  reason TEXT,
  owner_user_id UUID REFERENCES users(id),
  owner_name VARCHAR(255),
  status decision_status NOT NULL DEFAULT 'active',
  tags TEXT[] NOT NULL DEFAULT '{}',
  source_url TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_decisions_workspace ON decisions(workspace_id);
CREATE INDEX idx_decisions_topic ON decisions(workspace_id, topic);
CREATE INDEX idx_decisions_status ON decisions(workspace_id, status);
CREATE INDEX idx_decisions_tags ON decisions USING gin(tags);

-- ============================================
-- ENTITIES (Knowledge Graph nodes)
-- ============================================

CREATE TABLE entities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  type entity_type NOT NULL,
  name VARCHAR(512) NOT NULL,
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}',
  mention_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, type, name)
);

CREATE INDEX idx_entities_workspace ON entities(workspace_id);
CREATE INDEX idx_entities_type ON entities(workspace_id, type);

-- ============================================
-- RELATIONSHIPS (Knowledge Graph edges)
-- ============================================

CREATE TABLE relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  source_entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  target_entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  relationship_type VARCHAR(128) NOT NULL,
  weight REAL NOT NULL DEFAULT 1.0,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_relationships_workspace ON relationships(workspace_id);
CREATE INDEX idx_relationships_source ON relationships(source_entity_id);
CREATE INDEX idx_relationships_target ON relationships(target_entity_id);

-- ============================================
-- QUESTIONS
-- ============================================

CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  slack_channel_id VARCHAR(64),
  slack_thread_ts VARCHAR(64),
  question_text TEXT NOT NULL,
  normalized_text TEXT NOT NULL,
  is_answered BOOLEAN NOT NULL DEFAULT false,
  answer_id UUID,
  ask_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_workspace ON questions(workspace_id);
CREATE INDEX idx_questions_unanswered ON questions(workspace_id, is_answered) WHERE is_answered = false;
CREATE INDEX idx_questions_normalized ON questions(workspace_id, normalized_text);

-- ============================================
-- ANSWERS
-- ============================================

CREATE TABLE answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  confidence_score REAL NOT NULL DEFAULT 0,
  model_used VARCHAR(128) NOT NULL,
  generation_time_ms INTEGER NOT NULL DEFAULT 0,
  chunk_ids_used UUID[] NOT NULL DEFAULT '{}',
  is_cached BOOLEAN NOT NULL DEFAULT false,
  cache_hit_type VARCHAR(16),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_answers_question ON answers(question_id);

-- ============================================
-- CITATIONS
-- ============================================

CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  answer_id UUID NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  chunk_id UUID NOT NULL REFERENCES chunks(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  relevance_score REAL NOT NULL DEFAULT 0,
  excerpt TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_citations_answer ON citations(answer_id);
CREATE INDEX idx_citations_document ON citations(document_id);

-- ============================================
-- SEMANTIC CACHE
-- ============================================

CREATE TABLE semantic_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  question_hash VARCHAR(64) NOT NULL,
  question_text TEXT NOT NULL,
  question_embedding vector(768),
  answer_text TEXT NOT NULL,
  chunk_ids UUID[] NOT NULL DEFAULT '{}',
  scope knowledge_scope NOT NULL DEFAULT 'org',
  source_version_hash VARCHAR(64) NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cache_workspace_hash ON semantic_cache(workspace_id, question_hash);
CREATE INDEX idx_cache_expires ON semantic_cache(expires_at);
-- Semantic cache vector search
CREATE INDEX idx_cache_embedding ON semantic_cache USING hnsw (question_embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- ============================================
-- FEEDBACK
-- ============================================

CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  answer_id UUID NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type feedback_type NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feedback_answer ON feedback(answer_id);

-- ============================================
-- AUDIT LOGS
-- ============================================

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  slack_channel_id VARCHAR(64),
  action VARCHAR(128) NOT NULL,
  resource_type VARCHAR(64) NOT NULL,
  resource_id UUID,
  question TEXT,
  answer_id UUID,
  sources_used TEXT[] NOT NULL DEFAULT '{}',
  confidence REAL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_workspace ON audit_logs(workspace_id);
CREATE INDEX idx_audit_created ON audit_logs(workspace_id, created_at DESC);
CREATE INDEX idx_audit_action ON audit_logs(workspace_id, action);
CREATE INDEX idx_audit_user ON audit_logs(user_id);

-- ============================================
-- CONTRADICTIONS
-- ============================================

CREATE TABLE contradictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  document_a_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_a_id UUID NOT NULL REFERENCES chunks(id) ON DELETE CASCADE,
  document_b_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_b_id UUID NOT NULL REFERENCES chunks(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  excerpt_a TEXT NOT NULL,
  excerpt_b TEXT NOT NULL,
  severity contradiction_severity NOT NULL DEFAULT 'medium',
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_by_user_id UUID REFERENCES users(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contradictions_workspace ON contradictions(workspace_id);
CREATE INDEX idx_contradictions_unresolved ON contradictions(workspace_id, is_resolved) WHERE is_resolved = false;

-- ============================================
-- EXPERTS
-- ============================================

CREATE TABLE experts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  name VARCHAR(255) NOT NULL,
  topics TEXT[] NOT NULL DEFAULT '{}',
  authorship_score REAL NOT NULL DEFAULT 0,
  contribution_score REAL NOT NULL DEFAULT 0,
  citation_score REAL NOT NULL DEFAULT 0,
  overall_score REAL NOT NULL DEFAULT 0,
  document_count INTEGER NOT NULL DEFAULT 0,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_experts_workspace ON experts(workspace_id);
CREATE INDEX idx_experts_score ON experts(workspace_id, overall_score DESC);
CREATE INDEX idx_experts_topics ON experts USING gin(topics);

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply auto-update trigger to all tables with updated_at
CREATE TRIGGER trigger_workspaces_updated_at BEFORE UPDATE ON workspaces FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_channels_updated_at BEFORE UPDATE ON channels FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_sources_updated_at BEFORE UPDATE ON sources FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_documents_updated_at BEFORE UPDATE ON documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_decisions_updated_at BEFORE UPDATE ON decisions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_entities_updated_at BEFORE UPDATE ON entities FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_questions_updated_at BEFORE UPDATE ON questions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_semantic_cache_updated_at BEFORE UPDATE ON semantic_cache FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trigger_experts_updated_at BEFORE UPDATE ON experts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
