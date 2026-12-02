import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, Upload } from 'lucide-react';
import { AuthEmailModal } from './components/AuthEmailModal';
import { CallOverlay } from './components/CallOverlay';
import { ChatHeader } from './components/ChatHeader';
import { ChatInfoPanel } from './components/ChatInfoPanel';
import { ChatSidebar } from './components/ChatSidebar';
import { FileViewerModal } from './components/FileViewerModal';
import { MessageBubble } from './components/MessageBubble';
import {
  MessageComposer,
  uploadFileToServer,
} from './components/MessageComposer';
import {
  CreatePollModal,
  ForwardModal,
  NewChatModal,
} from './components/Modals';
import { NavigationDrawer } from './components/NavigationDrawer';
import { LockScreenOverlay, PrivacyModal } from './components/PrivacyModal';
import { useMessengerSocket } from './hooks/useMessengerSocket';
import { useWebRTCCall } from './hooks/useWebRTCCall';
import {
  getChatDisplayMeta,
  groupMessagesForTimeline,
} from './shared/chatLogic';
import type {
  CallSignalPayload,
  ChatFolder,
  ChatMessage,
  ChatRoom,
  MessageAttachment,
  MessagePoll,
  ServerWsEvent,
} from './shared/types';
import {
  decryptMessageText,
  deriveChatAesKey,
  encryptMessageText,
  ensureUserKeyPair,
} from './utils/crypto';
import { registerNotificationServiceWorker } from './utils/notifications';

function getInitialUserFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('user') || 'u_alexey';
}

export default function App() {
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => {
    return localStorage.getItem('telegra_push') === '1';
  });

  const callSignalHandlerRef = useRef<
    ((event: Extract<ServerWsEvent, { payload: CallSignalPayload }>) => void) | null
  >(null);

  const {
    snapshot,
    loading,
    currentUserId,
    authToken,
    switchUser,
    updateUserInSnapshot,
    registerAuthenticatedUser,
    sendEvent,
    sendMessage,
    createChat,
  } = useMessengerSocket({
    initialUserId: getInitialUserFromUrl(),
    pushEnabled,
    onCallSignal: (event) =>
      callSignalHandlerRef.current?.(
        event as Extract<ServerWsEvent, { payload: CallSignalPayload }>
      ),
  });

  const {
    callState,
    localStream,
    remoteStream,
    screenStream,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    handleCallSignal,
  } = useWebRTCCall(currentUserId, sendEvent);

  useEffect(() => {
    callSignalHandlerRef.current = handleCallSignal;
  }, [handleCallSignal]);

  useEffect(() => {
    void registerNotificationServiceWorker();
  }, []);

  const [activeChatId, setActiveChatId] = useState<string | null>('chat_maria');
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(false);
  const [folder, setFolder] = useState<ChatFolder>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [createPollOpen, setCreatePollOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [screenLocked, setScreenLocked] = useState(false);
  const [forwardTargetMsg, setForwardTargetMsg] = useState<ChatMessage | null>(
    null
  );
  const [viewerAttachment, setViewerAttachment] = useState<
    (MessageAttachment & { caption?: string }) | null
  >(null);

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [droppedAttachment, setDroppedAttachment] =
    useState<MessageAttachment | null>(null);

  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('telegra_theme') === 'dark';
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const innerStackRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('telegra_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('telegra_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('telegra_push', pushEnabled ? '1' : '0');
  }, [pushEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewerAttachment(null);
        setForwardTargetMsg(null);
        setNewChatOpen(false);
        setCreatePollOpen(false);
        setDrawerOpen(false);
        setAuthModalOpen(false);
        setPrivacyModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentUser = useMemo(() => {
    if (!snapshot) return undefined;
    return (
      snapshot.users.find((u) => u.id === currentUserId) ?? snapshot.users[0]
    );
  }, [snapshot, currentUserId]);

  const activeChat = useMemo(() => {
    if (!snapshot || !activeChatId) return undefined;
    return snapshot.chats.find((c) => c.id === activeChatId);
  }, [snapshot, activeChatId]);

  // Decrypt E2EE messages in active secret chat
  useEffect(() => {
    if (!snapshot || !activeChat || !activeChat.isEncrypted) return;
    const list = snapshot.messages[activeChat.id] ?? [];
    const encryptedMsgs = list.filter((m) => m.isEncrypted && m.ciphertext && m.iv);
    if (encryptedMsgs.length === 0) return;

    const peerId = activeChat.memberIds.find((id) => id !== currentUserId);
    const peer = snapshot.users.find((u) => u.id === peerId);

    let cancelled = false;
    (async () => {
      const { privateKey } = await ensureUserKeyPair(currentUserId);
      const aesKey = await deriveChatAesKey(
        activeChat.id,
        privateKey,
        peer?.publicKeyJwk
      );
      const updates: Record<string, string> = {};
      for (const m of encryptedMsgs) {
        if (decryptedMap[m.id]) continue;
        try {
          updates[m.id] = await decryptMessageText(m.ciphertext!, m.iv!, aesKey);
        } catch {
          // fallback: try room key in case peer key rotated
          const fallbackKey = await deriveChatAesKey(activeChat.id);
          try {
            updates[m.id] = await decryptMessageText(
              m.ciphertext!,
              m.iv!,
              fallbackKey
            );
          } catch {
            updates[m.id] = '🔒 Не удалось расшифровать сообщение';
          }
        }
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setDecryptedMap((prev) => ({ ...prev, ...updates }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [snapshot, activeChat, currentUserId, decryptedMap]);

  const activeMessages = useMemo(() => {
    if (!snapshot || !activeChat) return [];
    const list = snapshot.messages[activeChat.id] ?? [];
    const q = inChatSearchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((m) => {
      const text = (decryptedMap[m.id] ?? m.text).toLowerCase();
      return text.includes(q);
    });
  }, [snapshot, activeChat, inChatSearchQuery, decryptedMap]);

  const timelineItems = useMemo(
    () => groupMessagesForTimeline(activeMessages),
    [activeMessages]
  );

  // Mark active chat as read whenever selected or new messages arrive
  useEffect(() => {
    if (!activeChat || !snapshot) return;
    const unread = activeChat.unreadBy[currentUserId] ?? 0;
    const hasUnreadMsgs = (snapshot.messages[activeChat.id] ?? []).some(
      (m) => !m.readBy.includes(currentUserId)
    );
    if (unread > 0 || hasUnreadMsgs) {
      sendEvent({ type: 'chat:read', chatId: activeChat.id });
    }
  }, [activeChat, snapshot, currentUserId, sendEvent]);

  // Keep scroll pinned to bottom on chat switch, new message, or image load
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [activeChatId, activeMessages.length]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const inner = innerStackRef.current;
    if (!container || !inner || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distanceFromBottom < 260) {
        container.scrollTop = container.scrollHeight;
      }
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, [activeChatId]);

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setMobileShowChat(true);
    setReplyTo(null);
    setEditingMessage(null);
    setInChatSearchOpen(false);
    setInChatSearchQuery('');
  };

  const handleJumpToMessage = (messageId: string) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(messageId);
      setTimeout(() => setHighlightedMsgId(null), 1500);
    }
  };

  const handleSendTextMessage = async (
    text: string,
    attachments?: MessageAttachment[]
  ) => {
    if (!activeChat || !snapshot) return;
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (activeChat.isEncrypted && text) {
      const peerId = activeChat.memberIds.find((id) => id !== currentUserId);
      const peer = snapshot.users.find((u) => u.id === peerId);
      const { privateKey } = await ensureUserKeyPair(currentUserId);
      const aesKey = await deriveChatAesKey(
        activeChat.id,
        privateKey,
        peer?.publicKeyJwk
      );
      const { ciphertext, iv } = await encryptMessageText(text, aesKey);
      setDecryptedMap((prev) => ({ ...prev, [msgId]: text }));

      const msg: ChatMessage = {
        id: msgId,
        chatId: activeChat.id,
        senderId: currentUserId,
        text: '',
        ciphertext,
        iv,
        isEncrypted: true,
        createdAt: Date.now(),
        replyToId: replyTo?.id,
        attachments,
        reactions: [],
        readBy: [currentUserId],
      };
      sendMessage(activeChat.id, msg);
      setReplyTo(null);
      return;
    }

    const msg: ChatMessage = {
      id: msgId,
      chatId: activeChat.id,
      senderId: currentUserId,
      text,
      createdAt: Date.now(),
      replyToId: replyTo?.id,
      attachments,
      reactions: [],
      readBy: [currentUserId],
    };
    sendMessage(activeChat.id, msg);
    setReplyTo(null);
  };

  const handleSendPoll = (poll: MessagePoll) => {
    if (!activeChat) return;
    const msg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      chatId: activeChat.id,
      senderId: currentUserId,
      text: '',
      createdAt: Date.now(),
      poll,
      reactions: [],
      readBy: [currentUserId],
    };
    sendMessage(activeChat.id, msg);
  };

  const handleOpenDirectChat = useCallback(
    (targetUserId: string, isEncrypted = false) => {
      if (!snapshot) return;
      const existing = snapshot.chats.find(
        (c) =>
          c.type === 'direct' &&
          Boolean(c.isEncrypted) === isEncrypted &&
          c.memberIds.includes(currentUserId) &&
          c.memberIds.includes(targetUserId)
      );
      if (existing) {
        handleSelectChat(existing.id);
        return;
      }
      const targetUser = snapshot.users.find((u) => u.id === targetUserId);
      if (!targetUser) return;
      const newChat: ChatRoom = {
        id: `chat_${isEncrypted ? 'sec_' : ''}${currentUserId}_${targetUserId}_${Date.now()}`,
        type: 'direct',
        title: targetUser.name,
        description: isEncrypted
          ? 'Секретный чат со сквозным шифрованием AES-256-GCM.'
          : '',
        accentColor: targetUser.accentColor,
        isEncrypted,
        memberIds: [currentUserId, targetUserId],
        pinnedBy: [],
        mutedBy: [],
        unreadBy: {},
      };
      createChat(newChat);
      handleSelectChat(newChat.id);
    },
    [snapshot, currentUserId, createChat]
  );

  const handleCreateGroupOrChannel = (input: {
    type: 'group' | 'channel';
    title: string;
    description: string;
    memberIds: string[];
  }) => {
    const palette = ['#2AABEE', '#6366F1', '#0EA5E9', '#10B981', '#F59E0B'];
    const accent = palette[Math.floor(Math.random() * palette.length)];
    const newChat: ChatRoom = {
      id: `chat_${Date.now()}`,
      type: input.type,
      title: input.title,
      description: input.description,
      accentColor: accent,
      memberIds: input.memberIds,
      subscriberCount: input.type === 'channel' ? 1 : undefined,
      pinnedBy: [],
      mutedBy: [],
      unreadBy: {},
    };
    createChat(newChat);
    handleSelectChat(newChat.id);
  };

  const handleForwardToChat = (targetChatId: string) => {
    if (!forwardTargetMsg || !snapshot) return;
    const origSender = snapshot.users.find(
      (u) => u.id === forwardTargetMsg.senderId
    );
    const forwardedText =
      decryptedMap[forwardTargetMsg.id] ?? forwardTargetMsg.text;
    const forwarded: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      chatId: targetChatId,
      senderId: currentUserId,
      text: forwardedText,
      createdAt: Date.now(),
      forwardedFromName: origSender?.name ?? 'Пользователь',
      attachments: forwardTargetMsg.attachments,
      reactions: [],
      readBy: [currentUserId],
    };
    sendMessage(targetChatId, forwarded);
    setForwardTargetMsg(null);
    handleSelectChat(targetChatId);
  };

  const handleDropFile = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !activeChat) return;
    try {
      const uploaded = await uploadFileToServer(file, currentUserId);
      setDroppedAttachment(uploaded);
    } catch {
      // ignore failed drop
    }
  };

  if (loading || !snapshot || !currentUser) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F4F6F9] dark:bg-[#0E1621]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2AABEE] text-white shadow-sm">
            <Send className="h-6 w-6" />
          </div>
          <p className="font-display text-sm font-medium text-slate-600 dark:text-slate-300">
            Загрузка чатов...
          </p>
        </div>
      </div>
    );
  }

  const allChatMsgs = activeChat ? snapshot.messages[activeChat.id] ?? [] : [];
  const pinnedMessage = activeChat?.pinnedMessageId
    ? allChatMsgs.find((m) => m.id === activeChat.pinnedMessageId)
    : undefined;

  const replySenderName = replyTo
    ? snapshot.users.find((u) => u.id === replyTo.senderId)?.name
    : undefined;

  const callPeerUser = callState
    ? snapshot.users.find((u) => u.id === callState.peerUserId)
    : undefined;

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#F4F6F9] text-slate-900 dark:bg-[#0E1621] dark:text-slate-100">
      {/* Left Column: Chat List */}
      <div
        className={`h-full w-full shrink-0 md:w-[330px] lg:w-[360px] ${
          mobileShowChat ? 'hidden md:block' : 'block'
        }`}
      >
        <ChatSidebar
          chats={snapshot.chats}
          messagesByChat={snapshot.messages}
          users={snapshot.users}
          onlineUserIds={snapshot.onlineUserIds}
          typingByChat={snapshot.typingByChat}
          currentUserId={currentUserId}
          activeChatId={activeChatId}
          folder={folder}
          searchQuery={searchQuery}
          onSelectChat={handleSelectChat}
          onOpenDirectChat={(uid) => handleOpenDirectChat(uid, false)}
          onFolderChange={setFolder}
          onSearchChange={setSearchQuery}
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenNewChat={() => setNewChatOpen(true)}
        />
      </div>

      {/* Center Column: Active Chat Workspace */}
      <main
        onDragOver={(e) => {
          e.preventDefault();
          if (activeChat) setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDropFile}
        className={`relative flex h-full min-w-0 flex-1 flex-col ${
          mobileShowChat ? 'flex' : 'hidden md:flex'
        }`}
      >
        {isDraggingFile && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#2AABEE]/15 backdrop-blur-xs">
            <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#2AABEE] bg-white/95 px-8 py-6 text-center shadow-xl dark:bg-[#17212B]/95">
              <Upload className="h-8 w-8 text-[#2AABEE]" />
              <div className="font-display text-sm font-semibold">
                Отпустите файл для отправки в чат
              </div>
            </div>
          </div>
        )}

        {activeChat ? (
          <>
            <ChatHeader
              chat={activeChat}
              chats={snapshot.chats}
              users={snapshot.users}
              onlineUserIds={snapshot.onlineUserIds}
              typingUserIds={snapshot.typingByChat[activeChat.id] ?? []}
              currentUserId={currentUserId}
              pinnedMessage={pinnedMessage}
              showInfoPanel={showInfoPanel}
              inChatSearchOpen={inChatSearchOpen}
              inChatSearchQuery={inChatSearchQuery}
              onBackMobile={() => setMobileShowChat(false)}
              onToggleInfoPanel={() => setShowInfoPanel((v) => !v)}
              onToggleInChatSearch={() => setInChatSearchOpen((v) => !v)}
              onInChatSearchChange={setInChatSearchQuery}
              onTogglePinChat={() =>
                sendEvent({ type: 'chat:toggle_pin', chatId: activeChat.id })
              }
              onToggleMuteChat={() =>
                sendEvent({ type: 'chat:toggle_mute', chatId: activeChat.id })
              }
              onJumpToMessage={handleJumpToMessage}
              onUnpinMessage={() =>
                sendEvent({
                  type: 'chat:pin_message',
                  chatId: activeChat.id,
                  messageId: undefined,
                })
              }
              onStartCall={(peerUserId, kind) =>
                void startCall(activeChat.id, peerUserId, kind)
              }
            />

            <div
              ref={scrollContainerRef}
              data-testid="message-list"
              className="tg-chat-pattern tg-scroll flex-1 overflow-y-auto py-4"
            >
              <div
                ref={innerStackRef}
                className="mx-auto flex max-w-4xl flex-col"
              >
                {timelineItems.length === 0 ? (
                  <div className="my-20 flex flex-col items-center justify-center px-4 text-center">
                    <div className="rounded-2xl bg-white/85 px-6 py-5 shadow-xs backdrop-blur-sm dark:bg-[#17212B]/90">
                      <MessageSquare className="mx-auto mb-2 h-7 w-7 text-[#2AABEE]" />
                      <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {inChatSearchQuery
                          ? 'Сообщений по запросу не найдено'
                          : `Начните общение в «${getChatDisplayMeta(activeChat, snapshot.users, currentUserId).title}»`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {inChatSearchQuery
                          ? 'Попробуйте другое слово или очистите строку поиска.'
                          : activeChat.isEncrypted
                            ? 'Все сообщения шифруются ключом AES-256-GCM на вашем устройстве.'
                            : 'Напишите сообщение, перетащите файл или начните звонок.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  timelineItems.map((item) => {
                    if (item.kind === 'date') {
                      return (
                        <div
                          key={item.id}
                          className="my-3 flex justify-center"
                        >
                          <span className="rounded-full bg-slate-900/12 px-3 py-0.5 text-[11.5px] font-medium text-slate-700 backdrop-blur-xs dark:bg-white/10 dark:text-slate-200">
                            {item.dateLabel}
                          </span>
                        </div>
                      );
                    }

                    const msg = item.message!;
                    const sender = snapshot.users.find(
                      (u) => u.id === msg.senderId
                    );
                    const repliedMsg = msg.replyToId
                      ? allChatMsgs.find((m) => m.id === msg.replyToId)
                      : undefined;
                    const repliedSender = repliedMsg
                      ? snapshot.users.find((u) => u.id === repliedMsg.senderId)
                      : undefined;

                    const displayText = msg.isEncrypted
                      ? decryptedMap[msg.id] ?? '🔒 Расшифровка...'
                      : msg.text;
                    const repliedText = repliedMsg
                      ? repliedMsg.isEncrypted
                        ? decryptedMap[repliedMsg.id] ?? '🔒 Зашифрованное сообщение'
                        : repliedMsg.text
                      : undefined;

                    return (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        displayText={displayText}
                        chatType={activeChat.type}
                        sender={sender}
                        isOwn={msg.senderId === currentUserId}
                        isFirstInGroup={Boolean(item.isFirstInGroup)}
                        isLastInGroup={Boolean(item.isLastInGroup)}
                        currentUserId={currentUserId}
                        repliedMessage={repliedMsg}
                        repliedText={repliedText}
                        repliedSender={repliedSender}
                        isHighlighted={highlightedMsgId === msg.id}
                        onReply={(m) => {
                          setEditingMessage(null);
                          setReplyTo(m);
                        }}
                        onEdit={(m) => {
                          setReplyTo(null);
                          setEditingMessage(m);
                        }}
                        onDelete={(messageId) =>
                          sendEvent({
                            type: 'message:delete',
                            chatId: activeChat.id,
                            messageId,
                          })
                        }
                        onReact={(messageId, emoji) =>
                          sendEvent({
                            type: 'message:react',
                            chatId: activeChat.id,
                            messageId,
                            emoji,
                          })
                        }
                        onPin={(messageId) =>
                          sendEvent({
                            type: 'chat:pin_message',
                            chatId: activeChat.id,
                            messageId,
                          })
                        }
                        onForward={(m) => setForwardTargetMsg(m)}
                        onVotePoll={(messageId, optionId) =>
                          sendEvent({
                            type: 'poll:vote',
                            chatId: activeChat.id,
                            messageId,
                            optionId,
                          })
                        }
                        onJumpToMessage={handleJumpToMessage}
                        onOpenAttachment={(attachment, caption) =>
                          setViewerAttachment({ ...attachment, caption })
                        }
                      />
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            <MessageComposer
              chatId={activeChat.id}
              chatType={activeChat.type}
              currentUserId={currentUserId}
              replyTo={replyTo}
              editingMessage={editingMessage}
              replySenderName={replySenderName}
              externalAttachment={droppedAttachment}
              onClearExternalAttachment={() => setDroppedAttachment(null)}
              onCancelReply={() => setReplyTo(null)}
              onCancelEdit={() => setEditingMessage(null)}
              onSendMessage={(text, attachments) =>
                void handleSendTextMessage(text, attachments)
              }
              onSaveEdit={(messageId, nextText) => {
                sendEvent({
                  type: 'message:edit',
                  chatId: activeChat.id,
                  messageId,
                  text: nextText,
                });
                setEditingMessage(null);
              }}
              onTypingChange={(isTyping) =>
                sendEvent({
                  type: 'chat:typing',
                  chatId: activeChat.id,
                  isTyping,
                })
              }
              onOpenCreatePoll={() => setCreatePollOpen(true)}
            />
          </>
        ) : (
          <div className="tg-chat-pattern flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="rounded-2xl bg-white/90 px-6 py-5 shadow-xs dark:bg-[#17212B]/90">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Выберите чат, чтобы начать общение
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Или найдите пользователя по @username в поиске слева.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Right Column: Info & Shared Media Panel */}
      {showInfoPanel && activeChat && (
        <div className="fixed inset-y-0 right-0 z-40 w-80 max-w-[90vw] shadow-xl xl:static xl:z-auto xl:shadow-none">
          <ChatInfoPanel
            chat={activeChat}
            chats={snapshot.chats}
            messages={allChatMsgs}
            users={snapshot.users}
            onlineUserIds={snapshot.onlineUserIds}
            currentUserId={currentUserId}
            onClose={() => setShowInfoPanel(false)}
            onToggleMute={() =>
              sendEvent({ type: 'chat:toggle_mute', chatId: activeChat.id })
            }
            onOpenDirectChat={(uid) => handleOpenDirectChat(uid, false)}
            onStartSecretChat={(uid) => handleOpenDirectChat(uid, true)}
            onOpenAttachment={(attachment, caption) =>
              setViewerAttachment({ ...attachment, caption })
            }
          />
        </div>
      )}

      {/* Drawers & Modals */}
      <NavigationDrawer
        open={drawerOpen}
        darkMode={darkMode}
        pushEnabled={pushEnabled}
        currentUser={currentUser}
        allUsers={snapshot.users}
        onClose={() => setDrawerOpen(false)}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onSwitchUser={(uid) => {
          switchUser(uid);
          const userSaved = snapshot.chats.find(
            (c) => c.type === 'saved' && c.memberIds.includes(uid)
          );
          if (activeChat?.type === 'saved' && userSaved) {
            setActiveChatId(userSaved.id);
          }
        }}
        onOpenSaved={() => {
          const mySaved = snapshot.chats.find(
            (c) => c.type === 'saved' && c.memberIds.includes(currentUserId)
          );
          if (mySaved) handleSelectChat(mySaved.id);
        }}
        onOpenNewChat={() => setNewChatOpen(true)}
        onOpenAuthEmail={() => setAuthModalOpen(true)}
        onOpenPrivacy={() => setPrivacyModalOpen(true)}
        onUpdateProfile={(name, username, bio, avatarUrl) =>
          sendEvent({
            type: 'profile:update',
            name,
            username,
            bio,
            avatarUrl,
          })
        }
      />

      <NewChatModal
        open={newChatOpen}
        users={snapshot.users}
        currentUserId={currentUserId}
        onClose={() => setNewChatOpen(false)}
        onCreateGroupOrChannel={handleCreateGroupOrChannel}
        onOpenDirectChat={handleOpenDirectChat}
      />

      <ForwardModal
        message={forwardTargetMsg}
        chats={snapshot.chats.filter(
          (c) =>
            (c.type !== 'saved' && c.type !== 'direct') ||
            c.memberIds.includes(currentUserId)
        )}
        users={snapshot.users}
        currentUserId={currentUserId}
        onClose={() => setForwardTargetMsg(null)}
        onForwardToChat={handleForwardToChat}
      />

      <CreatePollModal
        open={createPollOpen}
        onClose={() => setCreatePollOpen(false)}
        onCreatePoll={handleSendPoll}
      />

      <AuthEmailModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user, token) => {
          registerAuthenticatedUser(user, token);
          const mySaved = `chat_saved_${user.id}`;
          setActiveChatId(mySaved);
        }}
      />

      <PrivacyModal
        open={privacyModalOpen}
        currentUser={currentUser}
        authToken={authToken}
        pushEnabled={pushEnabled}
        onTogglePush={setPushEnabled}
        onClose={() => setPrivacyModalOpen(false)}
        onUpdatedUser={updateUserInSnapshot}
        onLockScreen={() => setScreenLocked(true)}
      />

      <FileViewerModal
        attachment={viewerAttachment}
        onClose={() => setViewerAttachment(null)}
      />

      {callState && (
        <CallOverlay
          callState={callState}
          peerUser={callPeerUser}
          localStream={localStream}
          remoteStream={remoteStream}
          screenStream={screenStream}
          onAccept={() => void acceptCall()}
          onReject={rejectCall}
          onEnd={endCall}
          onToggleMic={toggleMic}
          onToggleCamera={() => void toggleCamera()}
          onToggleScreenShare={() => void toggleScreenShare()}
        />
      )}

      {screenLocked && (
        <LockScreenOverlay
          userId={currentUserId}
          onUnlocked={() => setScreenLocked(false)}
        />
      )}
    </div>
  );
}
