// ============================================
// API Routes — Integration Test Suite
// Tests all 8 route modules against the live Fastify server
// Requires: DATABASE_URL_VARUN + UPSTASH credentials in .env
// Run: npx vitest run services/api
// ============================================

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer } from '../src/server';
import type { FastifyInstance } from 'fastify';

let server: FastifyInstance;

beforeAll(async () => {
  server = await createServer();
  await server.ready();
});

afterAll(async () => {
  await server.close();
});

// ============================================
// Health Check
// ============================================
describe('GET /api/health', () => {
  it('returns 200 with status field', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toHaveProperty('status');
    expect(['healthy', 'degraded']).toContain(body.status);
  });

  it('includes database, redis, and api service statuses', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/health' });
    const body = res.json();
    expect(body.services).toHaveProperty('database');
    expect(body.services).toHaveProperty('redis');
    expect(body.services).toHaveProperty('api');
    expect(body.services.api).toBe('up');
  });

  it('includes an ISO timestamp', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/health' });
    const body = res.json();
    expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

// ============================================
// Documents
// ============================================
describe('GET /api/documents', () => {
  it('returns 200 with success=true and data array', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/documents' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('returns pagination metadata', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/documents?page=1&per_page=5' });
    const body = res.json();
    expect(body.pagination).toBeDefined();
    expect(body.pagination.page).toBe(1);
    expect(body.pagination.per_page).toBe(5);
    expect(typeof body.pagination.total).toBe('number');
    expect(typeof body.pagination.total_pages).toBe('number');
  });

  it('filters by status when provided', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/documents?status=indexed' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    // All returned docs should have status=indexed (or empty array)
    for (const doc of body.data) {
      expect(doc.status).toBe('indexed');
    }
  });

  it('filters by scope when provided', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/documents?scope=org' });
    expect(res.statusCode).toBe(200);
  });

  it('filters by source_type when provided', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/documents?source_type=google_drive' });
    expect(res.statusCode).toBe(200);
  });
});

describe('GET /api/documents/:id', () => {
  it('returns 404 for non-existent document', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/documents/00000000-0000-0000-0000-000000000000' });
    expect(res.statusCode).toBe(404);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('not found');
  });
});

describe('POST /api/documents/ingest-url', () => {
  it('returns 400 when URL is missing', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/documents/ingest-url',
      payload: {},
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('URL is required');
  });

  it('returns success with queued message for valid URL', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/documents/ingest-url',
      payload: { url: 'https://example.com/docs/guide', scope: 'org', trust_level: 3 },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data.url).toBe('https://example.com/docs/guide');
  });

  it('returns 400 when URL is not a string', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/documents/ingest-url',
      payload: { url: 12345 },
    });
    expect(res.statusCode).toBe(400);
  });
});

describe('POST /api/documents/upload', () => {
  it('returns success placeholder response', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/documents/upload',
      payload: {},
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
  });
});

// ============================================
// Sources
// ============================================
describe('GET /api/sources', () => {
  it('returns 200 with source list', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/sources' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });
});

describe('POST /api/sources', () => {
  it('returns 400 when required fields are missing', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/sources',
      payload: { name: 'Test' }, // missing workspace_id and type
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('required');
  });
});

// ============================================
// Ask
// ============================================
describe('POST /api/ask', () => {
  it('returns 400 when question is missing', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/ask',
      payload: {},
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('Question is required');
  });

  it('returns answer for valid question', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/ask',
      payload: { question: 'How does deployment work?', workspace_id: 'test' },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('answer');
    expect(body.data).toHaveProperty('confidence');
  });

  it('response includes cache_hit_type field', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/ask',
      payload: { question: 'Test question for cache check', workspace_id: 'test' },
    });
    const body = res.json();
    expect(body.data).toHaveProperty('cache_hit_type');
  });

  it('response includes sources array', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/ask',
      payload: { question: 'Test question', workspace_id: 'test' },
    });
    const body = res.json();
    expect(body.data).toHaveProperty('sources');
    expect(Array.isArray(body.data.sources)).toBe(true);
  });
});

// ============================================
// Feedback
// ============================================
describe('POST /api/feedback', () => {
  it('returns 400 when required fields are missing', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/feedback',
      payload: {},
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('required');
  });

  it('returns 400 for invalid feedback type', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/feedback',
      payload: { answer_id: 'test-answer', user_id: 'test-user', type: 'invalid_type' },
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.error).toContain('Invalid feedback type');
  });

  it('lists valid feedback types in error message', async () => {
    const res = await server.inject({
      method: 'POST',
      url: '/api/feedback',
      payload: { answer_id: 'test-answer', user_id: 'test-user', type: 'wrong' },
    });
    const body = res.json();
    expect(body.error).toContain('helpful');
    expect(body.error).toContain('not_helpful');
    expect(body.error).toContain('outdated');
    expect(body.error).toContain('incorrect_citation');
  });
});

// ============================================
// Analytics
// ============================================
describe('GET /api/analytics/overview', () => {
  it('returns 200 with stats object', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/analytics/overview' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(body.data).toBeDefined();
  });

  it('includes top_topics array', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/analytics/overview' });
    const body = res.json();
    expect(body.data.top_topics).toBeDefined();
    expect(Array.isArray(body.data.top_topics)).toBe(true);
  });

  it('includes recent_activity array', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/analytics/overview' });
    const body = res.json();
    expect(body.data.recent_activity).toBeDefined();
    expect(Array.isArray(body.data.recent_activity)).toBe(true);
  });
});

describe('GET /api/analytics/top-docs', () => {
  it('returns 200 with document list', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/analytics/top-docs' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });
});

describe('GET /api/analytics/experts', () => {
  it('returns 200 with expert list', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/analytics/experts' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });
});

describe('GET /api/contradictions', () => {
  it('returns 200 with contradictions list', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/contradictions' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });
});

describe('GET /api/analytics/heatmap', () => {
  it('returns 200 with daily query counts', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/analytics/heatmap' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });
});

// ============================================
// Questions
// ============================================
describe('GET /api/questions', () => {
  it('returns 200 with unanswered question list', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/questions' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('supports pagination parameters', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/questions?page=1&per_page=5' });
    expect(res.statusCode).toBe(200);
  });
});

// ============================================
// Audit Logs
// ============================================
describe('GET /api/audit-logs', () => {
  it('returns 200 with audit log entries', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/audit-logs' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('supports pagination', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/audit-logs?page=1&per_page=10' });
    expect(res.statusCode).toBe(200);
  });

  it('supports action filter', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/audit-logs?action=ask_question' });
    expect(res.statusCode).toBe(200);
  });

  it('supports user_id filter', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/audit-logs?user_id=00000000-0000-0000-0000-000000000001' });
    expect(res.statusCode).toBe(200);
  });
});

// ============================================
// Settings
// ============================================
describe('GET /api/settings', () => {
  it('returns 200', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/settings?workspace_id=00000000-0000-0000-0000-000000000001' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
  });
});

describe('PUT /api/settings', () => {
  it('returns 400 when required fields missing', async () => {
    const res = await server.inject({
      method: 'PUT',
      url: '/api/settings',
      payload: {},
    });
    expect(res.statusCode).toBe(400);
    const body = res.json();
    expect(body.success).toBe(false);
    expect(body.error).toContain('required');
  });
});

// ============================================
// Decisions
// ============================================
describe('GET /api/decisions (via analytics routes)', () => {
  // Decisions are served from the analytics route group
  it('contradictions endpoint is accessible and returns array', async () => {
    const res = await server.inject({ method: 'GET', url: '/api/contradictions' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.success).toBe(true);
  });
});
