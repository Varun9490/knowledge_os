// ============================================
// Document Routes — knowledge-os-varun
// ============================================

import type { FastifyInstance } from 'fastify';
import { queryMany, queryOne, query } from '@knowledge-os-varun/db';

export async function registerDocumentRoutes(server: FastifyInstance) {
  // List documents with pagination and filters
  server.get('/api/documents', async (request, reply) => {
    const { page = 1, per_page = 20, status, source_type, scope, search } = request.query as Record<string, string>;
    const offset = (Number(page) - 1) * Number(per_page);

    let whereClause = 'WHERE 1=1';
    const params: unknown[] = [];
    let paramIdx = 1;

    if (status) {
      whereClause += ` AND d.status = $${paramIdx++}`;
      params.push(status);
    }
    if (source_type) {
      whereClause += ` AND d.source_type = $${paramIdx++}`;
      params.push(source_type);
    }
    if (scope) {
      whereClause += ` AND d.scope = $${paramIdx++}`;
      params.push(scope);
    }
    if (search) {
      whereClause += ` AND to_tsvector('english', d.title) @@ plainto_tsquery('english', $${paramIdx++})`;
      params.push(search);
    }

    const countResult = await queryOne<{ count: string }>(
      `SELECT COUNT(*) as count FROM documents d ${whereClause}`,
      params
    );
    const total = parseInt(countResult?.count ?? '0', 10);

    const rows = await queryMany(
      `SELECT d.*, s.name as source_name
       FROM documents d
       LEFT JOIN sources s ON s.id = d.source_id
       ${whereClause}
       ORDER BY d.updated_at DESC
       LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...params, Number(per_page), offset]
    );

    return {
      success: true,
      data: rows,
      pagination: {
        page: Number(page),
        per_page: Number(per_page),
        total,
        total_pages: Math.ceil(total / Number(per_page)),
      },
    };
  });

  // Get single document with chunks
  server.get('/api/documents/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const doc = await queryOne(
      `SELECT d.*, s.name as source_name
       FROM documents d
       LEFT JOIN sources s ON s.id = d.source_id
       WHERE d.id = $1`,
      [id]
    );

    if (!doc) {
      return reply.status(404).send({ success: false, error: 'Document not found' });
    }

    const chunks = await queryMany(
      `SELECT id, chunk_index, content, token_count, parent_chunk_id
       FROM chunks WHERE document_id = $1
       ORDER BY chunk_index`,
      [id]
    );

    const versions = await queryMany(
      `SELECT id, version, checksum, change_summary, created_at
       FROM document_versions WHERE document_id = $1
       ORDER BY version DESC`,
      [id]
    );

    return { success: true, data: { ...doc, chunks, versions } };
  });

  // Delete document
  server.delete('/api/documents/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await query('DELETE FROM documents WHERE id = $1', [id]);
    return { success: true, data: null };
  });

  // Upload document
  server.post('/api/documents/upload', async (request, reply) => {
    const data = await request.file();
    if (!data) {
      return reply.status(400).send({ success: false, error: 'No file uploaded' });
    }

    try {
      const buffer = await data.toBuffer();
      let rawText = '';

      if (data.mimetype === 'application/pdf') {
        const pdfParse = (await import('pdf-parse')).default;
        const pdfData = await pdfParse(buffer);
        rawText = pdfData.text;
      } else {
        rawText = buffer.toString('utf-8');
      }

      if (!rawText.trim()) {
        return reply.status(400).send({ success: false, error: 'Empty or unparseable document' });
      }

      // Synchronously ingest the text
      const { syncIngestRawText } = await import('../lib/ingest-sync.js');
      const workspace_id = '00000000-0000-0000-0000-000000000000';
      const source_id = '11111111-1111-1111-1111-111111111111'; // Default test source
      
      const result = await syncIngestRawText({
        workspace_id,
        source_id,
        title: data.filename,
        content_type: data.mimetype,
        rawText,
      });

      return {
        success: true,
        data: {
          message: 'Document uploaded and indexed successfully!',
          document_id: result.document_id,
          chunks: result.chunks_created
        },
      };
    } catch (err: any) {
      server.log.error(err);
      return reply.status(500).send({ success: false, error: err.message });
    }
  });

  // Ingest from URL
  server.post('/api/documents/ingest-url', async (request, reply) => {
    const { url, scope = 'org', trust_level = 3 } = request.body as Record<string, unknown>;

    if (!url || typeof url !== 'string') {
      return reply.status(400).send({ success: false, error: 'URL is required' });
    }

    // In production: enqueue ingestion job
    return {
      success: true,
      data: {
        message: `URL ingestion queued: ${url}`,
        url,
        scope,
        trust_level,
      },
    };
  });
}
