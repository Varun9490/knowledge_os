// ============================================
// Decision Extraction Prompt — knowledge-os-varun
// ============================================

export interface DecisionExtractionContext {
  content: string;
  source_title: string;
  source_type: string;
}

export function buildDecisionExtractionPrompt(ctx: DecisionExtractionContext): string {
  return `Extract all decisions from the following ${ctx.source_type} content.

## SOURCE
Title: ${ctx.source_title}
Type: ${ctx.source_type}

## CONTENT
${ctx.content}

## OUTPUT FORMAT
Return a JSON array of decision objects:
[
  {
    "decision": "The specific decision that was made",
    "topic": "Topic or project this relates to",
    "owner": "Person responsible (if mentioned)",
    "reason": "Why this decision was made (if stated)",
    "status": "active|pending",
    "tags": ["relevant", "tags"]
  }
]

## RULES
- Only extract explicit decisions, not suggestions or ideas.
- A decision must have a clear action or choice.
- If no decisions exist, return an empty array [].
- Keep decision text concise but complete.

JSON:`;
}
