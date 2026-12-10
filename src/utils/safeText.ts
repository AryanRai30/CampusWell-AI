/**
 * Safe text and API error normalization helpers so raw objects (such as
 * `{ code, message }` error payloads) are never passed directly as React children.
 */

const SECRET_TOKEN_PATTERN = /\bAIza[0-9A-Za-z_-]{10,}\b/g;

function redactSensitiveTokens(text: string): string {
  return text.replace(SECRET_TOKEN_PATTERN, '[redacted]');
}

/**
 * Extracts a safe, user-displayable string from an API error payload, Error instance,
 * or unknown value. Handles `{ error: { code, message } }`, `{ code, message }`,
 * `{ error: string }`, plain strings, and Error objects.
 */
export function extractSafeErrorMessage(
  value: unknown,
  fallback = 'Something went wrong while contacting the wellbeing assistant. Showing guided support instead.'
): string {
  if (typeof value === 'string') {
    const trimmed = redactSensitiveTokens(value.trim());
    return trimmed || fallback;
  }

  if (value instanceof Error) {
    const trimmed = redactSensitiveTokens(value.message.trim());
    return trimmed || fallback;
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;

    // Unwrap nested `{ error: ... }` envelopes (e.g. `{ error: { code, message } }`)
    if ('error' in record && record.error !== undefined && record.error !== null) {
      const nested = extractSafeErrorMessage(record.error, '');
      if (nested) return nested;
    }

    if (typeof record.message === 'string' && record.message.trim()) {
      return redactSensitiveTokens(record.message.trim());
    }

    if (typeof record.detail === 'string' && record.detail.trim()) {
      return redactSensitiveTokens(record.detail.trim());
    }

    if (typeof record.statusText === 'string' && record.statusText.trim()) {
      return redactSensitiveTokens(record.statusText.trim());
    }
  }

  return fallback;
}

/**
 * Converts any unknown value into a safe renderable string.
 * Guarantees React will never receive a plain object as a child.
 */
export function toSafeString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    return redactSensitiveTokens(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.text === 'string' && record.text.trim()) {
      return redactSensitiveTokens(record.text);
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return redactSensitiveTokens(record.message);
    }
    if ('error' in record) {
      return extractSafeErrorMessage(record.error, fallback);
    }
  }
  return fallback;
}

/**
 * Safely converts an unknown value into an array of non-empty strings.
 */
export function toSafeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    const safe = toSafeString(item, '').trim();
    if (safe) {
      result.push(safe);
    }
  }
  return result;
}
