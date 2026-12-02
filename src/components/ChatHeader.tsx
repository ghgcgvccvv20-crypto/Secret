import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellOff,
  Lock,
  Monitor,
  PanelRight,
  Phone,
  Pin,
  Search,
  Video,
  X,
} from 'lucide-react';
import { canViewPrivacyField, getChatDisplayMeta } from '../shared/chatLogic';
import type { CallKind, ChatMessage, ChatRoom, UserProfile } from '../shared/types';
import { Avatar } from './Avatar';

interface ChatHeaderProps {
  chat: ChatRoom;
  chats: ChatRoom[];
  users: UserProfile[];
  onlineUserIds: string[];
  typingUserIds: string[];
  currentUserId: string;
  pinnedMessage?: ChatMessage;
  showInfoPanel: boolean;
  inChatSearchOpen: boolean;
  inChatSearchQuery: string;
  onBackMobile: () => void;
  onToggleInfoPanel: () => void;
  onToggleInChatSearch: () => void;
  onInChatSearchChange: (q: string) => void;
  onTogglePinChat: () => void;
  onToggleMuteChat: () => void;
  onJumpToMessage: (messageId: string) => void;
  onUnpinMessage: () => void;
  onStartCall: (peerUserId: string, kind: CallKind) => void;
}

export function ChatHeader({
  chat,
  chats,
  users,
  onlineUserIds,
  typingUserIds,
  currentUserId,
  pinnedMessage,
  showInfoPanel,
  inChatSearchOpen,
  inChatSearchQuery,
  onBackMobile,
  onToggleInfoPanel,
  onToggleInChatSearch,
  onInChatSearchChange,
  onTogglePinChat,
  onToggleMuteChat,
  onJumpToMessage,
  onUnpinMessage,
  onStartCall,
}: ChatHeaderProps) {
  const meta = getChatDisplayMeta(chat, users, currentUserId);
  const canSeeOnline =
    meta.peerUser !== undefined &&
    canViewPrivacyField(
      meta.peerUser.privacy?.lastSeen,
      meta.peerUser.id,
      currentUserId,
      chats
    );
  const canSeeAvatar =
    meta.peerUser === undefined ||
    canViewPrivacyField(
      meta.peerUser.privacy?.avatar,
      meta.peerUser.id,
      currentUserId,
      chats
    );
  const canCallPeer =
    meta.peerUser !== undefined &&
    canViewPrivacyField(
      meta.peerUser.privacy?.calls,
      meta.peerUser.id,
      currentUserId,
      chats
    );

  const isPeerOnline =
    meta.peerUser !== undefined &&
    canSeeOnline &&
    onlineUserIds.includes(meta.peerUser.id);
  const activeTypers = typingUserIds.filter((id) => id !== currentUserId);
  const isPinned = chat.pinnedBy.includes(currentUserId);
  const isMuted = chat.mutedBy.includes(currentUserId);

  let subtitle = '';
  let subtitleAccent = false;

  if (activeTypers.length > 0) {
    const typer = users.find((u) => u.id === activeTypers[0]);
    subtitle =
      chat.type === 'group' && typer
        ? `${typer.name.split(' ')[0]} печатает...`
        : 'печатает...';
    subtitleAccent = true;
  } else if (chat.isEncrypted) {
    subtitle = 'сквозное шифрование · AES-256';
    subtitleAccent = true;
  } else if (chat.type === 'saved') {
    subtitle = 'облачное хранилище';
  } else if (chat.type === 'direct') {
    subtitle = !canSeeOnline
      ? 'был(а) недавно'
      : isPeerOnline
        ? 'в сети'
        : 'был(а) недавно';
    subtitleAccent = isPeerOnline;
  } else if (chat.type === 'group') {
    const onlineCount = chat.memberIds.filter((id) =>
      onlineUserIds.includes(id)
    ).length;
    subtitle = `${chat.memberIds.length} участника · ${onlineCount} в сети`;
  } else if (chat.type === 'channel') {
    const subs = chat.subscriberCount ?? chat.memberIds.length;
    subtitle = `${subs.toLocaleString('ru-RU')} подписчиков`;
  }

  return (
    <header className="z-20 shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-[#1E2C3A] dark:bg-[#17212B]/95">
      <div className="flex h-15 items-center justify-between gap-2 px-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <button
            type="button"
            onClick={onBackMobile}
            aria-label="Назад к списку чатов"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-[#22303F]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleInfoPanel}
            aria-label={`Информация о чате ${meta.title}`}
            className="flex min-w-0 items-center gap-3 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-slate-100/80 focus-visible:outline-2 focus-visible:outline-[#2AABEE] dark:hover:bg-[#202B36]"
          >
            <Avatar
              name={meta.title}
              src={canSeeAvatar ? meta.avatarUrl : undefined}
              accentColor={meta.accentColor}
              size="sm"
              chatType={chat.type}
              isOnline={isPeerOnline}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                {chat.isEncrypted && (
                  <Lock
                    aria-label="Сквозное шифрование"
                    className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                  />
                )}
                <h1 className="truncate font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                  {meta.title}
                </h1>
                {chat.verified && (
                  <BadgeCheck
                    aria-label="Подтверждённый канал"
                    className="h-4 w-4 shrink-0 text-[#2AABEE]"
                  />
                )}
              </div>
              <p
                className={`truncate text-xs ${
                  chat.isEncrypted
                    ? 'font-medium text-emerald-600 dark:text-emerald-400'
                    : subtitleAccent
                      ? 'font-medium text-[#1D93D2] dark:text-[#4EA4F6]'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {subtitle}
              </p>
            </div>
          </button>
        </div>

        {/* Actions + Calls */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {chat.type === 'direct' && meta.peerUser && canCallPeer && (
            <>
              <button
                type="button"
                onClick={() => onStartCall(meta.peerUser!.id, 'audio')}
                aria-label="Аудиозвонок"
                title="Позвонить"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#1D93D2] sm:h-10 sm:w-10 dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-[#4EA4F6]"
              >
                <Phone className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onStartCall(meta.peerUser!.id, 'video')}
                aria-label="Видеозвонок"
                title="Видеозвонок HD"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#1D93D2] sm:h-10 sm:w-10 dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-[#4EA4F6]"
              >
                <Video className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => onStartCall(meta.peerUser!.id, 'screen')}
                aria-label="Демонстрация экрана без потерь"
                title="Демонстрация экрана (Zoom HD)"
                className="hidden h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#1D93D2] sm:flex dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-[#4EA4F6]"
              >
                <Monitor className="h-4.5 w-4.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleInChatSearch}
            aria-label="Поиск в чате"
            aria-pressed={inChatSearchOpen}
            title="Поиск в чате"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
              inChatSearchOpen
                ? 'bg-[#2AABEE]/15 text-[#1D93D2] dark:text-[#4EA4F6]'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white'
            }`}
          >
            <Search className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePinChat}
            aria-label={isPinned ? 'Открепить чат' : 'Закрепить чат'}
            aria-pressed={isPinned}
            title={isPinned ? 'Открепить чат' : 'Закрепить чат'}
            className={`hidden h-10 w-10 items-center justify-center rounded-full transition-colors lg:flex focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
              isPinned
                ? 'bg-[#2AABEE]/15 text-[#1D93D2] dark:text-[#4EA4F6]'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white'
            }`}
          >
            <Pin className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={onToggleMuteChat}
            aria-label={isMuted ? 'Включить уведомления' : 'Отключить уведомления'}
            aria-pressed={isMuted}
            title={isMuted ? 'Включить уведомления' : 'Отключить уведомления'}
            className="hidden h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:flex focus-visible:outline-2 focus-visible:outline-[#2AABEE] dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white"
          >
            {isMuted ? (
              <BellOff className="h-4.5 w-4.5 text-amber-500" />
            ) : (
              <Bell className="h-4.5 w-4.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleInfoPanel}
            aria-label={showInfoPanel ? 'Скрыть панель сведений' : 'Показать панель сведений'}
            aria-pressed={showInfoPanel}
            title="Сведения о чате"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-10 sm:w-10 focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
              showInfoPanel
                ? 'bg-[#2AABEE]/15 text-[#1D93D2] dark:text-[#4EA4F6]'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white'
            }`}
          >
            <PanelRight className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Inline Search Bar inside Chat */}
      {inChatSearchOpen && (
        <div className="flex items-center gap-2 border-t border-slate-200/70 bg-slate-50/80 px-4 py-2 dark:border-[#1E2C3A] dark:bg-[#131C26]">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            autoFocus
            value={inChatSearchQuery}
            onChange={(e) => onInChatSearchChange(e.target.value)}
            placeholder="Поиск по сообщениям в этом чате..."
            aria-label="Поиск по сообщениям в этом чате"
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => {
              onInChatSearchChange('');
              onToggleInChatSearch();
            }}
            aria-label="Закрыть поиск по чату"
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pinned Message Banner */}
      {pinnedMessage && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 bg-white/90 px-4 py-2 dark:border-[#1E2C3A] dark:bg-[#17212B]/90">
          <button
            type="button"
            onClick={() => onJumpToMessage(pinnedMessage.id)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left hover:opacity-80"
          >
            <span className="h-7 w-0.5 shrink-0 rounded-full bg-[#2AABEE]" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#1D93D2] dark:text-[#4EA4F6]">
                Закреплённое сообщение
              </div>
              <div className="truncate text-xs text-slate-600 dark:text-slate-300">
                {pinnedMessage.text ||
                  (pinnedMessage.poll
                    ? `Опрос: ${pinnedMessage.poll.question}`
                    : 'Вложение')}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onUnpinMessage}
            aria-label="Открепить сообщение"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#22303F] dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </header>
  );
}
