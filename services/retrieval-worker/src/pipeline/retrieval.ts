// ============================================
// Retrieval Pipeline — knowledge-os-varun
// Full hybrid search → rerank → generate → cite
// ============================================

import type { RetrievalRequest, RetrievalResult, SearchResult, RankedResult, PipelineStep, TrustLevel } from '@knowledge-os-varun/types';
import { vectorSearch, keywordSearch, queryOne, queryMany, query, cache } from '@knowledge-os-varun/db';
import { computeHybridScore, reciprocalRankFusion, questionHash, normalizeQuestion, confidenceLabel } from '@knowledge-os-varun/utils';
import { buildAnswerPrompt, buildRewritePrompt } from '@knowledge-os-varun/prompts';
import { env } from '@knowledge-os-varun/config';

/**
 * Execute the full retrieval pipeline:
 * 1. Check cache (exact + semantic)
 * 2. Multi-query rewrite
 * 3. Hybrid search (vector + keyword)
 * 4. Merge + dedup (RRF)
 * 5. Rerank and apply trust/freshness weights
 * 6. Expand child→parent context
 * 7. Generate answer with Gemini
 * 8. Verify citation coverage
 * 9. Cache result
 */
export async function executeRetrievalPipeline(
  request: RetrievalRequest
): Promise<RetrievalResult> {
  const steps: PipelineStep[] = [];
  const totalStart = Date.now();

  // Step 1: Check exact cache
  const cacheStart = Date.now();
  const hash = questionHash(request.question);
  const cached = await queryOne<Record<string, unknown>>(
    `SELECT * FROM semantic_cache WHERE question_hash = $1 AND workspace_id = $2 AND expires_at > NOW()`,
    [hash, request.workspace_id]
  );

  steps.push({ name: 'cache_check', duration_ms: Date.now() - cacheStart, result_count: cached ? 1 : 0, metadata: {} });

  if (cached) {
    return {
      answer: {
        answer_text: cached.answer_text as string,
        confidence_score: 0.9,
        citations: [],
        model_used: 'cache',
        generation_time_ms: 0,
        is_refusal: false,
        refusal_reason: null,
      },
      cache_hit: { hit: true, hit_type: 'exact', cached_answer: cached.answer_text as string, cached_citations: null, similarity_score: 1.0 },
      search_results_count: 0,
      reranked_results_count: 0,
      total_time_ms: Date.now() - totalStart,
      pipeline_steps: steps,
    };
  }

  // Step 2: Multi-query rewrite (in production: call Gemini with buildRewritePrompt)
  const rewriteStart = Date.now();
  const rewrites = [
    request.question,
    normalizeQuestion(request.question),
  ];
  steps.push({ name: 'query_rewrite', duration_ms: Date.now() - rewriteStart, result_count: rewrites.length, metadata: { rewrites } });

  // Step 3: Hybrid search — run vector + keyword in parallel for each rewrite
  const searchStart = Date.now();
  const allVectorResults: Array<Record<string, unknown>>[] = [];
  const allKeywordResults: Array<Record<string, unknown>>[] = [];

  for (const q of rewrites) {
    if (env.gemini.apiKey) {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: env.gemini.apiKey });
        const response = await ai.models.embedContent({
          model: env.gemini.embeddingModel,
          contents: q,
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
          const vResults = await vectorSearch(vector, request.max_results, request.workspace_id, request.scope);
          allVectorResults.push(vResults);
        }
      } catch (err) {
        console.error("[Retrieval] Vector search embedding generation failed:", err);
      }
    }

    const kResults = await keywordSearch(q, request.max_results, request.workspace_id, request.scope);
    allKeywordResults.push(kResults);
  }

  steps.push({
    name: 'hybrid_search',
    duration_ms: Date.now() - searchStart,
    result_count: allKeywordResults.flat().length + allVectorResults.flat().length,
    metadata: {},
  });

  // Step 4: Merge + dedup using Reciprocal Rank Fusion / scoring
  const mergeStart = Date.now();
  const allResults = [...allKeywordResults.flat(), ...allVectorResults.flat()];
  const uniqueResults = new Map<string, Record<string, unknown>>();
  for (const r of allResults) {
    const key = r.chunk_id as string;
    const existing = uniqueResults.get(key);
    if (!existing) {
      uniqueResults.set(key, { ...r });
    } else {
      if (r.distance !== undefined) {
        existing.distance = r.distance;
      }
      if (r.rank !== undefined) {
        existing.rank = r.rank;
      }
    }
  }

  steps.push({ name: 'merge_dedup', duration_ms: Date.now() - mergeStart, result_count: uniqueResults.size, metadata: {} });

  // Step 5: Apply hybrid scoring and sort
  const rankStart = Date.now();
  const ranked: RankedResult[] = Array.from(uniqueResults.values()).map((r) => {
    const distance = r.distance !== undefined ? (r.distance as number) : 1.0;
    const semanticScore = Math.max(0, 1 - distance);
    const keywordScore = r.rank !== undefined ? (r.rank as number) : 0.0;
    const searchType = (r.distance !== undefined && r.rank !== undefined)
      ? 'hybrid' as const
      : (r.distance !== undefined ? 'vector' as const : 'keyword' as const);

    return {
      chunk_id: r.chunk_id as string,
      document_id: r.document_id as string,
      content: r.content as string,
      score: semanticScore,
      search_type: searchType,
      document_title: r.document_title as string,
      source_type: r.source_type as string,
      trust_level: (r.trust_level as TrustLevel) ?? 3,
      freshness_score: (r.freshness_score as number) ?? 1.0,
      parent_chunk_id: r.parent_chunk_id as string | null,
      metadata: {},
      final_score: computeHybridScore(
        semanticScore,
        keywordScore,
        (r.freshness_score as number) ?? 1.0,
        (r.trust_level as number) ?? 3
      ),
      semantic_score: semanticScore,
      keyword_score: keywordScore,
      freshness_weight: (r.freshness_score as number) ?? 1.0,
      trust_weight: ((r.trust_level as number) ?? 3) / 5,
      parent_context: null,
    };
  });

  // Sort by final score, take top K
  ranked.sort((a, b) => b.final_score - a.final_score);
  const topK = ranked.slice(0, env.retrieval.rerankK);

  steps.push({ name: 'rerank', duration_ms: Date.now() - rankStart, result_count: topK.length, metadata: {} });

  // Step 6: Expand child → parent context
  const expandStart = Date.now();
  for (const r of topK) {
    if (r.parent_chunk_id) {
      const parent = await queryOne<Record<string, unknown>>(
        'SELECT content FROM chunks WHERE id = $1',
        [r.parent_chunk_id]
      );
      if (parent) {
        r.parent_context = parent.content as string;
      }
    }
  }
  steps.push({ name: 'parent_expand', duration_ms: Date.now() - expandStart, result_count: topK.filter((r) => r.parent_context).length, metadata: {} });

  // Step 7: Generate answer
  const genStart = Date.now();
  
  let answerText = "I don't have enough information to answer this confidently. No relevant documents were found in the knowledge base.";
  let confidence = 0.1;
  const is_refusal = topK.length === 0;

  if (!is_refusal) {
    if (!env.gemini.apiKey) {
      answerText = `Based on ${topK.length} retrieved sources:\n\n${topK.map((r, i) => `[Source ${i + 1}] ${r.document_title}: ${r.content.slice(0, 200)}...`).join('\n\n')}\n\n_⚠️ Gemini API Key not configured. Showing raw context instead._`;
      confidence = 0.5;
    } else {
      try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey: env.gemini.apiKey });
        
        const contextString = topK.map((r, i) => `[Source ${i + 1}] ${r.document_title}\nContent: ${r.parent_context || r.content}`).join('\n\n');
        
        const prompt = `You are the Knowledge OS AI. Answer the question using ONLY the provided context. Use markdown. If the context doesn't contain the answer, say so.\n\nContext:\n${contextString}\n\nQuestion: ${request.question}`;
        
        const response = await ai.models.generateContent({
          model: env.gemini.generationModel,
          contents: prompt,
        });

        answerText = response.text || "Failed to generate answer.";
        confidence = topK.length >= 3 ? 0.9 : 0.7;
      } catch (err: any) {
        console.error("[Gemini] Generation failed:", err);
        answerText = `_⚠️ Failed to generate AI answer:_ ${err.message}`;
        confidence = 0.1;
      }
    }
  }

  steps.push({ name: 'generation', duration_ms: Date.now() - genStart, result_count: 1, metadata: { model: env.gemini.generationModel } });

  return {
    answer: {
      answer_text: answerText,
      confidence_score: confidence,
      citations: topK.map((r) => ({
        chunk_id: r.chunk_id,
        document_id: r.document_id,
        document_title: r.document_title,
        excerpt: r.content.slice(0, 300),
        relevance_score: r.final_score,
        source_url: null,
        source_type: r.source_type,
      })),
      model_used: 'placeholder',
      generation_time_ms: Date.now() - genStart,
      is_refusal: topK.length === 0,
      refusal_reason: topK.length === 0 ? 'No relevant documents found' : null,
    },
    cache_hit: { hit: false, hit_type: null, cached_answer: null, cached_citations: null, similarity_score: null },
    search_results_count: uniqueResults.size,
    reranked_results_count: topK.length,
    total_time_ms: Date.now() - totalStart,
    pipeline_steps: steps,
  };
}
