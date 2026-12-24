export type InlineToken =
  | { type: 'text'; text: string }
  | { type: 'strong'; text: string }
  | { type: 'em'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; label: string; href: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 2 | 3; tokens: InlineToken[] }
  | { type: 'paragraph'; tokens: InlineToken[] }
  | { type: 'ul'; items: InlineToken[][] }
  | { type: 'ol'; items: InlineToken[][] };

/**
 * Strips whitespace & ASCII control chars before validating URL scheme.
 * Allows ONLY `https:`, `http:`, and `mailto:`. Rejects javascript:, data:, vbscript:, //, etc.
 */
export function sanitizeMarkdownHref(raw: string): string | null {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('//')) return null;

  // Strip control chars and whitespace to prevent obfuscated schemes like "java\tscript:"
  const normalized = trimmed.replace(/[\u0000-\u0020\u007f]+/g, '');
  if (normalized.startsWith('//')) return null;

  const lower = normalized.toLowerCase();
  if (lower.startsWith('mailto:')) {
    return /^mailto:[^@\s]+@[^@\s]+$/i.test(normalized) ? normalized : null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Parses inline markdown strictly into typed React-safe tokens.
 * Raw HTML is NEVER interpreted — it stays escaped literal text.
 * Nested links are flattened/rejected so nested <a> elements can never be produced.
 */
export function parseInlineMarkdown(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let i = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const last = tokens[tokens.length - 1];
    if (last && last.type === 'text') {
      last.text += chunk;
    } else {
      tokens.push({ type: 'text', text: chunk });
    }
  };

  while (i < input.length) {
    // Inline code `...`
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end > i + 1) {
        tokens.push({ type: 'code', text: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Bold **...**
    if (input.startsWith('**', i)) {
      const end = input.indexOf('**', i + 2);
      if (end > i + 2) {
        tokens.push({ type: 'strong', text: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }

    // Italic *...*
    if (input[i] === '*' && input[i + 1] !== '*') {
      const end = input.indexOf('*', i + 1);
      if (end > i + 1) {
        tokens.push({ type: 'em', text: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Link [label](url) — disallow nested brackets inside label to prevent nested <a>
    if (input[i] === '[') {
      const closeBracket = input.indexOf(']', i + 1);
      if (closeBracket > i + 1 && input[closeBracket + 1] === '(') {
        const label = input.slice(i + 1, closeBracket);
        // If label contains '[' (e.g. nested link attempt), treat leading '[' as plain text
        if (!label.includes('[') && !label.includes(']')) {
          const closeParen = input.indexOf(')', closeBracket + 2);
          if (closeParen > closeBracket + 2) {
            const rawUrl = input.slice(closeBracket + 2, closeParen);
            const safeHref = sanitizeMarkdownHref(rawUrl);
            if (safeHref) {
              tokens.push({ type: 'link', label, href: safeHref });
            } else {
              pushText(label);
            }
            i = closeParen + 1;
            continue;
          }
        }
      }
    }

    pushText(input[i]);
    i += 1;
  }

  return tokens;
}

export function parseSafeMarkdown(markdown: string): MarkdownBlock[] {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level: 2 | 3 = headingMatch[1].length <= 2 ? 2 : 3;
      blocks.push({ type: 'heading', level, tokens: parseInlineMarkdown(headingMatch[2].trim()) });
      i += 1;
      continue;
    }

    // Unordered list (- or * )
    if (/^[-*]\s+/.test(line)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(parseInlineMarkdown(lines[i].trim().replace(/^[-*]\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list (1. )
    if (/^\d+\.\s+/.test(line)) {
      const items: InlineToken[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (collect consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', tokens: parseInlineMarkdown(paraLines.join(' ')) });
  }

  return blocks;
}
