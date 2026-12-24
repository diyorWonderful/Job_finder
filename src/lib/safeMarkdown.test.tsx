import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SafeMarkdown } from '../pages/jobs/SafeMarkdown';
import { sanitizeMarkdownHref } from './safeMarkdown';

describe('safeMarkdown XSS & rendering', () => {
  it('blocks dangerous URL schemes and obfuscations', () => {
    expect(sanitizeMarkdownHref('javascript:alert(1)')).toBeNull();
    expect(sanitizeMarkdownHref('JaVaScRiPt:alert(1)')).toBeNull();
    expect(sanitizeMarkdownHref('java\tscript:alert(1)')).toBeNull();
    expect(sanitizeMarkdownHref('java\nscript:alert(1)')).toBeNull();
    expect(sanitizeMarkdownHref('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeMarkdownHref('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeMarkdownHref('//evil.example/x')).toBeNull();
    expect(sanitizeMarkdownHref('https://example.com/guide')).toBe('https://example.com/guide');
    expect(sanitizeMarkdownHref('http://example.com/page')).toBe('http://example.com/page');
    expect(sanitizeMarkdownHref('mailto:test@example.com')).toBe('mailto:test@example.com');
  });

  it('escapes raw HTML tags instead of rendering them', () => {
    const payload = [
      '<script>alert("xss")</script>',
      '<img src=x onerror=alert(1)>',
      '<svg onload=alert(2)></svg>',
      '[bad](javascript:alert(3))',
      '[nested [inner](https://a.example)](https://b.example)',
    ].join('\n\n');

    const html = renderToStaticMarkup(<SafeMarkdown content={payload} />);
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img ');
    expect(html).not.toContain('<svg ');
    expect(html).not.toMatch(/<[^>]*\sonerror=/i);
    expect(html).not.toMatch(/<[^>]*\sonload=/i);
    expect(html).not.toMatch(/href="[^"]*javascript:/i);
    // Ensure no nested <a> tags
    expect(html).not.toMatch(/<a[^>]*>[^<]*<a /);
    // Ensure raw script & img text appear strictly escaped
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('renders safe headings, bold, code, lists, and external links cleanly', () => {
    const md = [
      '## О задаче',
      'Нужно **проверить** `layout` и [документацию](https://example.com/docs).',
      '- Пункт один',
      '- Пункт два',
      '1. Шаг первый',
    ].join('\n');

    const html = renderToStaticMarkup(<SafeMarkdown content={md} />);
    expect(html).toContain('<h3');
    expect(html).toContain('<strong');
    expect(html).toContain('<code');
    expect(html).toContain('<ul');
    expect(html).toContain('<ol');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
