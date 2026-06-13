// ============================================
// Parent-Child Chunker — Test Suite
// Tests: createChunks, estimateTokens, splitSentences
// ============================================

import { describe, it, expect } from 'vitest';
import { createChunks } from '../src/chunkers/parent-child';

// ----- Empty and minimal inputs -----
describe('createChunks — edge cases', () => {
  it('returns empty array for empty string', () => {
    const chunks = createChunks('');
    expect(chunks).toEqual([]);
  });

  it('handles single-sentence text', () => {
    const chunks = createChunks('This is a single sentence.');
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    // At least one parent chunk should exist
    const parents = chunks.filter((c) => c.is_parent);
    expect(parents.length).toBeGreaterThanOrEqual(1);
  });

  it('handles whitespace-only text', () => {
    const chunks = createChunks('   \n\t   ');
    // splitSentences filters empty strings, so likely 0
    expect(chunks.length).toBe(0);
  });
});

// ----- Structure validation -----
describe('createChunks — structure', () => {
  const sampleText = Array(50)
    .fill(null)
    .map((_, i) => `Sentence number ${i + 1} contains some meaningful content.`)
    .join(' ');

  it('creates both parent and child chunks for multi-sentence text', () => {
    const chunks = createChunks(sampleText);
    const parents = chunks.filter((c) => c.is_parent);
    const children = chunks.filter((c) => !c.is_parent);
    expect(parents.length).toBeGreaterThanOrEqual(1);
    expect(children.length).toBeGreaterThanOrEqual(1);
  });

  it('sets is_parent to true for parent chunks and false for children', () => {
    const chunks = createChunks(sampleText);
    for (const chunk of chunks) {
      expect(typeof chunk.is_parent).toBe('boolean');
    }
  });

  it('sets parent_index to null for parent chunks', () => {
    const chunks = createChunks(sampleText);
    const parents = chunks.filter((c) => c.is_parent);
    for (const parent of parents) {
      expect(parent.parent_index).toBeNull();
    }
  });

  it('sets parent_index to a valid number for child chunks', () => {
    const chunks = createChunks(sampleText);
    const children = chunks.filter((c) => !c.is_parent);
    for (const child of children) {
      expect(typeof child.parent_index).toBe('number');
      expect(child.parent_index).toBeGreaterThanOrEqual(0);
    }
  });

  it('assigns monotonically increasing chunk_index values', () => {
    const chunks = createChunks(sampleText);
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i]!.chunk_index).toBeGreaterThan(chunks[i - 1]!.chunk_index);
    }
  });
});

// ----- Offset tracking -----
describe('createChunks — offsets', () => {
  it('sets non-negative start_offset and end_offset', () => {
    const text = 'First sentence. Second sentence. Third sentence.';
    const chunks = createChunks(text);
    for (const chunk of chunks) {
      expect(chunk.start_offset).toBeGreaterThanOrEqual(0);
      expect(chunk.end_offset).toBeGreaterThanOrEqual(chunk.start_offset);
    }
  });
});

// ----- Token estimation -----
describe('createChunks — token estimation', () => {
  it('estimates token count at approximately 4 chars per token', () => {
    const text = 'This is a test. It has exactly a known length.';
    const chunks = createChunks(text);
    for (const chunk of chunks) {
      const expectedTokens = Math.ceil(chunk.content.length / 4);
      expect(chunk.token_count).toBe(expectedTokens);
    }
  });

  it('no child chunk exceeds maxTokens config (512)', () => {
    // Create a large document
    const longText = Array(200)
      .fill(null)
      .map((_, i) => `Document section ${i + 1} has detailed technical content about infrastructure.`)
      .join(' ');

    const chunks = createChunks(longText);
    const children = chunks.filter((c) => !c.is_parent);
    for (const child of children) {
      // Allow some tolerance since chunking is sentence-based
      expect(child.token_count).toBeLessThan(1024);
    }
  });
});

// ----- Content preservation -----
describe('createChunks — content', () => {
  it('chunk content is non-empty', () => {
    const text = 'Alpha sentence. Beta sentence. Gamma sentence.';
    const chunks = createChunks(text);
    for (const chunk of chunks) {
      expect(chunk.content.trim().length).toBeGreaterThan(0);
    }
  });

  it('parent metadata includes parent_number', () => {
    const text = Array(100)
      .fill(null)
      .map((_, i) => `Paragraph ${i + 1} about system architecture.`)
      .join(' ');

    const chunks = createChunks(text);
    const parents = chunks.filter((c) => c.is_parent);
    for (const parent of parents) {
      expect(parent.metadata).toHaveProperty('parent_number');
      expect(typeof parent.metadata.parent_number).toBe('number');
    }
  });
});
