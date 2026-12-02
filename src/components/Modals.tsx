import { useState } from 'react';
import {
  Lock,
  Megaphone,
  MessageSquarePlus,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getChatDisplayMeta, validateNewChatInput } from '../shared/chatLogic';
import type {
  ChatMessage,
  ChatRoom,
  ChatType,
  MessagePoll,
  UserProfile,
} from '../shared/types';
import { Avatar } from './Avatar';

interface NewChatModalProps {
  open: boolean;
  users: UserProfile[];
  currentUserId: string;
  onClose: () => void;
  onCreateGroupOrChannel: (input: {
    type: 'group' | 'channel';
    title: string;
    description: string;
    memberIds: string[];
  }) => void;
  onOpenDirectChat: (userId: string, isEncrypted?: boolean) => void;
}

export function NewChatModal({
  open,
  users,
  currentUserId,
  onClose,
  onCreateGroupOrChannel,
  onOpenDirectChat,
}: NewChatModalProps) {
  const [mode, setMode] = useState<'direct' | 'secret' | 'group' | 'channel'>('group');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  if (!open) return null;

  const otherUsers = users.filter((u) => u.id !== currentUserId);

  const toggleMember = (uid: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'direct' || mode === 'secret') return;
    const validation = validateNewChatInput({
      title,
      type: mode as ChatType,
    });
    if (!validation.valid) {
      setError(validation.error ?? 'Проверьте название');
      return;
    }
    onCreateGroupOrChannel({
      type: mode,
      title: title.trim(),
      description: description.trim(),
      memberIds: [currentUserId, ...selectedMemberIds],
    });
    setTitle('');
    setDescription('');
    setSelectedMemberIds([]);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-chat-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Закрыть окно"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#243447] dark:bg-[#17212B]">
        <div className="flex items-center justify-between">
          <h2
            id="new-chat-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Создать чат
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно создания чата"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#22303F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#202B36]">
          <button
            type="button"
            onClick={() => {
              setMode('group');
              setError('');
            }}
            className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'group'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Группа</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('channel');
              setError('');
            }}
            className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'channel'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Канал</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('direct');
              setError('');
            }}
            className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'direct'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#2B5278] dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Личный</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('secret');
              setError('');
            }}
            className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'secret'
                ? 'bg-white text-emerald-600 shadow-xs dark:bg-[#2B5278] dark:text-emerald-300'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>E2EE</span>
          </button>
        </div>

        {mode === 'direct' || mode === 'secret' ? (
          <div className="mt-4">
            {mode === 'secret' && (
              <div className="mb-3 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                Сообщения в секретном чате шифруются ключом AES-256-GCM на вашем устройстве.
              </div>
            )}
            <ul className="max-h-64 space-y-1 overflow-y-auto">
              {otherUsers.map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenDirectChat(user.id, mode === 'secret');
                      onClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-[#202B36]"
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
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {user.username}
                      </div>
                    </div>
                    {mode === 'secret' && (
                      <Lock className="h-4 w-4 text-emerald-500" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="new-chat-name-input"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                {mode === 'group' ? 'Название группы' : 'Название канала'}
              </label>
              <input
                id="new-chat-name-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder={
                  mode === 'group' ? 'Например: Дизайн-ревью' : 'Например: Заметки о продукте'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2AABEE] focus:bg-white focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
              />
              {error && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-500">
                  {error}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="new-chat-desc-input"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Описание (необязательно)
              </label>
              <input
                id="new-chat-desc-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="О чём этот чат..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2AABEE] focus:bg-white focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
              />
            </div>

            {mode === 'group' && (
              <div>
                <div className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Добавить участников
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {otherUsers.map((u) => {
                    const checked = selectedMemberIds.includes(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => toggleMember(u.id)}
                        aria-pressed={checked}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                          checked
                            ? 'border-[#2AABEE] bg-[#2AABEE]/12 text-[#1D93D2] dark:text-[#4EA4F6]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-[#243447] dark:text-slate-300 dark:hover:bg-[#202B36]'
                        }`}
                      >
                        {u.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-[#242F3D] dark:text-slate-200"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D93D2]"
              >
                Создать
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface ForwardModalProps {
  message: ChatMessage | null;
  chats: ChatRoom[];
  users: UserProfile[];
  currentUserId: string;
  onClose: () => void;
  onForwardToChat: (targetChatId: string) => void;
}

export function ForwardModal({
  message,
  chats,
  users,
  currentUserId,
  onClose,
  onForwardToChat,
}: ForwardModalProps) {
  if (!message) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forward-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Закрыть пересылку"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-[#243447] dark:bg-[#17212B]">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="forward-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Переслать в...
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно пересылки"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-[#22303F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {chats.map((chat) => {
            const meta = getChatDisplayMeta(chat, users, currentUserId);
            return (
              <li key={chat.id}>
                <button
                  type="button"
                  onClick={() => onForwardToChat(chat.id)}
                  className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-100 dark:hover:bg-[#202B36]"
                >
                  <Avatar
                    name={meta.title}
                    src={meta.avatarUrl}
                    accentColor={meta.accentColor}
                    size="sm"
                    chatType={chat.type}
                  />
                  <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {meta.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

interface CreatePollModalProps {
  open: boolean;
  onClose: () => void;
  onCreatePoll: (poll: MessagePoll) => void;
}

export function CreatePollModal({
  open,
  onClose,
  onCreatePoll,
}: CreatePollModalProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQ = question.trim();
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
    if (cleanQ.length < 3) {
      setError('Введите вопрос опроса (минимум 3 символа)');
      return;
    }
    if (cleanOpts.length < 2) {
      setError('Добавьте минимум 2 варианта ответа');
      return;
    }
    onCreatePoll({
      question: cleanQ,
      multiple,
      options: cleanOpts.map((text, i) => ({
        id: `opt_${Date.now()}_${i}`,
        text,
        voterIds: [],
      })),
    });
    setQuestion('');
    setOptions(['', '']);
    setMultiple(false);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-poll-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="Закрыть окно опроса"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#243447] dark:bg-[#17212B]">
        <div className="flex items-center justify-between">
          <h2
            id="create-poll-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Новый опрос
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть создание опроса"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-[#22303F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="poll-question-input"
              className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Вопрос
            </label>
            <input
              id="poll-question-input"
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (error) setError('');
              }}
              placeholder="Задайте вопрос участникам..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Варианты ответа
            </div>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const next = [...options];
                    next[idx] = e.target.value;
                    setOptions(next);
                    if (error) setError('');
                  }}
                  placeholder={`Вариант ${idx + 1}`}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#2AABEE] focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setOptions(options.filter((_, i) => i !== idx))
                    }
                    aria-label={`Удалить вариант ${idx + 1}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            {options.length < 5 && (
              <button
                type="button"
                onClick={() => setOptions([...options, ''])}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D93D2] hover:underline dark:text-[#4EA4F6]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Добавить вариант</span>
              </button>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={multiple}
              onChange={(e) => setMultiple(e.target.checked)}
              className="h-4 w-4 rounded accent-[#2AABEE]"
            />
            <span>Разрешить несколько ответов</span>
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-500">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-[#242F3D] dark:text-slate-200"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D93D2]"
            >
              Отправить опрос
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
