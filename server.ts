import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  UPLOAD_DIR,
  buildSnapshot,
  createEmailUser,
  createSessionForUser,
  deleteMessageById,
  deleteSessionToken,
  getAllUsers,
  getChatById,
  getMessageById,
  getUploadedFileRecord,
  getUserByEmail,
  getUserById,
  getUserBySessionToken,
  insertMessage,
  saveNewChat,
  saveUploadedFileRecord,
  saveUserPrivacy,
  saveUserProfile,
  searchUsersInDb,
  seedDatabaseIfEmpty,
  storeAuthCode,
  updateChat,
  updateMessage,
  verifyAuthCode,
  verifyUserPasscode,
} from './server/db.ts';
import type {
  ChatMessage,
  ChatRoom,
  ClientWsEvent,
  PrivacySettings,
  ServerWsEvent,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE = 'telegra_session';

seedDatabaseIfEmpty();

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    if (k) out[k] = v;
  }
  return out;
}

function getRequestToken(req: express.Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE];
}

function verifyMutationOrigin(req: express.Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
    return !host || originHost === host;
  } catch {
    return false;
  }
}

function setSessionCookie(res: express.Response, req: express.Request, token: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.host ?? '').includes('localhost');
  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  }
}

function toggleReaction(msg: ChatMessage, emoji: string, userId: string): ChatMessage {
  const existing = msg.reactions.find((r) => r.emoji === emoji);
  let nextReactions = msg.reactions.map((r) => ({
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

  return { ...msg, reactions: nextReactions };
}

function applyPollVote(msg: ChatMessage, optionId: string, userId: string): ChatMessage {
  if (!msg.poll) return msg;
  const target = msg.poll.options.find((o) => o.id === optionId);
  if (!target) return msg;
  const alreadyVotedTarget = target.voterIds.includes(userId);

  const nextOptions = msg.poll.options.map((opt) => {
    if (msg.poll!.multiple) {
      if (opt.id !== optionId) return opt;
      return {
        ...opt,
        voterIds: alreadyVotedTarget
          ? opt.voterIds.filter((id) => id !== userId)
          : [...opt.voterIds, userId],
      };
    }
    const without = opt.voterIds.filter((id) => id !== userId);
    if (opt.id === optionId && !alreadyVotedTarget) {
      return { ...opt, voterIds: [...without, userId] };
    }
    return { ...opt, voterIds: without };
  });

  return {
    ...msg,
    poll: { ...msg.poll, options: nextOptions },
  };
}

interface ClientSession {
  ws: WebSocket;
  userId: string;
}

const sessions = new Map<WebSocket, ClientSession>();
const typingByChat: Record<string, string[]> = {};

function getOnlineUserIds(): string[] {
  const ids = new Set<string>(['u_maria']);
  for (const s of sessions.values()) {
    ids.add(s.userId);
  }
  return Array.from(ids);
}

function broadcast(event: ServerWsEvent): void {
  const payload = JSON.stringify(event);
  for (const client of sessions.keys()) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

function sendToUser(targetUserId: string, event: ServerWsEvent): void {
  const payload = JSON.stringify(event);
  for (const [client, sess] of sessions.entries()) {
    if (sess.userId === targetUserId && client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

function sendToClient(ws: WebSocket, event: ServerWsEvent): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(event));
  }
}

function clearTypingForUser(userId: string): void {
  for (const chatId of Object.keys(typingByChat)) {
    const list = typingByChat[chatId] ?? [];
    if (list.includes(userId)) {
      const next = list.filter((id) => id !== userId);
      typingByChat[chatId] = next;
      broadcast({ type: 'typing:update', chatId, userIds: next });
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, onlineUsers: getOnlineUserIds().length });
  });

  app.get('/api/snapshot', (_req, res) => {
    res.json(buildSnapshot(getOnlineUserIds(), typingByChat));
  });

  // Check current session
  app.get('/api/auth/session', (req, res) => {
    const token = getRequestToken(req);
    if (!token) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const user = getUserBySessionToken(token);
    if (!user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user });
  });

  // Step 1: Request 6-digit email verification code
  app.post('/api/auth/request-code', (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Недопустимый источник запроса' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Введите корректный адрес электронной почты' });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    storeAuthCode(email, code);

    const existing = getUserByEmail(email);
    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

    res.json({
      ok: true,
      isNewUser: !existing,
      smtpConfigured: hasSmtp,
      // Only return preview code when external SMTP is not configured yet
      previewCode: hasSmtp ? undefined : code,
    });
  });

  // Step 2: Verify email code and create/login user in SQLite DB
  app.post('/api/auth/verify-code', (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Недопустимый источник запроса' });
      return;
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const avatarUrl = typeof req.body?.avatarUrl === 'string' ? req.body.avatarUrl.trim() : undefined;

    if (!email || !code) {
      res.status(400).json({ error: 'Укажите email и код подтверждения' });
      return;
    }

    const verification = verifyAuthCode(email, code);
    if (!verification.ok) {
      res.status(400).json({ error: verification.error ?? 'Неверный код' });
      return;
    }

    let user = getUserByEmail(email);
    let isNew = false;
    if (!user) {
      if (name.length < 2) {
        res.status(400).json({ error: 'Введите ваше имя (минимум 2 символа)' });
        return;
      }
      user = createEmailUser({
        email,
        name,
        username: username || email.split('@')[0],
        avatarUrl,
      });
      isNew = true;
      broadcast({ type: 'user:created', user });
      // Broadcast updated public chats (new member added)
      for (const c of buildSnapshot(getOnlineUserIds(), typingByChat).chats) {
        broadcast({ type: 'chat:updated', chat: c });
      }
    }

    const token = createSessionForUser(user.id);
    setSessionCookie(res, req, token);
    res.json({ ok: true, isNew, user, token });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Недопустимый источник запроса' });
      return;
    }
    const token = getRequestToken(req);
    if (token) deleteSessionToken(token);
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
    res.json({ ok: true });
  });

  // Search users in SQLite database by @username or name
  app.get('/api/users/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const results = searchUsersInDb(q);
    res.json({ users: results });
  });

  // Privacy & Passcode update
  app.put('/api/privacy', (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Недопустимый источник запроса' });
      return;
    }
    const token = getRequestToken(req);
    const sessionUser = token ? getUserBySessionToken(token) : undefined;
    const requestedUserId = typeof req.body?.userId === 'string' ? req.body.userId : undefined;
    const targetUserId = sessionUser?.id ?? requestedUserId;
    if (!targetUserId || !getUserById(targetUserId)) {
      res.status(401).json({ error: 'Пользователь не найден' });
      return;
    }

    const privacy = req.body?.privacy as PrivacySettings | undefined;
    if (!privacy) {
      res.status(400).json({ error: 'Некорректные настройки приватности' });
      return;
    }

    const newPasscode =
      typeof req.body?.newPasscode === 'string'
        ? req.body.newPasscode
        : req.body?.newPasscode === null
          ? null
          : undefined;

    const updated = saveUserPrivacy(targetUserId, privacy, newPasscode);
    if (updated) {
      broadcast({ type: 'user:updated', user: updated });
    }
    res.json({ ok: true, user: updated });
  });

  app.post('/api/privacy/verify-passcode', (req, res) => {
    const userId = typeof req.body?.userId === 'string' ? req.body.userId : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const valid = verifyUserPasscode(userId, passcode);
    if (!valid) {
      res.status(403).json({ ok: false, error: 'Неверный код-пароль' });
      return;
    }
    res.json({ ok: true });
  });

  // Upload files & avatars to server disk + SQLite metadata
  app.post('/api/upload', (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Недопустимый источник запроса' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name : 'file.bin';
    const mimeType =
      typeof req.body?.mimeType === 'string'
        ? req.body.mimeType
        : 'application/octet-stream';
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    const uploaderId = typeof req.body?.uploaderId === 'string' ? req.body.uploaderId : 'u_alexey';

    if (!dataBase64) {
      res.status(400).json({ error: 'Пустой файл' });
      return;
    }

    const cleanBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.byteLength > 25 * 1024 * 1024) {
      res.status(413).json({ error: 'Размер файла не должен превышать 25 МБ' });
      return;
    }

    const id = `file_${crypto.randomBytes(8).toString('hex')}`;
    const safeExt = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storedName = `${id}_${safeExt}`;
    const resolvedPath = path.resolve(UPLOAD_DIR, storedName);
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Некорректное имя файла' });
      return;
    }

    fs.writeFileSync(resolvedPath, buffer);
    saveUploadedFileRecord({
      id,
      uploaderId,
      originalName: path.basename(name),
      mimeType,
      size: buffer.byteLength,
      storedName,
    });

    res.json({
      id,
      url: `/api/files/${id}`,
      name: path.basename(name),
      mimeType,
      size: buffer.byteLength,
    });
  });

  // Serve uploaded files safely with path confinement
  app.get('/api/files/:id', (req, res) => {
    const id = req.params.id.replace(/[^a-zA-Z0-9_-]/g, '');
    const record = getUploadedFileRecord(id);
    if (!record) {
      res.status(404).json({ error: 'Файл не найден' });
      return;
    }
    const resolvedPath = path.resolve(UPLOAD_DIR, record.storedName);
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Файл не найден на диске' });
      return;
    }

    const forceDownload = req.query.download === '1';
    const rawMime = (record.mimeType || 'application/octet-stream').toLowerCase();
    const isUnsafeInlineMime =
      rawMime.includes('html') ||
      rawMime.includes('svg') ||
      rawMime.includes('javascript') ||
      rawMime.includes('xml');

    res.setHeader(
      'Content-Type',
      isUnsafeInlineMime ? 'application/octet-stream' : rawMime
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (forceDownload || isUnsafeInlineMime) {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(record.originalName)}`
      );
    }
    res.sendFile(resolvedPath);
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    sessions.set(ws, { ws, userId: 'u_alexey' });

    sendToClient(ws, {
      type: 'state:init',
      snapshot: buildSnapshot(getOnlineUserIds(), typingByChat),
    });
    broadcast({ type: 'presence:update', onlineUserIds: getOnlineUserIds() });

    ws.on('message', (raw) => {
      try {
        const event = JSON.parse(raw.toString()) as ClientWsEvent;
        const session = sessions.get(ws);
        if (!session) return;

        switch (event.type) {
          case 'auth:identify': {
            let targetId = event.userId;
            if (event.token) {
              const verified = getUserBySessionToken(event.token);
              if (verified) targetId = verified.id;
            }
            if (getUserById(targetId)) {
              clearTypingForUser(session.userId);
              session.userId = targetId;
              broadcast({ type: 'presence:update', onlineUserIds: getOnlineUserIds() });
            }
            break;
          }

          case 'message:send': {
            const chat = getChatById(event.chatId);
            if (!chat) return;
            const incoming = event.message;
            if (getMessageById(incoming.id)) return;

            const savedMsg: ChatMessage = {
              ...incoming,
              senderId: session.userId,
              createdAt: incoming.createdAt || Date.now(),
              reactions: incoming.reactions ?? [],
              readBy: [session.userId],
            };
            insertMessage(savedMsg);

            for (const memberId of chat.memberIds) {
              if (memberId !== session.userId) {
                chat.unreadBy[memberId] = (chat.unreadBy[memberId] ?? 0) + 1;
              }
            }
            updateChat(chat);

            const typing = typingByChat[event.chatId] ?? [];
            if (typing.includes(session.userId)) {
              typingByChat[event.chatId] = typing.filter((id) => id !== session.userId);
              broadcast({
                type: 'typing:update',
                chatId: event.chatId,
                userIds: typingByChat[event.chatId],
              });
            }

            broadcast({ type: 'message:created', chatId: event.chatId, message: savedMsg });
            broadcast({ type: 'chat:updated', chat });
            break;
          }

          case 'message:edit': {
            const target = getMessageById(event.messageId);
            if (!target || target.senderId !== session.userId) return;
            const updated: ChatMessage = {
              ...target,
              text: event.text,
              editedAt: Date.now(),
            };
            updateMessage(updated);
            broadcast({ type: 'message:updated', chatId: event.chatId, message: updated });
            break;
          }

          case 'message:delete': {
            const target = getMessageById(event.messageId);
            if (!target) return;
            deleteMessageById(event.messageId);
            const chat = getChatById(event.chatId);
            if (chat && chat.pinnedMessageId === event.messageId) {
              chat.pinnedMessageId = undefined;
              updateChat(chat);
              broadcast({ type: 'chat:updated', chat });
            }
            broadcast({ type: 'message:deleted', chatId: event.chatId, messageId: event.messageId });
            break;
          }

          case 'message:react': {
            const target = getMessageById(event.messageId);
            if (!target) return;
            const updated = toggleReaction(target, event.emoji, session.userId);
            updateMessage(updated);
            broadcast({ type: 'message:updated', chatId: event.chatId, message: updated });
            break;
          }

          case 'poll:vote': {
            const target = getMessageById(event.messageId);
            if (!target || !target.poll) return;
            const updated = applyPollVote(target, event.optionId, session.userId);
            updateMessage(updated);
            broadcast({ type: 'message:updated', chatId: event.chatId, message: updated });
            break;
          }

          case 'chat:read': {
            const chat = getChatById(event.chatId);
            if (!chat) return;
            let chatChanged = false;
            if ((chat.unreadBy[session.userId] ?? 0) > 0) {
              chat.unreadBy[session.userId] = 0;
              chatChanged = true;
              updateChat(chat);
              broadcast({ type: 'chat:updated', chat });
            }

            const snap = buildSnapshot(getOnlineUserIds(), typingByChat);
            const list = snap.messages[event.chatId] ?? [];
            for (const m of list) {
              if (!m.readBy.includes(session.userId)) {
                const updatedMsg = { ...m, readBy: [...m.readBy, session.userId] };
                updateMessage(updatedMsg);
                broadcast({ type: 'message:updated', chatId: event.chatId, message: updatedMsg });
              }
            }
            break;
          }

          case 'chat:typing': {
            const current = typingByChat[event.chatId] ?? [];
            const next = event.isTyping
              ? current.includes(session.userId)
                ? current
                : [...current, session.userId]
              : current.filter((id) => id !== session.userId);
            typingByChat[event.chatId] = next;
            broadcast({ type: 'typing:update', chatId: event.chatId, userIds: next });
            break;
          }

          case 'chat:pin_message': {
            const chat = getChatById(event.chatId);
            if (!chat) return;
            chat.pinnedMessageId = event.messageId;
            updateChat(chat);
            broadcast({ type: 'chat:updated', chat });
            break;
          }

          case 'chat:toggle_pin': {
            const chat = getChatById(event.chatId);
            if (!chat) return;
            const isPinned = chat.pinnedBy.includes(session.userId);
            chat.pinnedBy = isPinned
              ? chat.pinnedBy.filter((id) => id !== session.userId)
              : [...chat.pinnedBy, session.userId];
            updateChat(chat);
            broadcast({ type: 'chat:updated', chat });
            break;
          }

          case 'chat:toggle_mute': {
            const chat = getChatById(event.chatId);
            if (!chat) return;
            const isMuted = chat.mutedBy.includes(session.userId);
            chat.mutedBy = isMuted
              ? chat.mutedBy.filter((id) => id !== session.userId)
              : [...chat.mutedBy, session.userId];
            updateChat(chat);
            broadcast({ type: 'chat:updated', chat });
            break;
          }

          case 'chat:create': {
            if (getChatById(event.chat.id)) return;
            const newChat: ChatRoom = {
              ...event.chat,
              memberIds: event.chat.memberIds.includes(session.userId)
                ? event.chat.memberIds
                : [session.userId, ...event.chat.memberIds],
            };
            saveNewChat(newChat);
            broadcast({ type: 'chat:created', chat: newChat });
            break;
          }

          case 'profile:update': {
            const updated = saveUserProfile(session.userId, {
              name: event.name,
              bio: event.bio,
              username: event.username,
              avatarUrl: event.avatarUrl,
              publicKeyJwk: event.publicKeyJwk,
            });
            if (updated) {
              broadcast({ type: 'user:updated', user: updated });
            }
            break;
          }

          // WebRTC Signaling Events (WhatsApp/Zoom calls & screen sharing)
          case 'call:invite':
          case 'call:accept':
          case 'call:reject':
          case 'call:offer':
          case 'call:answer':
          case 'call:ice':
          case 'call:end':
          case 'call:media-state': {
            const forwarded = {
              type: event.type,
              payload: {
                ...event.payload,
                fromUserId: session.userId,
              },
            } as ServerWsEvent;
            sendToUser(event.payload.toUserId, forwarded);
            break;
          }
        }
      } catch (err) {
        console.error('Invalid WS message:', err);
      }
    });

    ws.on('close', () => {
      const session = sessions.get(ws);
      sessions.delete(ws);
      if (session) {
        clearTypingForUser(session.userId);
      }
      broadcast({ type: 'presence:update', onlineUserIds: getOnlineUserIds() });
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Telegra server listening on http://localhost:${PORT}`);
    console.log(`Loaded ${getAllUsers().length} users from SQLite database`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
