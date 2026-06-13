// ============================================
// Parent-Child Chunker — knowledge-os-varun
// Splits content into parent chunks with child sub-chunks
// ============================================

import type { ChunkData } from '@knowledge-os-varun/types';
import { CHUNK_CONFIG } from '@knowledge-os-varun/config';

/** Estimate token count (rough: ~4 chars per token) */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** Split text into sentences */
function splitSentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
}

/** Create parent-child chunks from document text */
export function createChunks(text: string): ChunkData[] {
  const chunks: ChunkData[] = [];
  const sentences = splitSentences(text);

  if (sentences.length === 0) return [];

  let currentParent: string[] = [];
  let currentChild: string[] = [];
  let parentIndex = 0;
  let childIndex = 0;
  let globalOffset = 0;

  function flushChild(parentIdx: number) {
    if (currentChild.length === 0) return;
    const content = currentChild.join(' ');
    const startOffset = text.indexOf(currentChild[0]!, globalOffset);
    const endOffset = startOffset + content.length;

    chunks.push({
      content,
      chunk_index: childIndex++,
      start_offset: Math.max(0, startOffset),
      end_offset: endOffset,
      token_count: estimateTokens(content),
      is_parent: false,
      parent_index: parentIdx,
      metadata: {},
    });

    currentChild = [];
  }

  function flushParent() {
    if (currentParent.length === 0) return;
    const content = currentParent.join(' ');
    const startOffset = text.indexOf(currentParent[0]!, 0);
    const endOffset = startOffset + content.length;
    const pIdx = parentIndex;

    chunks.push({
      content,
      chunk_index: childIndex++,
      start_offset: Math.max(0, startOffset),
      end_offset: endOffset,
      token_count: estimateTokens(content),
      is_parent: true,
      parent_index: null,
      metadata: { parent_number: pIdx },
    });

    parentIndex++;
    currentParent = [];
  }

  for (const sentence of sentences) {
    currentParent.push(sentence);
    currentChild.push(sentence);

    // Flush child chunk when it reaches max size
    if (estimateTokens(currentChild.join(' ')) >= CHUNK_CONFIG.maxTokens) {
      flushChild(parentIndex);
    }

    // Flush parent chunk when it reaches max size
    if (estimateTokens(currentParent.join(' ')) >= CHUNK_CONFIG.parentMaxTokens) {
      flushChild(parentIndex);
      flushParent();
    }
  }

  // Flush remaining
  flushChild(parentIndex);
  flushParent();

  return chunks;
}
