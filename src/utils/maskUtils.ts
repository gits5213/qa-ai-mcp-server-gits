const SENSITIVE_PATTERNS: Array<{ pattern: RegExp; replacement: string }> = [
  // GitHub tokens
  { pattern: /ghp_[a-zA-Z0-9]{20,}/g, replacement: "ghp_***MASKED***" },
  { pattern: /github_pat_[a-zA-Z0-9_]+/g, replacement: "github_pat_***MASKED***" },
  // Bearer tokens
  { pattern: /Bearer\s+[a-zA-Z0-9._-]+/gi, replacement: "Bearer ***MASKED***" },
  // Basic auth in URLs
  {
    pattern: /:\/\/([^:@\s]+):([^@\s]+)@/g,
    replacement: "://***USER***:***PASS***@",
  },
  // password fields in JSON
  {
    pattern: /"(password|passwd|secret|token|apiKey|api_key)"\s*:\s*"[^"]*"/gi,
    replacement: '"$1": "***MASKED***"',
  },
  // username in common patterns
  {
    pattern: /"(username|user|email)"\s*:\s*"[^"]*"/gi,
    replacement: '"$1": "***MASKED***"',
  },
];

/**
 * Masks sensitive values before logging.
 */
export function maskSensitive(input: string): string {
  let result = input;
  for (const { pattern, replacement } of SENSITIVE_PATTERNS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

/**
 * Masks credentials in test data objects for safe serialization.
 */
export function maskCredentialsInObject<T extends Record<string, unknown>>(obj: T): T {
  const sensitiveKeys = new Set([
    "password",
    "passwd",
    "secret",
    "token",
    "apikey",
    "api_key",
    "username",
    "user",
    "email",
  ]);

  const masked: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (sensitiveKeys.has(key.toLowerCase())) {
      masked[key] = "***MASKED***";
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      masked[key] = maskCredentialsInObject(value as Record<string, unknown>);
    } else {
      masked[key] = value;
    }
  }
  return masked as T;
}
