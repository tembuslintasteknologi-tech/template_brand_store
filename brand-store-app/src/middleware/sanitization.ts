import { Context, Next } from 'hono';

/**
 * Input sanitization for stored text (CAT-005, PRD "XSS prevention").
 *
 * Two modes:
 * - `sanitizePlainText` for fields that must never contain markup (title, name, comment, chat body).
 * - `sanitizeRichText` for admin-authored HTML (product description, CMS page content). It keeps a
 *   small allowlist of formatting tags and drops every attribute that can execute script.
 *
 * Output escaping still belongs to the renderer. These helpers exist so raw `<script>` and
 * `onerror=` payloads never reach the database or an email/PDF template in the first place.
 */

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'blockquote',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'a',
  'img',
  'code',
  'pre',
  'hr',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  a: ['href', 'title', 'target', 'rel'],
  img: ['src', 'alt', 'title', 'width', 'height'],
  th: ['colspan', 'rowspan', 'scope'],
  td: ['colspan', 'rowspan'],
  ol: ['start'],
};

// Elements removed together with their content. They either execute code or load remote resources.
const DROP_WITH_CONTENT = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'template',
  'noscript',
  'link',
  'meta',
];

const SAFE_URL_SCHEME = /^(?:https?|mailto|tel):/i;
const UNSAFE_URL_SCHEME = /^(?:javascript|vbscript|data|file|blob):/i;

function decodeNumericEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    });
}

/**
 * Rejects `javascript:` and friends even when the scheme is split by tabs, newlines, entities, or
 * leading control characters (`java\tscript:`, `&#106;avascript:`).
 */
export function isSafeUrl(raw: string): boolean {
  if (typeof raw !== 'string') return false;
  const decoded = decodeNumericEntities(raw)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0020\u007f-\u009f]/g, '')
    .trim();
  if (!decoded) return false;
  if (UNSAFE_URL_SCHEME.test(decoded)) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(decoded)) return SAFE_URL_SCHEME.test(decoded);
  return true;
}

function parseAttributes(raw: string): Array<{ name: string; value: string }> {
  const attributes: Array<{ name: string; value: string }> = [];
  const pattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw)) !== null) {
    attributes.push({
      name: match[1].toLowerCase(),
      value: match[2] ?? match[3] ?? match[4] ?? '',
    });
  }
  return attributes;
}

function serializeAttributes(tag: string, raw: string): string {
  const allowed = ALLOWED_ATTRIBUTES[tag] ?? [];
  if (allowed.length === 0) return '';

  const kept: string[] = [];
  for (const attribute of parseAttributes(raw)) {
    if (!allowed.includes(attribute.name)) continue;
    if (attribute.name === 'href' || attribute.name === 'src') {
      if (!isSafeUrl(attribute.value)) continue;
    }
    const escaped = attribute.value.replace(/"/g, '&quot;');
    kept.push(`${attribute.name}="${escaped}"`);
  }

  if (tag === 'a') {
    const hasTarget = kept.some((entry) => entry.startsWith('target="'));
    const hasRel = kept.some((entry) => entry.startsWith('rel="'));
    if (hasTarget && !hasRel) kept.push('rel="noopener noreferrer"');
  }

  return kept.length > 0 ? ` ${kept.join(' ')}` : '';
}

function dropBlockedElements(html: string): string {
  let output = html;
  for (const tag of DROP_WITH_CONTENT) {
    output = output.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
    output = output.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '');
  }
  return output.replace(/<!--[\s\S]*?-->/g, '');
}

/** Keeps allowlisted tags and safe attributes, drops everything else. */
export function sanitizeRichText(input: unknown): string {
  if (input === null || input === undefined) return '';
  const html = dropBlockedElements(String(input));

  const cleaned = html.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g,
    (match, closing: string, rawName: string, rawAttrs: string) => {
      const tag = rawName.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        // Unknown tag: remove the markup, keep the text between the tags.
        return '';
      }
      if (closing) {
        return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
      }
      const selfClosing = /\/\s*$/.test(match) || VOID_TAGS.has(tag);
      return `<${tag}${serializeAttributes(tag, rawAttrs)}${selfClosing ? ' /' : ''}>`;
    }
  );

  // Any `<` that survived cannot start a tag, so neutralize it instead of letting it reach HTML.
  return cleaned.replace(/<(?!\/?[a-zA-Z])/g, '&lt;');
}

/** Removes markup entirely. Use for fields that are rendered as text only. */
export function sanitizePlainText(input: unknown): string {
  if (input === null || input === undefined) return '';
  const stripped = dropBlockedElements(String(input))
    .replace(/<\/?[a-zA-Z][a-zA-Z0-9-]*[^>]*>/g, '')
    // Control characters that some parsers treat as tag delimiters.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  return stripped.trim();
}

export type SanitizeMode = 'plain' | 'rich';

/** Recursively sanitizes every string value of a JSON payload. */
export function sanitizeValue<T>(value: T, mode: SanitizeMode = 'plain'): T {
  if (typeof value === 'string') {
    return (mode === 'rich' ? sanitizeRichText(value) : sanitizePlainText(value)) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeValue(entry, mode)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      output[key] = sanitizeValue(entry, mode);
    }
    return output as unknown as T;
  }
  return value;
}

export interface SanitizationOptions {
  /** Field names that may contain admin-authored HTML. Everything else is treated as plain text. */
  richTextFields?: string[];
}

/**
 * Exposes a sanitized copy of a JSON request body as `sanitizedBody`.
 *
 * The original request stream is left untouched (the body is read from a clone), so handlers keep
 * using `c.req.json()`. Enforcement lives at the write boundary through `sanitizePlainText` and
 * `sanitizeRichText`; this middleware is the shared, testable entry point for that behaviour.
 */
export function sanitizationMiddleware(options: SanitizationOptions = {}) {
  const richTextFields = new Set(options.richTextFields ?? []);

  return async function sanitizeInput(c: Context, next: Next) {
    const method = c.req.method;
    const isJson = c.req.header('Content-Type')?.includes('application/json') ?? false;

    if (isJson && method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      try {
        const body = await c.req.raw.clone().json();
        if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
          const sanitized: Record<string, unknown> = {};
          for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
            sanitized[key] = sanitizeValue(value, richTextFields.has(key) ? 'rich' : 'plain');
          }
          c.set('sanitizedBody', sanitized);
        } else {
          c.set('sanitizedBody', sanitizeValue(body));
        }
      } catch {
        // Invalid JSON is rejected by the route parser. Nothing to sanitize here.
      }
    }

    await next();
  };
}
