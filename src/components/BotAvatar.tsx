import { useState } from 'react';

const EMBLEM_SRC = '/src/assets/images/ustabot_emblem_1798456643757.jpg';

interface BotAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BotAvatarProps['size']>, string> = {
  sm: 'w-7 h-7 rounded-lg',
  md: 'w-8 h-8 rounded-lg',
  lg: 'w-14 h-14 rounded-2xl',
};

export function BotAvatar({ size = 'sm', className = '' }: BotAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} bg-[#142F33] text-[#E9E1CF] flex items-center justify-center shrink-0 select-none ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="w-[68%] h-[68%]" fill="none">
          <rect
            x="7"
            y="7"
            width="18"
            height="18"
            stroke="currentColor"
            strokeWidth="2"
          />
          <rect
            x="7"
            y="7"
            width="18"
            height="18"
            stroke="#16A085"
            strokeWidth="2"
            transform="rotate(45 16 16)"
          />
          <circle cx="16" cy="16" r="3" fill="currentColor" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={EMBLEM_SRC}
      alt="UstaBot belgisi"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} object-cover shrink-0 select-none ${className}`}
    />
  );
}
