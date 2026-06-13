// ============================================
// Ingestion Job Processor — knowledge-os-varun
// ============================================

import type { Job } from 'bullmq';
import type { IngestionJob, IngestionResult } from '@knowledge-os-varun/types';
import { query, queryOne } from '@knowledge-os-varun/db';
import { detectSecrets, contentHash } from '@knowledge-os-varun/utils';
import { createChunks } from '../chunkers/parent-child.js';
import { EMBEDDING_DIMENSIONS } from '@knowledge-os-varun/config';

/** Process a single ingestion job */
export async function processIngestionJob(job: Job<IngestionJob>): Promise<IngestionResult> {
  const startTime = Date.now();
  const data = job.data;

  console.log(`[Ingestion] Processing ${data.type} job: ${job.id}`);

  // Step 1: Fetch content based on source type
  let rawText = '';
  let title = 'Untitled';
  let contentType = 'text/plain';

  switch (data.type) {
    case 'ingest-url': {
      // In production: fetch URL content, parse HTML with cheerio
      title = data.url;
      rawText = `Content from URL: ${data.url} — Connect parsers to enable full content extraction.`;
      contentType = 'text/html';
      break;
    }
    case 'ingest-file': {
      // In production: read file, parse with appropriate parser
      title = data.file_name;
      rawText = `Content from file: ${data.file_name} — Connect parsers (pdf-parse, mammoth) to enable.`;
      contentType = data.content_type;
      break;
    }
    case 'ingest-slack-thread': {
      // In production: fetch thread messages via Slack API
      title = `Slack Thread ${data.channel_id}/${data.thread_ts}`;
      rawText = `Thread content from channel ${data.channel_id} — Connect Slack Web API to fetch messages.`;
      contentType = 'text/plain';
      break;
    }
    case 'sync-source': {
      title = `Sync for source ${data.source_id}`;
      rawText = 'Source sync placeholder — implement connector-specific sync logic.';
      break;
    }
  }

  // Step 2: Detect and redact secrets/PII
  const secretResult = detectSecrets(rawText);
  const cleanText = secretResult.sanitized_text;

  // Step 3: Compute checksum for deduplication
  const hash = contentHash(cleanText);

  // Step 4: Create or update document record
  const doc = await queryOne<Record<string, unknown>>(
    `INSERT INTO documents (workspace_id, source_id, source_type, title, content_type, checksum, word_count, scope, trust_level, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'processing')
     RETURNING *`,
    [
      data.workspace_id,
      data.source_id,
      data.source_type,
      title,
      contentType,
      hash,
      cleanText.split(/\s+/).length,
      'scope' in data ? data.scope : 'org',
      'trust_level' in data ? data.trust_level : 3,
    ]
  );

  const documentId = doc?.id as string;

  // Step 5: Create parent-child chunks
  const chunkDataList = createChunks(cleanText);
  const chunkIds: string[] = [];
  const parentChunkMap = new Map<number, string>();

  // First pass: insert parent chunks
  for (const chunk of chunkDataList.filter((c) => c.is_parent)) {
    const result = await queryOne<Record<string, unknown>>(
      `INSERT INTO chunks (document_id, content, chunk_index, start_offset, end_offset, token_count, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [documentId, chunk.content, chunk.chunk_index, chunk.start_offset, chunk.end_offset, chunk.token_count, JSON.stringify(chunk.metadata)]
    );
    const id = result?.id as string;
    chunkIds.push(id);
    if (chunk.metadata.parent_number != null) {
      parentChunkMap.set(chunk.metadata.parent_number as number, id);
    }
  }

  // Second pass: insert child chunks with parent references
  for (const chunk of chunkDataList.filter((c) => !c.is_parent)) {
    const parentId = chunk.parent_index != null ? parentChunkMap.get(chunk.parent_index) : null;
    const result = await queryOne<Record<string, unknown>>(
      `INSERT INTO chunks (document_id, parent_chunk_id, content, chunk_index, start_offset, end_offset, token_count, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [documentId, parentId ?? null, chunk.content, chunk.chunk_index, chunk.start_offset, chunk.end_offset, chunk.token_count, JSON.stringify(chunk.metadata)]
    );
    chunkIds.push(result?.id as string);
  }

  // Step 6: Generate embeddings (placeholder — requires Gemini API key)
  // In production: use @google/genai to generate embeddings for each chunk
  let embeddingsCreated = 0;

  // Step 7: Mark document as indexed
  await query(
    `UPDATE documents SET status = 'indexed', updated_at = NOW() WHERE id = $1`,
    [documentId]
  );

  // Step 8: Store version snapshot
  await query(
    `INSERT INTO document_versions (document_id, version, content_snapshot, checksum)
     VALUES ($1, 1, $2, $3)`,
    [documentId, cleanText, hash]
  );

  const processingTime = Date.now() - startTime;

  console.log(`[Ingestion] Completed ${data.type} job in ${processingTime}ms: ${chunkIds.length} chunks`);

  return {
    document_id: documentId,
    chunks_created: chunkIds.length,
    embeddings_created: embeddingsCreated,
    decisions_extracted: 0,
    entities_extracted: 0,
    secrets_detected: secretResult.detections.length,
    processing_time_ms: processingTime,
  };
}
