import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-[#0F172A]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="rounded bg-[#EEF2F0] px-1.5 py-0.5 font-mono text-[0.9em] text-[#064E3B]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function RichText({ content, className = '' }: { content: string; className?: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (keyBase: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ul') {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="my-2.5 ml-5 list-disc space-y-1.5 text-[15px] leading-relaxed text-[#334155]">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
    } else {
      blocks.push(
        <ol key={`ol-${keyBase}`} className="my-2.5 ml-5 list-decimal space-y-1.5 text-[15px] leading-relaxed text-[#334155]">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(index);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(index);
      blocks.push(
        <h4 key={index} className="mt-4 mb-1.5 font-display text-[15px] font-semibold text-[#0F172A]">
          {renderInline(line.slice(4))}
        </h4>,
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(index);
      blocks.push(
        <h3 key={index} className="mt-4 mb-2 font-display text-base font-semibold text-[#0F172A]">
          {renderInline(line.slice(3))}
        </h3>,
      );
      return;
    }
    if (line.startsWith('# ')) {
      flushList(index);
      blocks.push(
        <h3 key={index} className="mt-4 mb-2 font-display text-lg font-semibold text-[#0F172A]">
          {renderInline(line.slice(2))}
        </h3>,
      );
      return;
    }

    const bulletMatch = /^[-*•]\s+(.*)$/.exec(line);
    if (bulletMatch) {
      if (listType === 'ol') flushList(index);
      listType = 'ul';
      listItems.push(bulletMatch[1]);
      return;
    }

    const numMatch = /^\d+\.\s+(.*)$/.exec(line);
    if (numMatch) {
      if (listType === 'ul') flushList(index);
      listType = 'ol';
      listItems.push(numMatch[1]);
      return;
    }

    flushList(index);
    blocks.push(
      <p key={index} className="my-2 text-[15px] leading-relaxed text-[#334155]">
        {renderInline(line)}
      </p>,
    );
  });

  flushList(lines.length);

  return <div className={`space-y-0.5 ${className}`}>{blocks}</div>;
}
