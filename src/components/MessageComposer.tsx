import { useEffect, useRef, useState } from 'react';
import {
  BarChart2,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Pencil,
  Reply,
  Send,
  Smile,
  X,
} from 'lucide-react';
import { formatFileSize } from '../shared/chatLogic';
import type { ChatMessage, ChatType, MessageAttachment } from '../shared/types';
import { EmojiPicker } from './EmojiPicker';

interface MessageComposerProps {
  chatId: string;
  chatType: ChatType;
  currentUserId: string;
  replyTo: ChatMessage | null;
  editingMessage: ChatMessage | null;
  replySenderName?: string;
  externalAttachment?: MessageAttachment | null;
  onClearExternalAttachment?: () => void;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onSendMessage: (text: string, attachments?: MessageAttachment[]) => void;
  onSaveEdit: (messageId: string, text: string) => void;
  onTypingChange: (isTyping: boolean) => void;
  onOpenCreatePoll: () => void;
}

export async function uploadFileToServer(
  file: File,
  uploaderId: string
): Promise<MessageAttachment> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Read error'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      dataBase64,
      uploaderId,
    }),
  });

  const data = (await res.json()) as {
    id?: string;
    url?: string;
    name?: string;
    mimeType?: string;
    size?: number;
    error?: string;
  };
  if (!res.ok || !data.url) {
    throw new Error(data.error ?? 'Не удалось загрузить файл');
  }
  return {
    id: data.id ?? `att_${Date.now()}`,
    kind: file.type.startsWith('image/') ? 'image' : 'file',
    name: data.name ?? file.name,
    url: data.url,
    size: data.size ?? file.size,
    mimeType: data.mimeType ?? (file.type || 'application/octet-stream'),
  };
}

export function MessageComposer({
  chatId,
  chatType,
  currentUserId,
  replyTo,
  editingMessage,
  replySenderName,
  externalAttachment,
  onClearExternalAttachment,
  onCancelReply,
  onCancelEdit,
  onSendMessage,
  onSaveEdit,
  onTypingChange,
  onOpenCreatePoll,
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const [pendingAttachment, setPendingAttachment] =
    useState<MessageAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.text);
      textareaRef.current?.focus();
    } else {
      setText('');
    }
  }, [editingMessage]);

  useEffect(() => {
    if (replyTo) {
      textareaRef.current?.focus();
    }
  }, [replyTo]);

  useEffect(() => {
    if (externalAttachment) {
      setPendingAttachment(externalAttachment);
      onClearExternalAttachment?.();
    }
  }, [externalAttachment, onClearExternalAttachment]);

  useEffect(() => {
    setShowEmoji(false);
    setShowAttachMenu(false);
    setPendingAttachment(null);
    setUploadError('');
  }, [chatId]);

  const handleTextChange = (val: string) => {
    setText(val);
    onTypingChange(val.trim().length > 0);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }
    if (val.trim().length > 0) {
      typingTimerRef.current = window.setTimeout(() => {
        onTypingChange(false);
      }, 2500);
    }
  };

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (editingMessage) {
      if (!trimmed) return;
      onSaveEdit(editingMessage.id, trimmed);
      setText('');
      return;
    }

    if (!trimmed && !pendingAttachment) return;
    onSendMessage(
      trimmed,
      pendingAttachment ? [pendingAttachment] : undefined
    );
    setText('');
    setPendingAttachment(null);
    setShowEmoji(false);
    onTypingChange(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setShowAttachMenu(false);
    if (!file) return;

    setUploading(true);
    setUploadError('');
    try {
      const uploaded = await uploadFileToServer(file, currentUserId);
      setPendingAttachment(uploaded);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Ошибка загрузки файла'
      );
    } finally {
      setUploading(false);
    }
  };

  const canSend =
    (text.trim().length > 0 || pendingAttachment !== null) && !uploading;

  return (
    <div className="relative z-20 shrink-0 border-t border-slate-200/80 bg-white px-3 py-2.5 sm:px-5 dark:border-[#1E2C3A] dark:bg-[#17212B]">
      {(replyTo || editingMessage) && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 dark:bg-[#202B36]">
          <div className="flex min-w-0 items-center gap-2.5">
            {editingMessage ? (
              <Pencil className="h-4 w-4 shrink-0 text-[#2AABEE]" />
            ) : (
              <Reply className="h-4 w-4 shrink-0 text-[#2AABEE]" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#1D93D2] dark:text-[#4EA4F6]">
                {editingMessage
                  ? 'Редактирование сообщения'
                  : `Ответ пользователю ${replySenderName ?? ''}`}
              </div>
              <div className="truncate text-xs text-slate-600 dark:text-slate-300">
                {(editingMessage ?? replyTo)?.text || 'Вложение'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={editingMessage ? onCancelEdit : onCancelReply}
            aria-label={
              editingMessage ? 'Отменить редактирование' : 'Отменить ответ'
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-[#2C3A49] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {uploading && (
        <div className="mb-2 rounded-xl bg-[#2AABEE]/10 px-3 py-2 text-xs font-medium text-[#1D93D2] dark:text-[#4EA4F6]">
          Загрузка файла на сервер...
        </div>
      )}

      {uploadError && (
        <div className="mb-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-500">
          {uploadError}
        </div>
      )}

      {pendingAttachment && (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-slate-100 p-2.5 dark:bg-[#202B36]">
          <div className="flex min-w-0 items-center gap-2.5">
            {pendingAttachment.kind === 'image' ? (
              <img
                src={pendingAttachment.url}
                alt={pendingAttachment.name}
                className="h-11 w-11 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2AABEE] text-white">
                <FileText className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                {pendingAttachment.name}
              </div>
              <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {formatFileSize(pendingAttachment.size)}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPendingAttachment(null)}
            aria-label="Удалить вложение"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-[#2C3A49]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Telegram-style Emoji Picker */}
      {showEmoji && (
        <div className="absolute bottom-16 left-4 z-30">
          <EmojiPicker
            onSelect={(emoji) => {
              setText((prev) => prev + emoji);
              textareaRef.current?.focus();
            }}
          />
        </div>
      )}

      {/* Attach Menu Popover */}
      {showAttachMenu && (
        <div className="absolute bottom-16 left-12 z-30 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-[#243447] dark:bg-[#17212B]">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#22303F]"
          >
            <ImageIcon className="h-4 w-4 text-[#2AABEE]" />
            <span>Фото или файл</span>
          </button>
          {(chatType === 'group' || chatType === 'channel') && (
            <button
              type="button"
              onClick={() => {
                setShowAttachMenu(false);
                onOpenCreatePoll();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#22303F]"
            >
              <BarChart2 className="h-4 w-4 text-amber-500" />
              <span>Создать опрос</span>
            </button>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="mx-auto flex max-w-4xl items-end gap-2">
        <button
          type="button"
          onClick={() => {
            setShowEmoji((v) => !v);
            setShowAttachMenu(false);
          }}
          aria-label="Открыть панель эмодзи"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#2AABEE] dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white"
        >
          <Smile className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => {
            if (chatType === 'group' || chatType === 'channel') {
              setShowAttachMenu((v) => !v);
              setShowEmoji(false);
            } else {
              fileInputRef.current?.click();
            }
          }}
          aria-label="Прикрепить файл или опрос"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#2AABEE] dark:text-slate-400 dark:hover:bg-[#22303F] dark:hover:text-white"
        >
          <Paperclip className="h-5 w-5" />
        </button>

        <div className="flex-1">
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Написать сообщение..."
            aria-label="Текст сообщения"
            className="max-h-36 min-h-[42px] w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[14.5px] leading-snug text-slate-900 placeholder:text-slate-400 focus:border-[#2AABEE] focus:bg-white focus:outline-none dark:border-[#243447] dark:bg-[#242F3D] dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-[#1E2C3A]"
          />
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSend}
          aria-label={
            editingMessage ? 'Сохранить изменения' : 'Отправить сообщение'
          }
          className={`flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#2AABEE] ${
            canSend
              ? 'bg-[#2AABEE] text-white shadow-xs hover:bg-[#1D93D2]'
              : 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-[#242F3D] dark:text-slate-500'
          }`}
        >
          <Send className="h-4.5 w-4.5 translate-x-[1px]" />
        </button>
      </div>
    </div>
  );
}
