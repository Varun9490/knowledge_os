// ============================================
// Contradiction Detection Prompt — knowledge-os-varun
// ============================================

export interface ContradictionDetectionContext {
  chunks: Array<{
    id: string;
    content: string;
    source_title: string;
    source_type: string;
  }>;
  topic: string;
}

export function buildContradictionPrompt(ctx: ContradictionDetectionContext): string {
  const chunksBlock = ctx.chunks
    .map(
      (c, i) =>
        `[Chunk ${i + 1}] (ID: ${c.id})\nSource: ${c.source_title} (${c.source_type})\n${c.content}`
    )
    .join('\n\n---\n\n');

  return `Analyze the following content chunks related to "${ctx.topic}" and identify any contradictions or conflicting statements.

## CHUNKS
${chunksBlock}

## OUTPUT FORMAT
Return a JSON array of contradiction objects:
[
  {
    "chunk_a_index": 1,
    "chunk_b_index": 3,
    "description": "Clear description of the contradiction",
    "excerpt_a": "Relevant excerpt from chunk A",
    "excerpt_b": "Relevant excerpt from chunk B",
    "severity": "low|medium|high|critical"
  }
]

## RULES
- Only flag genuine contradictions, not minor differences in wording.
- severity: critical = policy/process contradiction, high = factual conflict, medium = inconsistency, low = ambiguity
- If no contradictions exist, return an empty array [].

JSON:`;
}
