import { useCallback, useEffect, useRef, useState } from 'react';
import { upsertMessageIdempotent } from '../shared/chatLogic';
import type {
  ChatMessage,
  ChatRoom,
  ClientWsEvent,
  MessengerSnapshot,
  ServerWsEvent,
  UserProfile,
} from '../shared/types';
import { ensureUserKeyPair } from '../utils/crypto';
import {
  playNotificationChime,
  sendPushNotification,
} from '../utils/notifications';

interface UseMessengerSocketOptions {
  initialUserId: string;
  pushEnabled: boolean;
  onCallSignal?: (event: Extract<ServerWsEvent, { payload: unknown }>) => void;
}

export function useMessengerSocket({
  initialUserId,
  pushEnabled,
  onCallSignal,
}: UseMessengerSocketOptions) {
  const [snapshot, setSnapshot] = useState<MessengerSnapshot | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string>(initialUserId);
  const [authToken, setAuthToken] = useState<string | undefined>(undefined);
  const [connected, setConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const wsRef = useRef<WebSocket | null>(null);
  const pollingActiveRef = useRef<boolean>(false);
  const pollAbortRef = useRef<AbortController | null>(null);
  const pollSeqRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const currentUserIdRef = useRef<string>(initialUserId);
  const authTokenRef = useRef<string | undefined>(undefined);
  const pushEnabledRef = useRef<boolean>(pushEnabled);
  const onCallSignalRef = useRef(onCallSignal);

  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  useEffect(() => {
    authTokenRef.current = authToken;
  }, [authToken]);

  useEffect(() => {
    pushEnabledRef.current = pushEnabled;
  }, [pushEnabled]);

  useEffect(() => {
    onCallSignalRef.current = onCallSignal;
  }, [onCallSignal]);

  const sendEvent = useCallback((event: ClientWsEvent) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
      return;
    }

    // Fallback transport for Sprinthost Phusion Passenger (HTTP POST)
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authTokenRef.current) {
      headers.Authorization = `Bearer ${authTokenRef.current}`;
    }
    fetch('/api/realtime/event', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        userId: currentUserIdRef.current,
        event,
      }),
    }).catch(() => {});
  }, []);

  const applyServerEvent = useCallback((event: ServerWsEvent) => {
    switch (event.type) {
      case 'state:init': {
        setSnapshot(event.snapshot);
        setLoading(false);
        break;
      }
      case 'presence:update': {
        setSnapshot((prev) =>
          prev ? { ...prev, onlineUserIds: event.onlineUserIds } : prev
        );
        break;
      }
      case 'typing:update': {
        setSnapshot((prev) =>
          prev
            ? {
                ...prev,
                typingByChat: {
                  ...prev.typingByChat,
                  [event.chatId]: event.userIds,
                },
              }
            : prev
        );
        break;
      }
      case 'message:created': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          const existing = prev.messages[event.chatId] ?? [];
          const nextList = upsertMessageIdempotent(existing, event.message);

          if (
            pushEnabledRef.current &&
            event.message.senderId !== currentUserIdRef.current
          ) {
            const chat = prev.chats.find((c) => c.id === event.chatId);
            const isMuted = chat?.mutedBy.includes(currentUserIdRef.current);
            if (!isMuted) {
              const sender = prev.users.find(
                (u) => u.id === event.message.senderId
              );
              const title =
                chat?.type === 'group' || chat?.type === 'channel'
                  ? `${chat.title} · ${sender?.name ?? 'Новое сообщение'}`
                  : sender?.name ?? 'Новое сообщение';
              const body = event.message.isEncrypted
                ? '🔒 Зашифрованное сообщение'
                : event.message.text ||
                  (event.message.attachments?.length
                    ? `📎 ${event.message.attachments[0].name}`
                    : 'Новое сообщение');
              playNotificationChime();
              void sendPushNotification({
                title,
                body,
                tag: event.chatId,
              });
            }
          }

          return {
            ...prev,
            messages: {
              ...prev.messages,
              [event.chatId]: nextList,
            },
          };
        });
        break;
      }
      case 'message:updated': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          const existing = prev.messages[event.chatId] ?? [];
          return {
            ...prev,
            messages: {
              ...prev.messages,
              [event.chatId]: existing.map((m) =>
                m.id === event.message.id ? event.message : m
              ),
            },
          };
        });
        break;
      }
      case 'message:deleted': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          const existing = prev.messages[event.chatId] ?? [];
          return {
            ...prev,
            messages: {
              ...prev.messages,
              [event.chatId]: existing.filter((m) => m.id !== event.messageId),
            },
          };
        });
        break;
      }
      case 'chat:updated': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          const exists = prev.chats.some((c) => c.id === event.chat.id);
          return {
            ...prev,
            chats: exists
              ? prev.chats.map((c) =>
                  c.id === event.chat.id ? event.chat : c
                )
              : [event.chat, ...prev.chats],
          };
        });
        break;
      }
      case 'chat:created': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          if (prev.chats.some((c) => c.id === event.chat.id)) return prev;
          return {
            ...prev,
            chats: [event.chat, ...prev.chats],
            messages: {
              ...prev.messages,
              [event.chat.id]: prev.messages[event.chat.id] ?? [],
            },
          };
        });
        break;
      }
      case 'user:updated': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            users: prev.users.map((u) =>
              u.id === event.user.id ? event.user : u
            ),
          };
        });
        break;
      }
      case 'user:created': {
        setSnapshot((prev) => {
          if (!prev) return prev;
          if (prev.users.some((u) => u.id === event.user.id)) return prev;
          return {
            ...prev,
            users: [...prev.users, event.user],
          };
        });
        break;
      }
      case 'call:invite':
      case 'call:accept':
      case 'call:reject':
      case 'call:offer':
      case 'call:answer':
      case 'call:ice':
      case 'call:end':
      case 'call:media-state': {
        if (event.type === 'call:invite' && pushEnabledRef.current) {
          void sendPushNotification({
            title: 'Входящий звонок Телегра',
            body:
              event.payload.callKind === 'screen'
                ? 'Приглашение на демонстрацию экрана'
                : event.payload.callKind === 'video'
                  ? 'Входящий видеозвонок'
                  : 'Входящий аудиозвонок',
            tag: event.payload.callId,
          });
        }
        onCallSignalRef.current?.(event);
        break;
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    // PHP backend uses the MySQL-backed HTTP long-poll transport; no Node WebSocket server is present.
    const forcePoll = true;

    if (!params.has('user')) {
      fetch('/api/auth/session')
        .then((res) => res.json())
        .then((data: { authenticated: boolean; user: UserProfile | null }) => {
          if (!cancelled && data.authenticated && data.user) {
            setCurrentUserId(data.user.id);
            currentUserIdRef.current = data.user.id;
            sendEvent({ type: 'auth:identify', userId: data.user.id });
          }
        })
        .catch(() => {});
    }

    fetch('/api/snapshot')
      .then((res) => res.json())
      .then((data: MessengerSnapshot & { realtimeSeq?: number }) => {
        if (!cancelled) {
          if (typeof data.realtimeSeq === 'number') {
            pollSeqRef.current = data.realtimeSeq;
          }
          setSnapshot((prev) => prev ?? data);
          setLoading(false);
        }
      })
      .catch(() => {});

    async function startHttpPolling() {
      if (cancelled || pollingActiveRef.current) return;
      pollingActiveRef.current = true;
      // Prime the cursor before polling so a page reload does not replay the full event history.
      try {
        const initial = await fetch('/api/snapshot');
        if (initial.ok) {
          const state = (await initial.json()) as MessengerSnapshot & { realtimeSeq?: number };
          if (typeof state.realtimeSeq === 'number') pollSeqRef.current = state.realtimeSeq;
        }
      } catch {
        // The normal polling retry below will recover if the snapshot request failed.
      }
      if (cancelled) return;
      setConnected(true);

      while (!cancelled && pollingActiveRef.current) {
        const controller = new AbortController();
        pollAbortRef.current = controller;
        try {
          const headers: Record<string, string> = {};
          if (authTokenRef.current) {
            headers.Authorization = `Bearer ${authTokenRef.current}`;
          }
          const url = `/api/realtime/poll?since=${pollSeqRef.current}&userId=${encodeURIComponent(
            currentUserIdRef.current
          )}`;
          const res = await fetch(url, { headers, signal: controller.signal });
          if (!res.ok) {
            await new Promise((r) => setTimeout(r, 1500));
            continue;
          }
          const data = (await res.json()) as {
            seq?: number;
            events?: ServerWsEvent[];
          };
          if (typeof data.seq === 'number') {
            pollSeqRef.current = data.seq;
          }
          for (const ev of data.events ?? []) {
            applyServerEvent(ev);
          }
        } catch {
          if (!cancelled) {
            await new Promise((r) => setTimeout(r, 1500));
          }
        }
      }
    }

    function connectWs() {
      if (cancelled || forcePoll) {
        if (forcePoll) void startHttpPolling();
        return;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;
      let didOpen = false;

      ws.onopen = () => {
        didOpen = true;
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'auth:identify',
            userId: currentUserIdRef.current,
            token: authTokenRef.current,
          } satisfies ClientWsEvent)
        );
      };

      ws.onmessage = (msgEvent) => {
        try {
          const parsed = JSON.parse(msgEvent.data) as ServerWsEvent;
          applyServerEvent(parsed);
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        if (cancelled) return;
        if (!didOpen) {
          // WebSocket rejected (e.g. Sprinthost Phusion Passenger) -> fallback to HTTP Long Polling
          void startHttpPolling();
        } else {
          setConnected(false);
          reconnectTimerRef.current = window.setTimeout(connectWs, 1500);
        }
      };
    }

    connectWs();

    return () => {
      cancelled = true;
      pollingActiveRef.current = false;
      pollAbortRef.current?.abort();
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [applyServerEvent, sendEvent]);

  // Ensure current user has an ECDH public key published
  useEffect(() => {
    if (!snapshot || !connected) return;
    const me = snapshot.users.find((u) => u.id === currentUserId);
    if (!me) return;
    ensureUserKeyPair(me.id)
      .then(({ publicKeyJwk }) => {
        if (me.publicKeyJwk !== publicKeyJwk) {
          sendEvent({
            type: 'profile:update',
            name: me.name,
            username: me.username,
            bio: me.bio,
            avatarUrl: me.avatarUrl,
            publicKeyJwk,
          });
        }
      })
      .catch(() => {});
  }, [snapshot, connected, currentUserId, sendEvent]);

  const switchUser = useCallback(
    (userId: string, token?: string) => {
      if (!token && authTokenRef.current) {
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      }
      setCurrentUserId(userId);
      setAuthToken(token);
      currentUserIdRef.current = userId;
      authTokenRef.current = token;
      sendEvent({ type: 'auth:identify', userId, token });
    },
    [sendEvent]
  );

  const updateUserInSnapshot = useCallback((updated: UserProfile) => {
    setSnapshot((prev) =>
      prev
        ? {
            ...prev,
            users: prev.users.map((u) => (u.id === updated.id ? updated : u)),
          }
        : prev
    );
  }, []);

  const registerAuthenticatedUser = useCallback(
    (user: UserProfile, token: string) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        const exists = prev.users.some((u) => u.id === user.id);
        return {
          ...prev,
          users: exists
            ? prev.users.map((u) => (u.id === user.id ? user : u))
            : [...prev.users, user],
        };
      });
      switchUser(user.id, token);
      fetch('/api/snapshot')
        .then((r) => r.json())
        .then((data: MessengerSnapshot) => setSnapshot(data))
        .catch(() => {});
    },
    [switchUser]
  );

  const sendMessage = useCallback(
    (chatId: string, message: ChatMessage) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        const list = prev.messages[chatId] ?? [];
        return {
          ...prev,
          messages: {
            ...prev.messages,
            [chatId]: upsertMessageIdempotent(list, message),
          },
        };
      });
      sendEvent({ type: 'message:send', chatId, message });
    },
    [sendEvent]
  );

  const createChat = useCallback(
    (chat: ChatRoom) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        if (prev.chats.some((c) => c.id === chat.id)) return prev;
        return {
          ...prev,
          chats: [chat, ...prev.chats],
          messages: {
            ...prev.messages,
            [chat.id]: [],
          },
        };
      });
      sendEvent({ type: 'chat:create', chat });
    },
    [sendEvent]
  );

  return {
    snapshot,
    loading,
    connected,
    currentUserId,
    authToken,
    switchUser,
    updateUserInSnapshot,
    registerAuthenticatedUser,
    sendEvent,
    sendMessage,
    createChat,
  };
}
