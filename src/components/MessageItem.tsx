import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Volume2,
  Square,
  AlertCircle,
} from 'lucide-react';
import type { ChatMessage, MessageAttachment } from '../shared/types';
import { BotAvatar } from './BotAvatar';
import { MarkdownMessage } from './MarkdownMessage';

interface MessageItemProps {
  message: ChatMessage;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  isSpeaking?: boolean;
  onRegenerate?: () => void;
  onToggleSpeak?: (message: ChatMessage) => void;
  onPreviewImage?: (attachment: MessageAttachment) => void;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('uz-UZ', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function MessageItem({
  message,
  isStreaming = false,
  isLastAssistant = false,
  isSpeaking = false,
  onRegenerate,
  onToggleSpeak,
  onPreviewImage,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!message.text) return;
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures.
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[74%] flex flex-col items-end gap-2">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att) => {
                const src =
                  att.previewUrl ||
                  (att.data ? `data:${att.mimeType};base64,${att.data}` : '');
                if (!src) {
                  return (
                    <div
                      key={att.id}
                      className="px-3 py-2 rounded-lg text-xs text-[#596875] dark:text-[#98A6B3] bg-[#EBEEF1] dark:bg-[#1B242D]"
                    >
                      {att.name}
                    </div>
                  );
                }
                return (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => onPreviewImage?.(att)}
                    className="group relative overflow-hidden rounded-xl border border-[#DCE3E8] dark:border-[#26313D] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
                    aria-label={`${att.name} rasmini kattalashtirish`}
                  >
                    <img
                      src={src}
                      alt={att.name}
                      className="h-28 w-28 sm:h-32 sm:w-32 object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </button>
                );
              })}
            </div>
          )}

          {message.text && (
            <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[#EBF0F3] dark:bg-[#1C2530] text-[#111820] dark:text-[#F0F4F7] text-[15px] leading-[1.6] whitespace-pre-wrap break-words">
              {message.text}
            </div>
          )}

          <span className="text-[11px] text-[#6B7A88] dark:text-[#7D8C9B] tabular-nums pr-1">
            {formatTime(message.createdAt)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 sm:gap-3.5 group">
      <div className="pt-0.5 shrink-0">
        <BotAvatar size="sm" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[13px] font-semibold text-[#111820] dark:text-[#F0F4F7]">
            UstaBot
          </span>
          <span className="text-[11px] text-[#6B7A88] dark:text-[#7D8C9B] tabular-nums">
            {formatTime(message.createdAt)}
          </span>
          {message.usedWebSearch && (
            <>
              <span aria-hidden="true" className="text-[#B5C0C9] dark:text-[#3A4652] text-[11px]">
                ·
              </span>
              <span className="text-[11px] text-[#5B6B79] dark:text-[#8E9EAD]">
                Veb-qidiruv bilan
              </span>
            </>
          )}
        </div>

        {message.text ? (
          <MarkdownMessage content={message.text} isStreaming={isStreaming} />
        ) : isStreaming ? (
          <div className="flex items-center gap-2 py-1 text-[14px] text-[#5E6D7B] dark:text-[#8D9DAB]">
            <span>Javob tayyorlanmoqda</span>
            <span className="streaming-cursor" aria-hidden="true" />
          </div>
        ) : null}

        {message.error && (
          <div className="mt-2.5 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#E5B8B8] dark:border-[#5D2A2A] bg-[#FDF3F3] dark:bg-[#2A1617] text-[#8F2424] dark:text-[#F5B4B4] text-[13.5px]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p>{message.error}</p>
              {isLastAssistant && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Qayta urinib ko‘rish</span>
                </button>
              )}
            </div>
          </div>
        )}

        {message.sources && message.sources.length > 0 && (
          <div className="mt-3.5 pt-3 border-t border-[#E4E9EE] dark:border-[#222C36]">
            <p className="text-[12px] font-medium text-[#5B6B79] dark:text-[#8E9EAD] mb-2">
              Manbalar
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {message.sources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12.5px] text-[#0D7A67] dark:text-[#2DD4B8] hover:underline underline-offset-2 max-w-[280px]"
                >
                  <span className="truncate">{src.title || getDomain(src.url)}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-75" />
                </a>
              ))}
            </div>
          </div>
        )}

        {!isStreaming && message.text && (
          <div className="mt-2 flex items-center gap-1 opacity-100 sm:opacity-75 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] font-medium text-[#5C6B79] dark:text-[#8E9EAD] hover:text-[#111820] dark:hover:text-white hover:bg-[#EBEEF1] dark:hover:bg-[#1B242D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Javobni nusxalash"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D7A67] dark:text-[#2DD4B8]" />
                  <span>Nusxa olindi</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Nusxalash</span>
                </>
              )}
            </button>

            {onToggleSpeak && (
              <button
                type="button"
                onClick={() => onToggleSpeak(message)}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] font-medium text-[#5C6B79] dark:text-[#8E9EAD] hover:text-[#111820] dark:hover:text-white hover:bg-[#EBEEF1] dark:hover:bg-[#1B242D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-label={isSpeaking ? "O'qishni to'xtatish" : "Ovozli o'qib berish"}
              >
                {isSpeaking ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current text-[#0D7A67] dark:text-[#2DD4B8]" />
                    <span>To‘xtatish</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Tinglash</span>
                  </>
                )}
              </button>
            )}

            {isLastAssistant && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[12px] font-medium text-[#5C6B79] dark:text-[#8E9EAD] hover:text-[#111820] dark:hover:text-white hover:bg-[#EBEEF1] dark:hover:bg-[#1B242D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                aria-label="Qayta javob olish"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Qayta</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
