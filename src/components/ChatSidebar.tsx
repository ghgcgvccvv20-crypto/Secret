import { useEffect, useState } from 'react';
import {
  BellOff,
  Check,
  CheckCheck,
  Edit3,
  Lock,
  Megaphone,
  Menu,
  Pin,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  canViewPrivacyField,
  computeFolderUnreadCounts,
  filterAndSortChats,
  formatChatListTime,
  getChatDisplayMeta,
  getLastMessage,
} from '../shared/chatLogic';
import type {
  ChatFolder,
  ChatMessage,
  ChatRoom,
  UserProfile,
} from '../shared/types';
import { Avatar } from './Avatar';

interface ChatSidebarProps {
  chats: ChatRoom[];
  messagesByChat: Record<string, ChatMessage[]>;
  users: UserProfile[];
  onlineUserIds: string[];
  typingByChat: Record<string, string[]>;
  currentUserId: string;
  activeChatId: string | null;
  folder: ChatFolder;
  searchQuery: string;
  onSelectChat: (chatId: string) => void;
  onOpenDirectChat: (userId: string) => void;
  onFolderChange: (folder: ChatFolder) => void;
  onSearchChange: (q: string) => void;
  onOpenDrawer: () => void;
  onOpenNewChat: () => void;
}

const FOLDERS: { id: ChatFolder; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'personal', label: 'Личные' },
  { id: 'groups', label: 'Группы' },
  { id: 'channels', label: 'Каналы' },
  { id: 'unread', label: 'Новые' },
];

export function ChatSidebar({
  chats,
  messagesByChat,
  users,
  onlineUserIds,
  typingByChat,
  currentUserId,
  activeChatId,
  folder,
  searchQuery,
  onSelectChat,
  onOpenDirectChat,
  onFolderChange,
  onSearchChange,
  onOpenDrawer,
  onOpenNewChat,
}: ChatSidebarProps) {
  const [globalUsers, setGlobalUsers] = useState<UserProfile[]>([]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setGlobalUsers([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetch(`/api/users/search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((data: { users?: UserProfile[] }) => {
          setGlobalUsers(
            (data.users ?? []).filter((u) => u.id !== currentUserId)
          );
        })
        .catch(() => setGlobalUsers([]));
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, currentUserId]);

  const visibleChats = filterAndSortChats(
    chats,
    messagesByChat,
    users,
    currentUserId,
    folder,
    searchQuery
  );
  const unreadCounts = computeFolderUnreadCounts(chats, currentUserId);

  return (
    <aside
      aria-label="Боковая панель чатов"
      className="flex h-full w-full flex-col border-r border-slate-200/80 bg-white dark:border-[#1E2C3A] dark:bg-[#17212B]"
    >
      {/* Top Search & Action Header */}
      <div className="flex items-center gap-2.5 px-3 pt-3 pb-2">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Открыть главное меню"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#2AABEE] dark:text-slate-300 dark:hover:bg-[#22303F] dark:hover:text-white"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Поиск или @username"
            aria-label="Поиск чатов, сообщений и @username"
            className="h-10 w-full rounded-full border border-transparent bg-slate-100 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2AABEE] focus:bg-white focus:outline-none dark:bg-[#242F3D] dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-[#1E2C3A]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenNewChat}
          aria-label="Создать новый чат"
          title="Новый чат"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2AABEE]/10 text-[#1D93D2] transition-colors hover:bg-[#2AABEE] hover:text-white focus-visible:outline-2 focus-visible:outline-[#2AABEE] dark:bg-[#2AABEE]/15 dark:text-[#4EA4F6] dark:hover:bg-[#2AABEE] dark:hover:text-white"
        >
          <Edit3 className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Folder Tabs */}
      <div
        role="tablist"
        aria-label="Папки чатов"
        className="tg-scroll flex items-center gap-1 overflow-x-auto border-b border-slate-200/80 px-3 pt-1 dark:border-[#1E2C3A]"
      >
        {FOLDERS.map((tab) => {
          const isActive = folder === tab.id;
          const badge = unreadCounts[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onFolderChange(tab.id)}
              className={`relative flex shrink-0 items-center gap-1 px-2 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
                isActive
                  ? 'text-[#1D93D2] dark:text-[#4EA4F6]'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {badge > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive
                      ? 'text-[#1D93D2] dark:text-[#4EA4F6]'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {badge}
                </span>
              )}
              {isActive && (
                <span className="absolute right-2 bottom-0 left-2 h-0.5 rounded-full bg-[#2AABEE]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Chat List + Global Username Search */}
      <nav
        aria-label="Список чатов"
        className="tg-scroll flex-1 overflow-y-auto px-2 py-1.5"
      >
        {visibleChats.length === 0 && globalUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {searchQuery
                ? `По запросу «${searchQuery}» ничего не найдено`
                : 'В этой папке пока нет чатов'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {searchQuery
                ? 'Попробуйте поискать по @username или сбросить фильтр.'
                : 'Создайте новый диалог, группу или переключитесь на все чаты.'}
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="mt-4 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-[#242F3D] dark:text-slate-200 dark:hover:bg-[#2D3B4D]"
              >
                Сбросить поиск
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenNewChat}
                className="mt-4 rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D93D2]"
              >
                Создать чат
              </button>
            )}
          </div>
        ) : (
          <>
            {visibleChats.length > 0 && (
              <ul className="space-y-0.5">
                {visibleChats.map((chat) => {
                  const isSelected = chat.id === activeChatId;
                  const meta = getChatDisplayMeta(chat, users, currentUserId);
                  const lastMsg = getLastMessage(messagesByChat, chat.id);
                  const unread = chat.unreadBy[currentUserId] ?? 0;
                  const isPinned = chat.pinnedBy.includes(currentUserId);
                  const isMuted = chat.mutedBy.includes(currentUserId);

                  const showAvatar =
                    meta.peerUser === undefined ||
                    canViewPrivacyField(
                      meta.peerUser.privacy?.avatar,
                      meta.peerUser.id,
                      currentUserId,
                      chats
                    );
                  const showOnline =
                    meta.peerUser !== undefined &&
                    canViewPrivacyField(
                      meta.peerUser.privacy?.lastSeen,
                      meta.peerUser.id,
                      currentUserId,
                      chats
                    ) &&
                    onlineUserIds.includes(meta.peerUser.id);

                  const typingIds = (typingByChat[chat.id] ?? []).filter(
                    (id) => id !== currentUserId
                  );

                  let previewText = 'Нет сообщений';
                  let previewPrefix = '';
                  if (typingIds.length > 0) {
                    const typer = users.find((u) => u.id === typingIds[0]);
                    previewText =
                      chat.type === 'group' && typer
                        ? `${typer.name.split(' ')[0]} печатает...`
                        : 'печатает...';
                  } else if (lastMsg) {
                    if (lastMsg.senderId === currentUserId && chat.type !== 'saved') {
                      previewPrefix = 'Вы: ';
                    } else if (chat.type === 'group') {
                      const sender = users.find((u) => u.id === lastMsg.senderId);
                      if (sender) previewPrefix = `${sender.name.split(' ')[0]}: `;
                    }
                    if (lastMsg.isEncrypted) {
                      previewText = '🔒 Зашифрованное сообщение';
                    } else if (lastMsg.poll) {
                      previewText = `Опрос: ${lastMsg.poll.question}`;
                    } else if (lastMsg.text) {
                      previewText = lastMsg.text;
                    } else if (lastMsg.attachments && lastMsg.attachments.length > 0) {
                      previewText =
                        lastMsg.attachments[0].kind === 'image'
                          ? 'Фотография'
                          : lastMsg.attachments[0].name;
                    }
                  }

                  const isOwnLast = lastMsg?.senderId === currentUserId;
                  const isReadByOther =
                    lastMsg && lastMsg.readBy.some((id) => id !== currentUserId);

                  return (
                    <li key={chat.id}>
                      <button
                        type="button"
                        onClick={() => onSelectChat(chat.id)}
                        aria-current={isSelected ? 'page' : undefined}
                        className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
                          isSelected
                            ? 'hover:bg-slate-100 dark:hover:bg-[#202B36] md:bg-[#2AABEE] md:text-white md:hover:bg-[#2AABEE] md:dark:bg-[#2AABEE]'
                            : 'hover:bg-slate-100 dark:hover:bg-[#202B36]'
                        }`}
                      >
                        <Avatar
                          name={meta.title}
                          src={showAvatar ? meta.avatarUrl : undefined}
                          accentColor={meta.accentColor}
                          chatType={chat.type}
                          isOnline={showOnline}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              {chat.isEncrypted && (
                                <Lock
                                  aria-label="Секретный чат"
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isSelected
                                      ? 'text-emerald-600 md:text-white'
                                      : 'text-emerald-500'
                                  }`}
                                />
                              )}
                              {chat.type === 'group' && (
                                <Users
                                  aria-hidden="true"
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isSelected
                                      ? 'text-slate-400 md:text-white/90'
                                      : 'text-slate-400 dark:text-slate-400'
                                  }`}
                                />
                              )}
                              {chat.type === 'channel' && (
                                <Megaphone
                                  aria-hidden="true"
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isSelected
                                      ? 'text-slate-400 md:text-white/90'
                                      : 'text-slate-400 dark:text-slate-400'
                                  }`}
                                />
                              )}
                              <span
                                className={`truncate font-display text-[14.5px] font-semibold ${
                                  isSelected
                                    ? 'text-slate-900 dark:text-slate-100 md:text-white'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {meta.title}
                              </span>
                              {isMuted && (
                                <BellOff
                                  aria-label="Уведомления отключены"
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isSelected
                                      ? 'text-slate-400 md:text-white/75'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                />
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              {isOwnLast && chat.type !== 'saved' && (
                                <span
                                  className={
                                    isSelected
                                      ? isReadByOther
                                        ? 'text-[#2AABEE] md:text-white/90'
                                        : 'text-slate-400 md:text-white/90'
                                      : isReadByOther
                                        ? 'text-[#2AABEE]'
                                        : 'text-slate-400'
                                  }
                                >
                                  {isReadByOther ? (
                                    <CheckCheck className="h-3.5 w-3.5" />
                                  ) : (
                                    <Check className="h-3.5 w-3.5" />
                                  )}
                                </span>
                              )}
                              {lastMsg && (
                                <time
                                  className={`font-mono text-[11px] tabular-nums ${
                                    isSelected
                                      ? 'text-slate-400 dark:text-slate-500 md:text-white/85 md:dark:text-white/85'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {formatChatListTime(lastMsg.createdAt)}
                                </time>
                              )}
                            </div>
                          </div>

                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p
                              className={`truncate text-[13px] ${
                                typingIds.length > 0
                                  ? isSelected
                                    ? 'font-medium text-[#1D93D2] dark:text-[#4EA4F6] md:text-white'
                                    : 'font-medium text-[#1D93D2] dark:text-[#4EA4F6]'
                                  : isSelected
                                    ? 'text-slate-500 dark:text-slate-400 md:text-white/90 md:dark:text-white/90'
                                    : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {previewPrefix && (
                                <span
                                  className={
                                    isSelected
                                      ? 'font-medium text-slate-700 dark:text-slate-300 md:text-white'
                                      : 'font-medium text-slate-700 dark:text-slate-300'
                                  }
                                >
                                  {previewPrefix}
                                </span>
                              )}
                              {previewText}
                            </p>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {isPinned && unread === 0 && (
                                <Pin
                                  aria-label="Закреплённый чат"
                                  className={`h-3.5 w-3.5 rotate-45 ${
                                    isSelected
                                      ? 'text-slate-400 dark:text-slate-500 md:text-white/80'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                />
                              )}
                              {unread > 0 && (
                                <span
                                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular-nums ${
                                    isSelected
                                      ? 'bg-[#2AABEE] text-white md:bg-white md:text-[#1D93D2]'
                                      : isMuted
                                        ? 'bg-slate-300 text-slate-700 dark:bg-slate-600 dark:text-slate-200'
                                        : 'bg-[#2AABEE] text-white'
                                  }`}
                                >
                                  {unread}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Global Database Search by @username */}
            {globalUsers.length > 0 && (
              <div className="mt-3 border-t border-slate-200/80 pt-2.5 dark:border-[#1E2C3A]">
                <div className="mb-1.5 px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  Поиск по @username в базе
                </div>
                <ul className="space-y-0.5">
                  {globalUsers.map((user) => (
                    <li key={user.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenDirectChat(user.id);
                          onSearchChange('');
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:hover:bg-[#202B36]"
                      >
                        <Avatar
                          name={user.name}
                          src={user.avatarUrl}
                          accentColor={user.accentColor}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {user.name}
                          </div>
                          <div className="truncate text-xs text-[#1D93D2] dark:text-[#4EA4F6]">
                            {user.username}
                          </div>
                        </div>
                        <UserPlus className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </nav>
    </aside>
  );
}
