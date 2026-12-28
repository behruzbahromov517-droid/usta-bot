import { ArrowUpRight } from 'lucide-react';
import { BOT_MODES, getModeById } from '../shared/modes';
import type { BotModeId } from '../shared/types';
import { BotAvatar } from './BotAvatar';

interface EmptyStateProps {
  modeId: BotModeId;
  onSelectMode: (modeId: BotModeId) => void;
  onPickPrompt: (prompt: string) => void;
}

export function EmptyState({
  modeId,
  onSelectMode,
  onPickPrompt,
}: EmptyStateProps) {
  const activeMode = getModeById(modeId);

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-12 flex flex-col items-center">
      <BotAvatar size="lg" className="mb-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10" />

      <h1
        className="text-[clamp(1.65rem,3vw,2.25rem)] font-bold tracking-tight text-center text-[#0F1720] dark:text-[#F2F6F8] leading-[1.2] mb-2.5 max-w-xl"
        style={{ textWrap: 'balance' }}
      >
        Bugun sizga qanday yordam beraman?
      </h1>

      <p className="text-[14.5px] sm:text-[15px] text-[#5B6B79] dark:text-[#96A5B3] text-center max-w-lg mb-7 leading-relaxed">
        {activeMode.summary}
      </p>

      <div
        role="tablist"
        aria-label="Bot rejimi"
        className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-[#ECEFF2] dark:bg-[#171F27] border border-[#DFE5EA] dark:border-[#242F3A] mb-7"
      >
        {BOT_MODES.map((mode) => {
          const isActive = mode.id === modeId;
          return (
            <button
              key={mode.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectMode(mode.id)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67] ${
                isActive
                  ? 'bg-white dark:bg-[#232E3A] text-[#0D7A67] dark:text-[#2DD4B8] shadow-xs'
                  : 'text-[#556472] dark:text-[#93A3B2] hover:text-[#111820] dark:hover:text-white'
              }`}
            >
              {mode.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
        {activeMode.starters.map((starter) => (
          <button
            key={starter.title}
            type="button"
            onClick={() => onPickPrompt(starter.prompt)}
            className="group text-left p-4 rounded-xl bg-white dark:bg-[#151C24] border border-[#E2E7EC] dark:border-[#242F3A] hover:border-[#0D7A67]/60 dark:hover:border-[#14B89B]/60 transition-colors duration-150 flex flex-col justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7A67]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[14px] font-semibold text-[#111820] dark:text-[#EEF2F5]">
                {starter.title}
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0 text-[#8694A2] group-hover:text-[#0D7A67] dark:group-hover:text-[#2DD4B8] transition-colors" />
            </div>
            <p className="text-[13px] leading-[1.5] text-[#5B6B79] dark:text-[#92A1B0] line-clamp-2">
              {starter.prompt}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
