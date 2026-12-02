import { useEffect, useState } from 'react';
import {
  AtSign,
  Bell,
  BellOff,
  FileText,
  Image as ImageIcon,
  Info,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Users,
  X,
} from 'lucide-react';
import {
  canViewPrivacyField,
  formatFileSize,
  getChatDisplayMeta,
} from '../shared/chatLogic';
import type {
  ChatMessage,
  ChatRoom,
  MessageAttachment,
  UserProfile,
} from '../shared/types';
import { computeKeyFingerprint } from '../utils/crypto';
import { Avatar } from './Avatar';

interface ChatInfoPanelProps {
  chat: ChatRoom;
  chats: ChatRoom[];
  messages: ChatMessage[];
  users: UserProfile[];
  onlineUserIds: string[];
  currentUserId: string;
  onClose: () => void;
  onToggleMute: () => void;
  onOpenDirectChat: (userId: string) => void;
  onStartSecretChat: (userId: string) => void;
  onOpenAttachment: (attachment: MessageAttachment, caption: string) => void;
}

type InfoTab = 'media' | 'files' | 'members';

export function ChatInfoPanel({
  chat,
  chats,
  messages,
  users,
  onlineUserIds,
  currentUserId,
  onClose,
  onToggleMute,
  onOpenDirectChat,
  onStartSecretChat,
  onOpenAttachment,
}: ChatInfoPanelProps) {
  const [tab, setTab] = useState<InfoTab>(
    chat.type === 'group' ? 'members' : 'media'
  );
  const [fingerprint, setFingerprint] = useState<string>('');
  const meta = getChatDisplayMeta(chat, users, currentUserId);
  const isMuted = chat.mutedBy.includes(currentUserId);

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
  const isPeerOnline =
    meta.peerUser !== undefined &&
    canSeeOnline &&
    onlineUserIds.includes(meta.peerUser.id);

  useEffect(() => {
    if (!chat.isEncrypted) {
      setFingerprint('');
      return;
    }
    computeKeyFingerprint(chat.id, meta.peerUser?.publicKeyJwk)
      .then(setFingerprint)
      .catch(() => setFingerprint('AES-256-GCM'));
  }, [chat.id, chat.isEncrypted, meta.peerUser?.publicKeyJwk]);

  const imageAttachments = messages.flatMap((m) =>
    (m.attachments ?? [])
      .filter((a) => a.kind === 'image')
      .map((a) => ({ ...a, caption: m.text || a.name }))
  );
  const fileAttachments = messages.flatMap((m) =>
    (m.attachments ?? []).filter((a) => a.kind === 'file')
  );

  const descriptionText =
    meta.peerUser?.bio ||
    chat.description ||
    'Быстрый обмен сообщениями и файлами.';
  const handleText = meta.peerUser?.username || chat.username;

  return (
    <aside
      aria-label="Сведения о чате"
      className="flex h-full w-full flex-col border-l border-slate-200/80 bg-white dark:border-[#1E2C3A] dark:bg-[#17212B]"
    >
      <div className="flex h-15 shrink-0 items-center justify-between border-b border-slate-200/80 px-4 dark:border-[#1E2C3A]">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Сведения
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть панель сведений"
          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="tg-scroll flex-1 overflow-y-auto">
        <div className="flex flex-col items-center border-b border-slate-200/80 px-5 py-6 text-center dark:border-[#1E2C3A]">
          <Avatar
            name={meta.title}
            src={canSeeAvatar ? meta.avatarUrl : undefined}
            accentColor={meta.accentColor}
            size="xl"
            chatType={chat.type}
            isOnline={isPeerOnline}
          />
          <h3 className="mt-3 flex items-center gap-1.5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {chat.isEncrypted && <Lock className="h-4 w-4 text-emerald-500" />}
            <span>{meta.title}</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {chat.isEncrypted
              ? 'сквозное шифрование (AES-256-GCM)'
              : chat.type === 'direct'
                ? isPeerOnline
                  ? 'в сети'
                  : 'был(а) недавно'
                : chat.type === 'group'
                  ? `${chat.memberIds.length} участника`
                  : chat.type === 'channel'
                    ? `${(chat.subscriberCount ?? chat.memberIds.length).toLocaleString('ru-RU')} подписчиков`
                    : 'личные заметки'}
          </p>
        </div>

        <div className="space-y-3 border-b border-slate-200/80 px-5 py-4 dark:border-[#1E2C3A]">
          {meta.peerUser?.email && (
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  {meta.peerUser.email}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Электронная почта
                </div>
              </div>
            </div>
          )}

          {meta.peerUser?.phone && (
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <div className="font-mono text-xs font-medium text-slate-900 tabular-nums dark:text-slate-100">
                  {meta.peerUser.phone}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Телефон
                </div>
              </div>
            </div>
          )}

          {handleText && (
            <div className="flex items-start gap-3">
              <AtSign className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <div className="text-xs font-medium text-[#1D93D2] dark:text-[#4EA4F6]">
                  {handleText}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Имя пользователя
                </div>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <div className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {descriptionText}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                О чате
              </div>
            </div>
          </div>

          {chat.isEncrypted && fingerprint && (
            <div className="rounded-xl bg-emerald-500/10 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <KeyRound className="h-3.5 w-3.5" />
                <span>Ключ шифрования (SHA-256)</span>
              </div>
              <div className="mt-1 font-mono text-[11px] break-all text-emerald-800 dark:text-emerald-200">
                {fingerprint}
              </div>
            </div>
          )}

          {chat.type === 'direct' && meta.peerUser && !chat.isEncrypted && (
            <button
              type="button"
              onClick={() => onStartSecretChat(meta.peerUser!.id)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/12 px-3 py-2.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Начать секретный чат (E2EE)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:bg-[#202B36] dark:text-slate-200 dark:hover:bg-[#273442]"
          >
            <span className="flex items-center gap-2.5">
              {isMuted ? (
                <BellOff className="h-4 w-4 text-amber-500" />
              ) : (
                <Bell className="h-4 w-4 text-[#2AABEE]" />
              )}
              <span>Уведомления</span>
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {isMuted ? 'Выкл.' : 'Вкл.'}
            </span>
          </button>
        </div>

        <div className="px-4 pt-3">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#202B36]">
            {chat.type === 'group' && (
              <button
                type="button"
                onClick={() => setTab('members')}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'members'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Участники
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('media')}
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'media'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Медиа ({imageAttachments.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('files')}
              className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                tab === 'files'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              Файлы ({fileAttachments.length})
            </button>
          </div>

          <div className="py-4">
            {tab === 'members' && chat.type === 'group' && (
              <ul className="space-y-1">
                {chat.memberIds.map((uid) => {
                  const member = users.find((u) => u.id === uid);
                  if (!member) return null;
                  const online = onlineUserIds.includes(member.id);
                  return (
                    <li key={member.id}>
                      <button
                        type="button"
                        disabled={member.id === currentUserId}
                        onClick={() => onOpenDirectChat(member.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-slate-100 disabled:hover:bg-transparent dark:hover:bg-[#202B36]"
                      >
                        <Avatar
                          name={member.name}
                          src={member.avatarUrl}
                          accentColor={member.accentColor}
                          size="sm"
                          isOnline={online}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {member.name}
                            {member.id === currentUserId ? ' (Вы)' : ''}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {online ? 'в сети' : 'не в сети'}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {tab === 'media' &&
              (imageAttachments.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  <ImageIcon className="mb-2 h-6 w-6 opacity-40" />
                  <span>Фотографий пока нет</span>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {imageAttachments.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => onOpenAttachment(img, img.caption)}
                      aria-label={`Открыть ${img.name}`}
                      className="aspect-square overflow-hidden rounded-lg bg-slate-100 dark:bg-[#202B36]"
                    >
                      <img
                        src={img.url}
                        alt={img.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ))}

            {tab === 'files' &&
              (fileAttachments.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  <Users className="hidden" />
                  <FileText className="mb-2 h-6 w-6 opacity-40" />
                  <span>Документов пока нет</span>
                </div>
              ) : (
                <ul className="space-y-2">
                  {fileAttachments.map((file) => (
                    <li key={file.id}>
                      <button
                        type="button"
                        onClick={() => onOpenAttachment(file, '')}
                        className="flex w-full items-center gap-2.5 rounded-xl bg-slate-50 p-2.5 text-left transition-colors hover:bg-slate-100 dark:bg-[#202B36] dark:hover:bg-[#2B3948]"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2AABEE] text-white">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {file.name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {formatFileSize(file.size)}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
