import { useState } from 'react';
import { Bookmark, Megaphone, Users } from 'lucide-react';
import { getInitials } from '../shared/chatLogic';
import type { ChatType } from '../shared/types';

interface AvatarProps {
  name: string;
  src?: string;
  accentColor: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  chatType?: ChatType;
  isOnline?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

export function Avatar({
  name,
  src,
  accentColor,
  size = 'md',
  chatType,
  isOnline,
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass = SIZE_CLASSES[size];

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      {chatType === 'saved' ? (
        <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#2AABEE] to-[#1D84C7] text-white shadow-xs">
          <Bookmark className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} fill="currentColor" />
        </div>
      ) : src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full rounded-full object-cover bg-slate-200 dark:bg-slate-700"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-full font-display font-semibold text-white select-none"
          style={{ backgroundColor: accentColor }}
        >
          {chatType === 'group' ? (
            <Users className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
          ) : chatType === 'channel' ? (
            <Megaphone className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
          ) : (
            getInitials(name)
          )}
        </div>
      )}

      {isOnline && chatType !== 'saved' && chatType !== 'group' && chatType !== 'channel' && (
        <span
          aria-label="В сети"
          className="absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[#17212B]"
        />
      )}
    </div>
  );
}
