import { useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  FileText,
  Forward,
  Lock,
  Pencil,
  Pin,
  Reply,
  SmilePlus,
  Trash2,
} from 'lucide-react';
import {
  formatFileSize,
  formatMessageTime,
  isPureEmojiMessage,
} from '../shared/chatLogic';
import type {
  ChatMessage,
  ChatType,
  MessageAttachment,
  UserProfile,
} from '../shared/types';
import { Avatar } from './Avatar';

interface MessageBubbleProps {
  message: ChatMessage;
  displayText: string;
  chatType: ChatType;
  sender?: UserProfile;
  isOwn: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  currentUserId: string;
  repliedMessage?: ChatMessage;
  repliedText?: string;
  repliedSender?: UserProfile;
  isHighlighted?: boolean;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (messageId: string) => void;
  onReact: (messageId: string, emoji: string) => void;
  onPin: (messageId: string) => void;
  onForward: (message: ChatMessage) => void;
  onVotePoll: (messageId: string, optionId: string) => void;
  onJumpToMessage: (messageId: string) => void;
  onOpenAttachment: (attachment: MessageAttachment, caption: string) => void;
}

const QUICK_REACTIONS = ['👍', '❤️', '🔥', '👏', '😂', '😮', '🎉', '🙏', '💯'];

export function MessageBubble({
  message,
  displayText,
  chatType,
  sender,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  currentUserId,
  repliedMessage,
  repliedText,
  repliedSender,
  isHighlighted,
  onReply,
  onEdit,
  onDelete,
  onReact,
  onPin,
  onForward,
  onVotePoll,
  onJumpToMessage,
  onOpenAttachment,
}: MessageBubbleProps) {
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [copied, setCopied] = useState(false);

  const isReadByOther = message.readBy.some((id) => id !== message.senderId);
  const showSenderAvatar =
    !isOwn && (chatType === 'group' || chatType === 'channel') && isLastInGroup;
  const showSenderName =
    !isOwn && (chatType === 'group' || chatType === 'channel') && isFirstInGroup;

  const isBigEmoji =
    !message.attachments?.length &&
    !message.poll &&
    !repliedMessage &&
    !message.forwardedFromName &&
    isPureEmojiMessage(displayText);

  const totalPollVotes = message.poll
    ? new Set(message.poll.options.flatMap((o) => o.voterIds)).size
    : 0;

  const handleCopy = () => {
    if (!displayText) return;
    navigator.clipboard?.writeText(displayText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div
      id={`msg-${message.id}`}
      data-testid={`message-${message.id}`}
      className={`group relative flex w-full items-end gap-2 px-3 sm:px-5 ${
        isFirstInGroup ? 'mt-2.5' : 'mt-1'
      } ${isOwn ? 'justify-end' : 'justify-start'} ${
        isHighlighted ? 'animate-message-flash rounded-xl' : ''
      }`}
    >
      {!isOwn && (chatType === 'group' || chatType === 'channel') && (
        <div className="w-9 shrink-0">
          {showSenderAvatar && sender && (
            <Avatar
              name={sender.name}
              src={sender.avatarUrl}
              accentColor={sender.accentColor}
              size="sm"
            />
          )}
        </div>
      )}

      <div
        className={`relative flex max-w-[82%] flex-col sm:max-w-[68%] lg:max-w-[58%] ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={
            isBigEmoji
              ? 'relative px-1 py-1'
              : `relative rounded-2xl px-3.5 py-2 shadow-xs transition-colors ${
                  isOwn
                    ? `bg-[#E4F2FE] text-slate-900 dark:bg-[#2B5278] dark:text-slate-100 ${
                        isLastInGroup ? 'rounded-br-sm' : ''
                      }`
                    : `bg-white text-slate-900 dark:bg-[#182533] dark:text-slate-100 ${
                        isLastInGroup ? 'rounded-bl-sm' : ''
                      }`
                }`
          }
        >
          {showSenderName && sender && !isBigEmoji && (
            <div
              className="mb-1 text-xs font-semibold"
              style={{ color: sender.accentColor }}
            >
              {chatType === 'channel' ? 'Публикация канала' : sender.name}
            </div>
          )}

          {message.forwardedFromName && (
            <div className="mb-1 flex items-center gap-1 text-[11.5px] font-medium text-[#1D93D2] dark:text-[#64B5F6]">
              <Forward className="h-3 w-3" />
              <span>Переслано от {message.forwardedFromName}</span>
            </div>
          )}

          {repliedMessage && (
            <button
              type="button"
              onClick={() => onJumpToMessage(repliedMessage.id)}
              aria-label="Перейти к цитируемому сообщению"
              className="mb-1.5 flex w-full items-stretch gap-2 rounded-lg bg-black/5 px-2.5 py-1.5 text-left transition-colors hover:bg-black/10 dark:bg-white/8 dark:hover:bg-white/14"
            >
              <span className="w-0.5 shrink-0 rounded-full bg-[#2AABEE]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11.5px] font-semibold text-[#1D93D2] dark:text-[#64B5F6]">
                  {repliedSender?.name ?? 'Сообщение'}
                </div>
                <div className="truncate text-xs text-slate-600 dark:text-slate-300">
                  {repliedText ||
                    (repliedMessage.poll
                      ? `Опрос: ${repliedMessage.poll.question}`
                      : 'Вложение')}
                </div>
              </div>
            </button>
          )}

          {/* Attachments */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="mb-1.5 space-y-2">
              {message.attachments.map((att) =>
                att.kind === 'image' ? (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => onOpenAttachment(att, displayText || att.name)}
                    aria-label={`Открыть изображение ${att.name}`}
                    className="block overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-[#2AABEE]"
                  >
                    <img
                      src={att.url}
                      alt={att.name}
                      referrerPolicy="no-referrer"
                      className="max-h-72 w-full rounded-xl object-cover transition-transform duration-200 hover:scale-[1.01]"
                    />
                  </button>
                ) : (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => onOpenAttachment(att, displayText)}
                    aria-label={`Открыть файл ${att.name}`}
                    className="flex w-full items-center gap-3 rounded-xl bg-black/5 p-2.5 text-left transition-colors hover:bg-black/10 dark:bg-white/8 dark:hover:bg-white/14"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2AABEE] text-white">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {att.name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {formatFileSize(att.size)} · Открыть
                      </div>
                    </div>
                  </button>
                )
              )}
            </div>
          )}

          {/* Message Body or Telegram Big Emoji */}
          {displayText &&
            (isBigEmoji ? (
              <div className="select-text text-5xl leading-tight tracking-wide">
                {displayText}
              </div>
            ) : (
              <p className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.48]">
                {displayText}
              </p>
            ))}

          {/* Interactive Poll */}
          {message.poll && (
            <div className="mt-2 min-w-[240px] space-y-2 rounded-xl bg-black/4 p-2.5 sm:min-w-[280px] dark:bg-white/6">
              <div className="font-display text-[13.5px] font-semibold">
                {message.poll.question}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {message.poll.multiple ? 'Выбор нескольких вариантов' : 'Анонимный опрос'}
              </div>
              <div className="space-y-1.5">
                {message.poll.options.map((opt) => {
                  const isVoted = opt.voterIds.includes(currentUserId);
                  const pct =
                    totalPollVotes > 0
                      ? Math.round((opt.voterIds.length / totalPollVotes) * 100)
                      : 0;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onVotePoll(message.id, opt.id)}
                      aria-pressed={isVoted}
                      className={`relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
                        isVoted
                          ? 'border-[#2AABEE] bg-[#2AABEE]/10 font-semibold'
                          : 'border-slate-200/80 bg-white/60 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 bg-[#2AABEE]/20 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="truncate">{opt.text}</span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                          {pct}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                Всего голосов: {totalPollVotes}
              </div>
            </div>
          )}

          {/* Reactions + Metadata */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            {message.reactions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {message.reactions.map((r) => {
                  const reacted = r.userIds.includes(currentUserId);
                  return (
                    <button
                      key={r.emoji}
                      type="button"
                      onClick={() => onReact(message.id, r.emoji)}
                      aria-label={`Реакция ${r.emoji}, всего ${r.userIds.length}`}
                      aria-pressed={reacted}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
                        reacted
                          ? 'bg-[#2AABEE] text-white'
                          : 'bg-black/6 text-slate-700 hover:bg-black/12 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/18'
                      }`}
                    >
                      <span>{r.emoji}</span>
                      <span className="font-mono text-[11px] font-medium tabular-nums">
                        {r.userIds.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div
              className={`ml-auto flex items-center gap-1 text-[11px] ${
                isBigEmoji
                  ? 'rounded-full bg-slate-900/15 px-2 py-0.5 text-slate-800 backdrop-blur-xs dark:bg-white/15 dark:text-slate-100'
                  : isOwn
                    ? 'text-[#3B82A6] dark:text-[#8BB8E8]'
                    : 'text-slate-400 dark:text-slate-400'
              }`}
            >
              {message.isEncrypted && (
                <Lock aria-label="Зашифровано E2EE" className="h-3 w-3 text-emerald-500" />
              )}
              {message.editedAt && <span>изм.</span>}
              <time className="font-mono tabular-nums">
                {formatMessageTime(message.createdAt)}
              </time>
              {isOwn && chatType !== 'saved' && (
                <span aria-label={isReadByOther ? 'Прочитано' : 'Отправлено'}>
                  {isReadByOther ? (
                    <CheckCheck className="h-3.5 w-3.5 text-[#1D93D2] dark:text-[#64B5F6]" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Floating Hover / Focus Action Toolbar */}
        <div
          className={`absolute -top-4 z-10 flex items-center gap-0.5 rounded-lg border border-slate-200/90 bg-white/95 p-0.5 shadow-sm backdrop-blur-sm transition-opacity duration-150 dark:border-[#243447] dark:bg-[#17212B]/95 ${
            isOwn ? 'right-1' : 'left-1'
          } ${
            showReactionPicker
              ? 'opacity-100'
              : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowReactionPicker((v) => !v)}
            aria-label="Добавить реакцию"
            title="Реакция"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#22303F]"
          >
            <SmilePlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onReply(message)}
            aria-label="Ответить на сообщение"
            title="Ответить"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#22303F]"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onForward(message)}
            aria-label="Переслать сообщение"
            title="Переслать"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#22303F]"
          >
            <Forward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onPin(message.id)}
            aria-label="Закрепить сообщение"
            title="Закрепить"
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#22303F]"
          >
            <Pin className="h-3.5 w-3.5" />
          </button>
          {displayText && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Копировать текст"
              title={copied ? 'Скопировано' : 'Копировать'}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#22303F]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          {isOwn && !message.isEncrypted && (
            <button
              type="button"
              onClick={() => onEdit(message)}
              aria-label="Редактировать сообщение"
              title="Изменить"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#22303F]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(message.id)}
            aria-label="Удалить сообщение"
            title="Удалить"
            className="flex h-7 w-7 items-center justify-center rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Quick Reaction Popover */}
        {showReactionPicker && (
          <div className="mt-1 flex flex-wrap items-center gap-0.5 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-md dark:border-[#243447] dark:bg-[#17212B]">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onReact(message.id, emoji);
                  setShowReactionPicker(false);
                }}
                aria-label={`Поставить реакцию ${emoji}`}
                className="flex h-7 w-7 items-center justify-center rounded-full text-base transition-transform hover:scale-125 hover:bg-slate-100 dark:hover:bg-[#22303F]"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
