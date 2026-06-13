// ============================================
// Synchronous Ingestion Logic
// Bypasses BullMQ for local development
// ============================================

import { query, queryOne } from '@knowledge-os-varun/db';
import { detectSecrets, contentHash } from '@knowledge-os-varun/utils';
import { env } from '@knowledge-os-varun/config';

// Local chunking implementation to avoid cross-package imports outside rootDir
function createChunks(text: string) {
  // Simple fallback chunking (just chunks of 1000 chars)
  const chunks = [];
  let index = 0;
  for (let i = 0; i < text.length; i += 1000) {
    const chunkText = text.substring(i, i + 1000);
    chunks.push({
      content: chunkText,
      chunk_index: index++,
      start_offset: i,
      end_offset: i + chunkText.length,
      token_count: Math.ceil(chunkText.length / 4),
      is_parent: true,
      metadata: { parent_number: index },
      parent_index: null
    });
  }
  return chunks;
}

export async function syncIngestRawText({
  workspace_id,
  source_id,
  source_type = 'file_upload',
  title,
  content_type,
  rawText,
}: {
  workspace_id: string;
  source_id: string;
  source_type?: string;
  title: string;
  content_type: string;
  rawText: string;
}) {
  const startTime = Date.now();
  console.log(`[SyncIngest] Processing document: ${title}`);

  // Step 1: Detect and redact secrets
  const secretResult = detectSecrets(rawText);
  const cleanText = secretResult.sanitized_text;

  // Step 2: Compute checksum
  const hash = contentHash(cleanText);

  // Step 3: Insert Document
  const doc = await queryOne<Record<string, unknown>>(
    `INSERT INTO documents (workspace_id, source_id, source_type, title, content_type, checksum, word_count, scope, trust_level, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'org', 3, 'processing')
     RETURNING *`,
    [
      workspace_id,
      source_id,
      source_type,
      title,
      content_type,
      hash,
      cleanText.split(/\s+/).length,
    ]
  );
  
  const documentId = doc?.id as string;

  // Step 4: Create chunks
  const chunkDataList = createChunks(cleanText);
  const chunkIds: string[] = [];
  const parentChunkMap = new Map<number, string>();

  // First pass: parent chunks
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

  // Second pass: child chunks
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

  // Step 5: Generate embeddings
  let embeddingsCreated = 0;
  if (env.gemini.apiKey) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: env.gemini.apiKey });
      
      for (const chunkId of chunkIds) {
        // Get the chunk content
        const chunk = await queryOne<Record<string, unknown>>(`SELECT content FROM chunks WHERE id = $1`, [chunkId]);
        if (!chunk || !chunk.content) continue;
        
        const response = await ai.models.embedContent({
          model: env.gemini.embeddingModel,
          contents: chunk.content as string,
          config: {
            outputDimensionality: 768
          }
        });
        
        const resAny = response as any;
        let vector: number[] | undefined;
        if (resAny.embedding && resAny.embedding.values) {
          vector = resAny.embedding.values;
        } else if (resAny.embeddings && resAny.embeddings.length > 0 && resAny.embeddings[0].values) {
          vector = resAny.embeddings[0].values;
        }

        if (vector) {
          await query(`INSERT INTO embeddings (chunk_id, vector) VALUES ($1, $2::vector)`, [chunkId, `[${vector.join(',')}]`]);
          embeddingsCreated++;
        }
      }
      console.log(`[SyncIngest] Generated ${embeddingsCreated} embeddings`);
    } catch (err) {
      console.error("[SyncIngest] Failed to generate embeddings:", err);
    }
  }

  // Step 6: Mark indexed
  await query(`UPDATE documents SET status = 'indexed', updated_at = NOW() WHERE id = $1`, [documentId]);

  // Step 7: Store version snapshot
  await query(
    `INSERT INTO document_versions (document_id, version, content_snapshot, checksum) VALUES ($1, 1, $2, $3)`,
    [documentId, cleanText, hash]
  );

  console.log(`[SyncIngest] Completed ${title} in ${Date.now() - startTime}ms: ${chunkIds.length} chunks, ${embeddingsCreated} embeddings`);

  return { document_id: documentId, chunks_created: chunkIds.length };
}
