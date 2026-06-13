// ============================================
// Retrieval Pipeline Types — knowledge-os-varun
// ============================================

import type { KnowledgeScope, TrustLevel } from './database.js';

/** Retrieval request from any surface (Slack, API) */
export interface RetrievalRequest {
  workspace_id: string;
  user_id: string;
  question: string;
  channel_id: string | null;
  scope: KnowledgeScope;
  max_results: number;
  include_sources: string[];
  exclude_sources: string[];
}

/** Multi-query rewrite result */
export interface QueryRewrite {
  original: string;
  rewrites: string[];
  intent: string;
}

/** A single search result from vector or keyword search */
export interface SearchResult {
  chunk_id: string;
  document_id: string;
  content: string;
  score: number;
  search_type: 'vector' | 'keyword' | 'hybrid';
  document_title: string;
  source_type: string;
  trust_level: TrustLevel;
  freshness_score: number;
  parent_chunk_id: string | null;
  metadata: Record<string, unknown>;
}

/** Merged and reranked result */
export interface RankedResult extends SearchResult {
  final_score: number;
  semantic_score: number;
  keyword_score: number;
  freshness_weight: number;
  trust_weight: number;
  parent_context: string | null;
}

/** Generated answer with citations */
export interface GeneratedAnswer {
  answer_text: string;
  confidence_score: number;
  citations: AnswerCitation[];
  model_used: string;
  generation_time_ms: number;
  is_refusal: boolean;
  refusal_reason: string | null;
}

export interface AnswerCitation {
  chunk_id: string;
  document_id: string;
  document_title: string;
  excerpt: string;
  relevance_score: number;
  source_url: string | null;
  source_type: string;
}

/** Cache lookup result */
export interface CacheLookupResult {
  hit: boolean;
  hit_type: 'exact' | 'semantic' | null;
  cached_answer: string | null;
  cached_citations: AnswerCitation[] | null;
  similarity_score: number | null;
}

/** Full retrieval pipeline result */
export interface RetrievalResult {
  answer: GeneratedAnswer;
  cache_hit: CacheLookupResult;
  search_results_count: number;
  reranked_results_count: number;
  total_time_ms: number;
  pipeline_steps: PipelineStep[];
}

export interface PipelineStep {
  name: string;
  duration_ms: number;
  result_count: number | null;
  metadata: Record<string, unknown>;
}

/** Insight job types */
export type InsightJobType =
  | 'detect-contradictions'
  | 'compute-freshness'
  | 'find-experts'
  | 'detect-duplicates'
  | 'unanswered-analysis'
  | 'compute-doc-value'
  | 'knowledge-heatmap';

export interface InsightJob {
  type: InsightJobType;
  workspace_id: string;
  params: Record<string, unknown>;
}

/** Analytics overview data */
export interface AnalyticsOverview {
  total_documents: number;
  total_chunks: number;
  total_questions: number;
  total_answers: number;
  answer_rate: number;
  avg_confidence: number;
  cache_hit_rate: number;
  active_sources: number;
  stale_documents: number;
  contradictions_open: number;
  top_topics: TopicCount[];
  recent_activity: ActivityItem[];
}

export interface TopicCount {
  topic: string;
  count: number;
}

export interface ActivityItem {
  type: 'question' | 'ingestion' | 'feedback' | 'sync';
  description: string;
  user_name: string | null;
  timestamp: Date;
}

/** API response wrapper */
export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
  metadata: {
    timestamp: string;
    request_id: string;
  };
}

/** Paginated API response */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
}
