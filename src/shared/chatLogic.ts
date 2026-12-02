import type {
  ChatFolder,
  ChatMessage,
  ChatRoom,
  ChatType,
  MessagePoll,
  PrivacyLevel,
  UserProfile,
} from './types';

export function getChatDisplayMeta(
  chat: ChatRoom,
  users: UserProfile[],
  currentUserId: string
): {
  title: string;
  avatarUrl?: string;
  accentColor: string;
  peerUser?: UserProfile;
} {
  if (chat.type === 'saved') {
    return {
      title: 'Избранное',
      accentColor: '#2AABEE',
    };
  }
  if (chat.type === 'direct') {
    const peerId = chat.memberIds.find((id) => id !== currentUserId) ?? chat.memberIds[0];
    const peer = users.find((u) => u.id === peerId);
    if (peer) {
      return {
        title: peer.name,
        avatarUrl: peer.avatarUrl,
        accentColor: peer.accentColor,
        peerUser: peer,
      };
    }
  }
  return {
    title: chat.title,
    avatarUrl: chat.avatarUrl,
    accentColor: chat.accentColor,
  };
}

export function getLastMessage(
  messagesByChat: Record<string, ChatMessage[]>,
  chatId: string
): ChatMessage | undefined {
  const list = messagesByChat[chatId];
  if (!list || list.length === 0) return undefined;
  return list[list.length - 1];
}

export function filterAndSortChats(
  chats: ChatRoom[],
  messagesByChat: Record<string, ChatMessage[]>,
  users: UserProfile[],
  currentUserId: string,
  folder: ChatFolder,
  query: string
): ChatRoom[] {
  const normalized = query.trim().toLowerCase();

  const filtered = chats.filter((chat) => {
    if (chat.type === 'saved' && !chat.memberIds.includes(currentUserId)) {
      return false;
    }
    if (chat.type === 'direct' && !chat.memberIds.includes(currentUserId)) {
      return false;
    }

    const unread = chat.unreadBy[currentUserId] ?? 0;
    if (folder === 'personal' && chat.type !== 'direct' && chat.type !== 'saved') {
      return false;
    }
    if (folder === 'groups' && chat.type !== 'group') {
      return false;
    }
    if (folder === 'channels' && chat.type !== 'channel') {
      return false;
    }
    if (folder === 'unread' && unread === 0) {
      return false;
    }

    if (!normalized) return true;

    const meta = getChatDisplayMeta(chat, users, currentUserId);
    if (meta.title.toLowerCase().includes(normalized)) return true;
    if (chat.username?.toLowerCase().includes(normalized)) return true;
    if (meta.peerUser?.username.toLowerCase().includes(normalized)) return true;

    const msgs = messagesByChat[chat.id] ?? [];
    return msgs.some((m) => m.text.toLowerCase().includes(normalized));
  });

  return [...filtered].sort((a, b) => {
    const aPinned = a.pinnedBy.includes(currentUserId) ? 1 : 0;
    const bPinned = b.pinnedBy.includes(currentUserId) ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;

    const aLast = getLastMessage(messagesByChat, a.id)?.createdAt ?? 0;
    const bLast = getLastMessage(messagesByChat, b.id)?.createdAt ?? 0;
    return bLast - aLast;
  });
}

export function computeFolderUnreadCounts(
  chats: ChatRoom[],
  currentUserId: string
): Record<ChatFolder, number> {
  const counts: Record<ChatFolder, number> = {
    all: 0,
    personal: 0,
    groups: 0,
    channels: 0,
    unread: 0,
  };

  for (const chat of chats) {
    if (
      (chat.type === 'saved' || chat.type === 'direct') &&
      !chat.memberIds.includes(currentUserId)
    ) {
      continue;
    }
    const unread = chat.unreadBy[currentUserId] ?? 0;
    if (unread > 0) {
      counts.all += unread;
      counts.unread += 1;
      if (chat.type === 'direct' || chat.type === 'saved') counts.personal += unread;
      if (chat.type === 'group') counts.groups += unread;
      if (chat.type === 'channel') counts.channels += unread;
    }
  }
  return counts;
}

export interface DateGroupedMessageItem {
  kind: 'date' | 'message';
  id: string;
  dateLabel?: string;
  message?: ChatMessage;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
}

export function formatRussianDayLabel(timestamp: number, now = Date.now()): string {
  const d = new Date(timestamp);
  const today = new Date(now);
  const startOfDay = (dt: Date) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((startOfDay(today) - startOfDay(d)) / 86_400_000);

  if (diffDays === 0) return 'Сегодня';
  if (diffDays === 1) return 'Вчера';
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

export function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatChatListTime(timestamp: number, now = Date.now()): string {
  const d = new Date(timestamp);
  const today = new Date(now);
  const startOfDay = (dt: Date) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((startOfDay(today) - startOfDay(d)) / 86_400_000);
  if (diffDays === 0) return formatMessageTime(timestamp);
  if (diffDays === 1) return 'Вчера';
  if (diffDays < 7) {
    return d.toLocaleDateString('ru-RU', { weekday: 'short' });
  }
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
}

export function groupMessagesForTimeline(
  messages: ChatMessage[],
  now = Date.now()
): DateGroupedMessageItem[] {
  const result: DateGroupedMessageItem[] = [];
  let lastDayKey = '';

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const d = new Date(msg.createdAt);
    const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

    if (dayKey !== lastDayKey) {
      result.push({
        kind: 'date',
        id: `date-${dayKey}`,
        dateLabel: formatRussianDayLabel(msg.createdAt, now),
      });
      lastDayKey = dayKey;
    }

    const prev = i > 0 ? messages[i - 1] : undefined;
    const next = i < messages.length - 1 ? messages[i + 1] : undefined;

    const sameDayAsPrev =
      prev !== undefined &&
      new Date(prev.createdAt).toDateString() === d.toDateString();
    const sameDayAsNext =
      next !== undefined &&
      new Date(next.createdAt).toDateString() === d.toDateString();

    const closeInTimePrev = prev !== undefined && msg.createdAt - prev.createdAt < 5 * 60_000;
    const closeInTimeNext = next !== undefined && next.createdAt - msg.createdAt < 5 * 60_000;

    const isFirstInGroup = !(sameDayAsPrev && prev?.senderId === msg.senderId && closeInTimePrev);
    const isLastInGroup = !(sameDayAsNext && next?.senderId === msg.senderId && closeInTimeNext);

    result.push({
      kind: 'message',
      id: msg.id,
      message: msg,
      isFirstInGroup,
      isLastInGroup,
    });
  }

  return result;
}

export function toggleReactionOnMessage(
  message: ChatMessage,
  emoji: string,
  userId: string
): ChatMessage {
  const existing = message.reactions.find((r) => r.emoji === emoji);
  let nextReactions = message.reactions.map((r) => ({
    emoji: r.emoji,
    userIds: [...r.userIds],
  }));

  if (!existing) {
    nextReactions.push({ emoji, userIds: [userId] });
  } else if (existing.userIds.includes(userId)) {
    nextReactions = nextReactions
      .map((r) =>
        r.emoji === emoji
          ? { ...r, userIds: r.userIds.filter((id) => id !== userId) }
          : r
      )
      .filter((r) => r.userIds.length > 0);
  } else {
    nextReactions = nextReactions.map((r) =>
      r.emoji === emoji ? { ...r, userIds: [...r.userIds, userId] } : r
    );
  }

  return {
    ...message,
    reactions: nextReactions,
  };
}

export function voteOnPoll(
  poll: MessagePoll,
  optionId: string,
  userId: string
): MessagePoll {
  const target = poll.options.find((o) => o.id === optionId);
  if (!target) return poll;

  const alreadyVotedTarget = target.voterIds.includes(userId);

  const nextOptions = poll.options.map((option) => {
    if (poll.multiple) {
      if (option.id !== optionId) return option;
      return {
        ...option,
        voterIds: alreadyVotedTarget
          ? option.voterIds.filter((id) => id !== userId)
          : [...option.voterIds, userId],
      };
    }

    const withoutUser = option.voterIds.filter((id) => id !== userId);
    if (option.id === optionId && !alreadyVotedTarget) {
      return { ...option, voterIds: [...withoutUser, userId] };
    }
    return { ...option, voterIds: withoutUser };
  });

  return {
    ...poll,
    options: nextOptions,
  };
}

export function upsertMessageIdempotent(
  messages: ChatMessage[],
  incoming: ChatMessage
): ChatMessage[] {
  const exists = messages.some((m) => m.id === incoming.id);
  if (exists) {
    return messages.map((m) => (m.id === incoming.id ? incoming : m));
  }
  return [...messages, incoming];
}

export function validateNewChatInput(input: {
  title: string;
  type: ChatType;
}): { valid: boolean; error?: string } {
  const trimmed = input.title.trim();
  if (trimmed.length < 2) {
    return {
      valid: false,
      error: 'Введите название (минимум 2 символа)',
    };
  }
  if (trimmed.length > 64) {
    return {
      valid: false,
      error: 'Название не должно превышать 64 символа',
    };
  }
  return { valid: true };
}

export function validateEmailInput(email: string): { valid: boolean; error?: string } {
  const clean = email.trim();
  if (!clean) {
    return { valid: false, error: 'Введите электронную почту' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(clean)) {
    return { valid: false, error: 'Введите корректный email (например, name@mail.ru)' };
  }
  return { valid: true };
}

export function isPureEmojiMessage(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  // Match 1 to 3 emoji clusters with optional whitespace
  const stripped = trimmed.replace(/\s+/g, '');
  if (stripped.length > 18) return false;
  // Must contain at least one Extended_Pictographic and no ASCII letters/digits or Cyrillic
  if (/[a-zA-Z0-9а-яА-ЯёЁ]/.test(stripped)) return false;
  try {
    const emojiMatch = stripped.match(/(\p{Extended_Pictographic}|\uFE0F|\u200D)+/gu);
    if (!emojiMatch) return false;
    return emojiMatch.join('') === stripped;
  } catch {
    return false;
  }
}

export function canViewPrivacyField(
  level: PrivacyLevel | undefined,
  targetUserId: string,
  viewerId: string,
  chats: ChatRoom[]
): boolean {
  if (targetUserId === viewerId) return true;
  if (!level || level === 'everyone') return true;
  if (level === 'nobody') return false;
  // 'contacts' -> shares a direct chat
  return chats.some(
    (c) =>
      c.type === 'direct' &&
      c.memberIds.includes(targetUserId) &&
      c.memberIds.includes(viewerId)
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
