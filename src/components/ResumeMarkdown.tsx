import { Children, isValidElement } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';

interface ResumeMarkdownProps {
  markdown: string;
}

function isStandaloneItalic(children: React.ReactNode): boolean {
  const arr = Children.toArray(children).filter(
    (child) => !(typeof child === 'string' && child.trim() === '')
  );
  if (arr.length !== 1) return false;
  const only = arr[0];
  return isValidElement(only) && only.type === 'em';
}

const markdownComponents: Components = {
  h3: ({ children }) => (
    <h3 className="mt-8 border-t border-border/80 pt-7 text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-fg first:mt-0 first:border-t-0 first:pt-0 print:mt-4 print:pt-3 print:text-[10.5pt]">
      {children}
    </h3>
  ),
  p: ({ children }) => {
    if (isStandaloneItalic(children)) {
      return (
        <p className="mt-1 mb-3.5 font-mono text-[12.5px] font-normal tabular-nums text-fg-subtle print:mb-1.5 print:text-[8.5pt] [&_em]:not-italic">
          {children}
        </p>
      );
    }
    return (
      <p className="max-w-[70ch] text-[15px] leading-[1.7] text-fg-muted print:max-w-none print:text-[9.5pt] print:leading-[1.5]">
        {children}
      </p>
    );
  },
  ul: ({ children, node }) => {
    const isNested = Boolean(
      node &&
        'position' in node &&
        node.position?.start?.column &&
        node.position.start.column > 1
    );
    return (
      <ul
        className={
          isNested
            ? 'mt-2.5 ml-5 space-y-2 list-[circle] marker:text-fg-subtle/80 print:mt-1 print:space-y-1'
            : 'mt-2.5 ml-4 space-y-2.5 list-[square] marker:text-fg-subtle/70 print:mt-1.5 print:space-y-1'
        }
      >
        {children}
      </ul>
    );
  },
  ol: ({ children }) => (
    <ol className="mt-2.5 ml-5 space-y-2 list-decimal marker:font-mono marker:text-[12.5px] marker:text-fg-subtle print:mt-1.5 print:space-y-1">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="pl-1.5 text-[14.75px] leading-[1.65] text-fg-muted print:text-[9.5pt] print:leading-[1.48] [&>ul]:mt-2">
      {children}
    </li>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-fg">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-fg-subtle">{children}</em>,
  a: ({ href, children }) => {
    const isExternal =
      typeof href === 'string' &&
      (href.startsWith('http://') || href.startsWith('https://'));
    return (
      <a
        href={href}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
        className="font-medium text-accent underline decoration-accent/40 underline-offset-3 transition-colors hover:text-accent-hover hover:decoration-accent"
      >
        {children}
      </a>
    );
  },
  code: ({ children }) => (
    <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[13px] text-fg">
      {children}
    </code>
  ),
};

export function ResumeMarkdown({ markdown }: ResumeMarkdownProps) {
  return (
    <div className="resume-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
