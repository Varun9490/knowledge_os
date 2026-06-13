// ============================================
// Hashing Utilities — Test Suite
// Tests: contentHash, normalizeQuestion, questionHash, generateRequestId
// ============================================

import { describe, it, expect } from 'vitest';
import { contentHash, normalizeQuestion, questionHash, generateRequestId } from '../src/hashing';

// ----- contentHash -----
describe('contentHash', () => {
  it('returns consistent SHA-256 hex for the same input', () => {
    const hash1 = contentHash('Hello World');
    const hash2 = contentHash('Hello World');
    expect(hash1).toBe(hash2);
  });

  it('returns a 64-character hex string', () => {
    const hash = contentHash('Test content for hashing');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('produces different hashes for different content', () => {
    const hash1 = contentHash('Document A content');
    const hash2 = contentHash('Document B content');
    expect(hash1).not.toBe(hash2);
  });

  it('handles empty string input', () => {
    const hash = contentHash('');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    // SHA-256 of empty string is a known constant
    expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('handles unicode content', () => {
    const hash = contentHash('日本語テスト 🚀');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('handles very long content', () => {
    const longContent = 'x'.repeat(100_000);
    const hash = contentHash(longContent);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });
});

// ----- normalizeQuestion -----
describe('normalizeQuestion', () => {
  it('lowercases input', () => {
    expect(normalizeQuestion('HOW Does X Work?')).toBe('how does x work');
  });

  it('trims whitespace', () => {
    expect(normalizeQuestion('   how does it work   ')).toBe('how does it work');
  });

  it('collapses multiple spaces into one', () => {
    expect(normalizeQuestion('how  does   x    work')).toBe('how does x work');
  });

  it('removes trailing question marks', () => {
    expect(normalizeQuestion('how does it work?')).toBe('how does it work');
  });

  it('removes trailing exclamation marks', () => {
    expect(normalizeQuestion('help me!')).toBe('help me');
  });

  it('removes trailing mixed punctuation', () => {
    expect(normalizeQuestion('really?!?!')).toBe('really');
  });

  it('preserves internal punctuation', () => {
    expect(normalizeQuestion("What's the API-KEY format?")).toBe("what's the api-key format");
  });

  it('handles empty string', () => {
    expect(normalizeQuestion('')).toBe('');
  });

  it('handles string with only whitespace', () => {
    expect(normalizeQuestion('   ')).toBe('');
  });
});

// ----- questionHash -----
describe('questionHash', () => {
  it('normalizes before hashing — same question with different casing produces same hash', () => {
    const hash1 = questionHash('How does deployment work?');
    const hash2 = questionHash('how does deployment work');
    const hash3 = questionHash('  HOW DOES DEPLOYMENT WORK??  ');
    expect(hash1).toBe(hash2);
    expect(hash2).toBe(hash3);
  });

  it('produces different hashes for genuinely different questions', () => {
    const hash1 = questionHash('How does deployment work?');
    const hash2 = questionHash('What is the API rate limit?');
    expect(hash1).not.toBe(hash2);
  });

  it('returns a 64-character hex string', () => {
    const hash = questionHash('test question');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });
});

// ----- generateRequestId -----
describe('generateRequestId', () => {
  it('starts with req_ prefix', () => {
    const id = generateRequestId();
    expect(id).toMatch(/^req_/);
  });

  it('contains timestamp and random parts separated by underscore', () => {
    const id = generateRequestId();
    const parts = id.split('_');
    expect(parts.length).toBe(3); // req, timestamp, random
    expect(parts[0]).toBe('req');
    expect(parts[1]!.length).toBeGreaterThan(0);
    expect(parts[2]!.length).toBeGreaterThan(0);
  });

  it('produces unique IDs across 1000 generations', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      ids.add(generateRequestId());
    }
    expect(ids.size).toBe(1000);
  });

  it('uses base-36 encoding for timestamp', () => {
    const id = generateRequestId();
    const timestampPart = id.split('_')[1]!;
    // base-36 chars: 0-9, a-z
    expect(timestampPart).toMatch(/^[0-9a-z]+$/);
  });
});
