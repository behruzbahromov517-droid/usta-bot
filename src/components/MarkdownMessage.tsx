import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  };

  return (
    <div className="my-3.5 rounded-xl overflow-hidden border border-[#232C36] bg-[#131920] text-[#E6EDF3]">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#1A222B] border-b border-[#25303B]">
        <span className="font-mono text-[11px] font-medium tracking-wide text-[#9AA9B8] lowercase">
          {language || 'kod'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#C2CEDB] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B89B] rounded px-1.5 py-0.5"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Nusxa olindi</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Nusxalash</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto scrollbar-thin">
        <pre className="p-4 text-[13px] leading-[1.6] font-mono">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

interface MarkdownMessageProps {
  content: string;
  isStreaming?: boolean;
}

export function MarkdownMessage({ content, isStreaming }: MarkdownMessageProps) {
  return (
    <div className="text-[15px] leading-[1.68] text-[#1A232C] dark:text-[#E6ECF0] break-words max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }: { children?: ReactNode }) => (
            <h1 className="text-xl font-bold tracking-tight mt-5 mb-2.5 text-[#0F1720] dark:text-white first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }: { children?: ReactNode }) => (
            <h2 className="text-lg font-semibold tracking-tight mt-5 mb-2 text-[#0F1720] dark:text-white first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }: { children?: ReactNode }) => (
            <h3 className="text-[16px] font-semibold mt-4 mb-1.5 text-[#0F1720] dark:text-white first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }: { children?: ReactNode }) => (
            <p className="mb-3 last:mb-0">{children}</p>
          ),
          ul: ({ children }: { children?: ReactNode }) => (
            <ul className="list-disc pl-5 mb-3 space-y-1.5 marker:text-[#0D7A67] dark:marker:text-[#14B89B]">
              {children}
            </ul>
          ),
          ol: ({ children }: { children?: ReactNode }) => (
            <ol className="list-decimal pl-5 mb-3 space-y-1.5 marker:text-[#0D7A67] dark:marker:text-[#14B89B] marker:font-medium">
              {children}
            </ol>
          ),
          li: ({ children }: { children?: ReactNode }) => (
            <li className="pl-0.5">{children}</li>
          ),
          blockquote: ({ children }: { children?: ReactNode }) => (
            <blockquote className="my-3 px-4 py-2.5 rounded-lg border border-[#DCE3E8] dark:border-[#27313C] bg-[#F1F4F6] dark:bg-[#171E26] text-[#334150] dark:text-[#C8D3DC]">
              {children}
            </blockquote>
          ),
          a: ({ href, children }: { href?: string; children?: ReactNode }) => {
            const safeHref =
              href && (href.startsWith('http://') || href.startsWith('https://'))
                ? href
                : undefined;
            return safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0D7A67] dark:text-[#2DD4B8] underline underline-offset-2 decoration-[#0D7A67]/40 hover:decoration-[#0D7A67] transition-colors"
              >
                {children}
              </a>
            ) : (
              <span>{children}</span>
            );
          },
          hr: () => (
            <hr className="my-4 border-t border-[#E2E7EC] dark:border-[#25303B]" />
          ),
          strong: ({ children }: { children?: ReactNode }) => (
            <strong className="font-semibold text-[#0F1720] dark:text-white">
              {children}
            </strong>
          ),
          table: ({ children }: { children?: ReactNode }) => (
            <div className="my-3.5 overflow-x-auto scrollbar-thin rounded-lg border border-[#DDE3E8] dark:border-[#26313D]">
              <table className="w-full text-sm border-collapse text-left tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }: { children?: ReactNode }) => (
            <thead className="bg-[#F2F5F7] dark:bg-[#182029] text-[#111820] dark:text-[#EEF2F5]">
              {children}
            </thead>
          ),
          th: ({ children }: { children?: ReactNode }) => (
            <th className="px-3.5 py-2.5 font-semibold border-b border-[#DDE3E8] dark:border-[#26313D] whitespace-nowrap">
              {children}
            </th>
          ),
          td: ({ children }: { children?: ReactNode }) => (
            <td className="px-3.5 py-2.5 border-b border-[#E7ECF0] dark:border-[#1E2731] align-top">
              {children}
            </td>
          ),
          pre: ({ children }: { children?: ReactNode }) => <>{children}</>,
          code: ({ className, children }: { className?: string; children?: ReactNode }) => {
            const match = /language-([\w-+#.]+)/.exec(className || '');
            const raw = String(children ?? '').replace(/\n$/, '');
            const isBlock = Boolean(match) || raw.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1] ?? ''} code={raw} />;
            }

            return (
              <code className="font-mono text-[0.875em] px-1.5 py-0.5 rounded-md bg-[#EBF0F2] dark:bg-[#1D2630] text-[#0B5E50] dark:text-[#5EEAD4]">
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && <span className="streaming-cursor" aria-hidden="true" />}
    </div>
  );
}
