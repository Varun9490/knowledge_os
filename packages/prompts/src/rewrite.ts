// ============================================
// Multi-Query Rewrite Prompt — knowledge-os-varun
// ============================================

export function buildRewritePrompt(question: string): string {
  return `Given the following user question, generate 3-5 alternative search queries that capture different aspects or phrasings of the same intent. These rewrites will be used for hybrid search to improve retrieval coverage.

## USER QUESTION
${question}

## OUTPUT FORMAT
Return a JSON object:
{
  "intent": "Brief description of the user's intent",
  "rewrites": [
    "rewrite 1",
    "rewrite 2",
    "rewrite 3"
  ]
}

## RULES
- Each rewrite should target a different angle (synonyms, related terms, broader/narrower scope).
- Keep rewrites concise — they are search queries, not full sentences.
- Include at least one keyword-focused rewrite and one semantic rewrite.
- Do NOT change the meaning of the original question.

JSON:`;
}
