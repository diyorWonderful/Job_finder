import React from 'react';
import { parseSafeMarkdown, type InlineToken } from '../../lib/safeMarkdown';

function renderInline(tokens: InlineToken[], keyPrefix: string): React.ReactNode[] {
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case 'strong':
        return (
          <strong key={key} className="font-bold text-[var(--text-primary)]">
            {tok.text}
          </strong>
        );
      case 'em':
        return (
          <em key={key} className="italic">
            {tok.text}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            className="px-1.5 py-0.5 rounded bg-[var(--bg-page)]/90 border border-[var(--border-subtle)] text-[0.9em] font-mono text-[#17BEFF]"
          >
            {tok.text}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={tok.href}
            target={tok.href.startsWith('mailto:') ? undefined : '_blank'}
            rel={tok.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
            className="text-[#17BEFF] font-semibold underline decoration-[#17BEFF]/50 hover:decoration-[#17BEFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF] rounded"
          >
            {tok.label}
          </a>
        );
      default:
        return <React.Fragment key={key}>{tok.text}</React.Fragment>;
    }
  });
}

export const SafeMarkdown: React.FC<{ content: string }> = ({ content }) => {
  const blocks = parseSafeMarkdown(content);

  return (
    <div className="space-y-3 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
      {blocks.map((block, bIdx) => {
        const key = `md-${bIdx}`;
        if (block.type === 'heading') {
          const HeadingTag = block.level === 2 ? 'h3' : 'h4';
          return (
            <HeadingTag
              key={key}
              className="pt-2 text-base sm:text-lg font-extrabold text-[var(--text-primary)]"
            >
              {renderInline(block.tokens, key)}
            </HeadingTag>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={key} className="list-disc pl-5 space-y-1.5">
              {block.items.map((tokens, iIdx) => (
                <li key={`${key}-li-${iIdx}`}>{renderInline(tokens, `${key}-li-${iIdx}`)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={key} className="list-decimal pl-5 space-y-1.5">
              {block.items.map((tokens, iIdx) => (
                <li key={`${key}-li-${iIdx}`}>{renderInline(tokens, `${key}-li-${iIdx}`)}</li>
              ))}
            </ol>
          );
        }
        return <p key={key}>{renderInline(block.tokens, key)}</p>;
      })}
    </div>
  );
};

export default SafeMarkdown;
