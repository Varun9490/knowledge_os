// ============================================
// Summarization Prompts — knowledge-os-varun
// ============================================

export interface SummarizePromptContext {
  content: string;
  source_type: 'thread' | 'document' | 'channel';
  participant_names?: string[];
  message_count?: number;
}

export function buildSummarizePrompt(ctx: SummarizePromptContext): string {
  const typeLabel =
    ctx.source_type === 'thread'
      ? 'Slack thread'
      : ctx.source_type === 'channel'
        ? 'Slack channel conversation'
        : 'document';

  const participantNote = ctx.participant_names
    ? `\nParticipants: ${ctx.participant_names.join(', ')}`
    : '';

  const countNote = ctx.message_count ? `\nMessages: ${ctx.message_count}` : '';

  return `Summarize the following ${typeLabel} content. Extract structured information.
${participantNote}${countNote}

## OUTPUT FORMAT
Provide a JSON object with these fields:
{
  "summary": "A clear, concise summary of the main discussion and outcomes",
  "decisions": ["List of decisions made"],
  "action_items": ["List of action items with owners if mentioned"],
  "blockers": ["List of blockers or issues raised"],
  "risks": ["List of risks mentioned"],
  "key_topics": ["Main topics discussed"]
}

## RULES
- Be factual — only include what is explicitly stated.
- Attribute action items to people when possible.
- If no decisions/blockers/risks exist, use empty arrays.
- Keep the summary under 200 words.

## CONTENT
${ctx.content}

JSON:`;
}
