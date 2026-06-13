// ============================================
// Secret & PII Detection — knowledge-os-varun
// ============================================

import type { SecretDetection, SecretDetectionResult } from '@knowledge-os-varun/types';

/** Patterns for detecting secrets and PII in content */
const SECRET_PATTERNS: Array<{ type: SecretDetection['type']; regex: RegExp; label: string }> = [
  // API Keys (generic)
  { type: 'api_key', regex: /(?:api[_-]?key|apikey)\s*[=:]\s*['"]?([a-zA-Z0-9_\-]{20,})['"]?/gi, label: 'API Key' },
  // Bearer tokens
  { type: 'bearer_token', regex: /Bearer\s+[a-zA-Z0-9_\-.]+/gi, label: 'Bearer Token' },
  // AWS access keys
  { type: 'aws_key', regex: /AKIA[0-9A-Z]{16}/g, label: 'AWS Access Key' },
  // AWS secret keys
  { type: 'aws_key', regex: /(?:aws[_-]?secret[_-]?access[_-]?key)\s*[=:]\s*['"]?([a-zA-Z0-9/+=]{40})['"]?/gi, label: 'AWS Secret Key' },
  // Private keys
  { type: 'private_key', regex: /-----BEGIN (?:RSA |EC |DSA )?PRIVATE KEY-----/g, label: 'Private Key' },
  // Passwords in config
  { type: 'password', regex: /(?:password|passwd|pwd)\s*[=:]\s*['"]?([^\s'"]{8,})['"]?/gi, label: 'Password' },
  // Emails
  { type: 'email', regex: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g, label: 'Email' },
  // SSN
  { type: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g, label: 'SSN' },
  // Credit cards (basic Luhn-eligible patterns)
  { type: 'credit_card', regex: /\b(?:\d{4}[- ]?){3}\d{4}\b/g, label: 'Credit Card' },
  // Slack tokens
  { type: 'api_key', regex: /xox[bpas]-[a-zA-Z0-9-]+/g, label: 'Slack Token' },
  // GitHub tokens
  { type: 'api_key', regex: /gh[ps]_[a-zA-Z0-9]{36}/g, label: 'GitHub Token' },
  // Google API keys
  { type: 'api_key', regex: /AIza[0-9A-Za-z_-]{35}/g, label: 'Google API Key' },
];

/** Detect secrets and PII in text content */
export function detectSecrets(text: string): SecretDetectionResult {
  const detections: SecretDetection[] = [];

  for (const pattern of SECRET_PATTERNS) {
    const regex = new RegExp(pattern.regex.source, pattern.regex.flags);
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const detected = match[0];
      const masked = detected.slice(0, 4) + '***' + detected.slice(-4);

      detections.push({
        type: pattern.type,
        pattern: pattern.label,
        start: match.index,
        end: match.index + detected.length,
        masked,
      });
    }
  }

  // Build sanitized text by replacing all detections
  let sanitized = text;
  // Sort by position descending to replace from end to start
  const sorted = [...detections].sort((a, b) => b.start - a.start);
  for (const d of sorted) {
    sanitized = sanitized.slice(0, d.start) + `[REDACTED:${d.type}]` + sanitized.slice(d.end);
  }

  return {
    has_secrets: detections.length > 0,
    detections,
    sanitized_text: sanitized,
  };
}
