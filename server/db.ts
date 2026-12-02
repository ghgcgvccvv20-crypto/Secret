import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { createSeedSnapshot } from '../src/shared/seedData.ts';
import type {
  ChatMessage,
  ChatRoom,
  MessengerSnapshot,
  PrivacyLevel,
  PrivacySettings,
  UserProfile,
} from '../src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, '.data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'telegra.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    accent_color TEXT NOT NULL DEFAULT '#2AABEE',
    public_key_jwk TEXT,
    privacy_last_seen TEXT NOT NULL DEFAULT 'everyone',
    privacy_avatar TEXT NOT NULL DEFAULT 'everyone',
    privacy_calls TEXT NOT NULL DEFAULT 'everyone',
    passcode_hash TEXT,
    last_seen INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS auth_codes (
    email TEXT PRIMARY KEY,
    code_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    username TEXT,
    description TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    accent_color TEXT NOT NULL DEFAULT '#2AABEE',
    verified INTEGER NOT NULL DEFAULT 0,
    is_encrypted INTEGER NOT NULL DEFAULT 0,
    subscriber_count INTEGER,
    pinned_message_id TEXT,
    member_ids_json TEXT NOT NULL,
    pinned_by_json TEXT NOT NULL,
    muted_by_json TEXT NOT NULL,
    unread_by_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    text TEXT NOT NULL DEFAULT '',
    ciphertext TEXT,
    iv TEXT,
    is_encrypted INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    edited_at INTEGER,
    reply_to_id TEXT,
    forwarded_from_name TEXT,
    reactions_json TEXT NOT NULL DEFAULT '[]',
    attachments_json TEXT,
    poll_json TEXT,
    read_by_json TEXT NOT NULL DEFAULT '[]',
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS uploaded_files (
    id TEXT PRIMARY KEY,
    uploader_id TEXT NOT NULL,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size INTEGER NOT NULL,
    stored_name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function hashSecret(value: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(value, actualSalt, 32).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifySecret(value: string, hash: string, salt: string): boolean {
  const candidate = crypto.scryptSync(value, salt, 32);
  const target = Buffer.from(hash, 'hex');
  if (candidate.length !== target.length) return false;
  return crypto.timingSafeEqual(candidate, target);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

interface UserRow {
  id: string;
  email: string | null;
  name: string;
  username: string;
  phone: string;
  bio: string;
  avatar_url: string | null;
  accent_color: string;
  public_key_jwk: string | null;
  privacy_last_seen: string;
  privacy_avatar: string;
  privacy_calls: string;
  passcode_hash: string | null;
  last_seen: number;
}

function rowToUser(row: UserRow): UserProfile {
  return {
    id: row.id,
    email: row.email ?? undefined,
    name: row.name,
    username: row.username,
    phone: row.phone,
    bio: row.bio,
    avatarUrl: row.avatar_url ?? undefined,
    accentColor: row.accent_color,
    publicKeyJwk: row.public_key_jwk ?? undefined,
    privacy: {
      lastSeen: row.privacy_last_seen as PrivacyLevel,
      avatar: row.privacy_avatar as PrivacyLevel,
      calls: row.privacy_calls as PrivacyLevel,
      hasPasscode: Boolean(row.passcode_hash),
    },
    lastSeen: row.last_seen,
  };
}

interface ChatRow {
  id: string;
  type: string;
  title: string;
  username: string | null;
  description: string;
  avatar_url: string | null;
  accent_color: string;
  verified: number;
  is_encrypted: number;
  subscriber_count: number | null;
  pinned_message_id: string | null;
  member_ids_json: string;
  pinned_by_json: string;
  muted_by_json: string;
  unread_by_json: string;
}

function rowToChat(row: ChatRow): ChatRoom {
  return {
    id: row.id,
    type: row.type as ChatRoom['type'],
    title: row.title,
    username: row.username ?? undefined,
    description: row.description,
    avatarUrl: row.avatar_url ?? undefined,
    accentColor: row.accent_color,
    verified: Boolean(row.verified),
    isEncrypted: Boolean(row.is_encrypted),
    subscriberCount: row.subscriber_count ?? undefined,
    pinnedMessageId: row.pinned_message_id ?? undefined,
    memberIds: safeJsonParse<string[]>(row.member_ids_json, []),
    pinnedBy: safeJsonParse<string[]>(row.pinned_by_json, []),
    mutedBy: safeJsonParse<string[]>(row.muted_by_json, []),
    unreadBy: safeJsonParse<Record<string, number>>(row.unread_by_json, {}),
  };
}

interface MessageRow {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  ciphertext: string | null;
  iv: string | null;
  is_encrypted: number;
  created_at: number;
  edited_at: number | null;
  reply_to_id: string | null;
  forwarded_from_name: string | null;
  reactions_json: string;
  attachments_json: string | null;
  poll_json: string | null;
  read_by_json: string;
}

function rowToMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    chatId: row.chat_id,
    senderId: row.sender_id,
    text: row.text,
    ciphertext: row.ciphertext ?? undefined,
    iv: row.iv ?? undefined,
    isEncrypted: Boolean(row.is_encrypted),
    createdAt: row.created_at,
    editedAt: row.edited_at ?? undefined,
    replyToId: row.reply_to_id ?? undefined,
    forwardedFromName: row.forwarded_from_name ?? undefined,
    reactions: safeJsonParse(row.reactions_json, []),
    attachments: row.attachments_json
      ? safeJsonParse(row.attachments_json, undefined)
      : undefined,
    poll: row.poll_json ? safeJsonParse(row.poll_json, undefined) : undefined,
    readBy: safeJsonParse<string[]>(row.read_by_json, []),
  };
}

export function seedDatabaseIfEmpty(): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const seed = createSeedSnapshot();
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, name, username, phone, bio, avatar_url, accent_color, last_seen, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const u of seed.users) {
    insertUser.run(
      u.id,
      u.email ?? `${u.id}@telegra.local`,
      u.name,
      u.username.toLowerCase(),
      u.phone,
      u.bio,
      u.avatarUrl ?? null,
      u.accentColor,
      u.lastSeen,
      Date.now()
    );
  }

  const insertChat = db.prepare(`
    INSERT INTO chats (id, type, title, username, description, avatar_url, accent_color, verified, is_encrypted, subscriber_count, pinned_message_id, member_ids_json, pinned_by_json, muted_by_json, unread_by_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of seed.chats) {
    insertChat.run(
      c.id,
      c.type,
      c.title,
      c.username ?? null,
      c.description,
      c.avatarUrl ?? null,
      c.accentColor,
      c.verified ? 1 : 0,
      c.isEncrypted ? 1 : 0,
      c.subscriberCount ?? null,
      c.pinnedMessageId ?? null,
      JSON.stringify(c.memberIds),
      JSON.stringify(c.pinnedBy),
      JSON.stringify(c.mutedBy),
      JSON.stringify(c.unreadBy),
      Date.now()
    );
  }

  const insertMessage = db.prepare(`
    INSERT INTO messages (id, chat_id, sender_id, text, created_at, edited_at, reply_to_id, forwarded_from_name, reactions_json, attachments_json, poll_json, read_by_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const chatId of Object.keys(seed.messages)) {
    for (const m of seed.messages[chatId]) {
      insertMessage.run(
        m.id,
        m.chatId,
        m.senderId,
        m.text,
        m.createdAt,
        m.editedAt ?? null,
        m.replyToId ?? null,
        m.forwardedFromName ?? null,
        JSON.stringify(m.reactions ?? []),
        m.attachments ? JSON.stringify(m.attachments) : null,
        m.poll ? JSON.stringify(m.poll) : null,
        JSON.stringify(m.readBy ?? [])
      );
    }
  }
}

export function getAllUsers(): UserProfile[] {
  const rows = db.prepare('SELECT * FROM users ORDER BY created_at ASC').all() as unknown as UserRow[];
  return rows.map(rowToUser);
}

export function getUserById(userId: string): UserProfile | undefined {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as UserRow | undefined;
  return row ? rowToUser(row) : undefined;
}

export function getUserByEmail(email: string): UserProfile | undefined {
  const row = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
    .get(email.trim()) as unknown as UserRow | undefined;
  return row ? rowToUser(row) : undefined;
}

export function searchUsersInDb(query: string): UserProfile[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const withoutAt = clean.startsWith('@') ? clean.slice(1) : clean;
  const pattern = `%${withoutAt}%`;
  const rows = db
    .prepare(
      'SELECT * FROM users WHERE LOWER(username) LIKE ? OR LOWER(name) LIKE ? ORDER BY name ASC LIMIT 20'
    )
    .all(pattern, pattern) as unknown as UserRow[];
  return rows.map(rowToUser);
}

export function saveUserProfile(
  userId: string,
  updates: {
    name?: string;
    username?: string;
    bio?: string;
    avatarUrl?: string;
    publicKeyJwk?: string;
  }
): UserProfile | undefined {
  const existing = getUserById(userId);
  if (!existing) return undefined;

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  let nextUsername = updates.username !== undefined ? updates.username.trim().toLowerCase() : existing.username;
  if (nextUsername && !nextUsername.startsWith('@')) {
    nextUsername = `@${nextUsername}`;
  }
  const nextBio = updates.bio !== undefined ? updates.bio.trim() : existing.bio;
  const nextAvatar = updates.avatarUrl !== undefined ? updates.avatarUrl : existing.avatarUrl ?? null;
  const nextKey = updates.publicKeyJwk !== undefined ? updates.publicKeyJwk : existing.publicKeyJwk ?? null;

  db.prepare(`
    UPDATE users
    SET name = ?, username = ?, bio = ?, avatar_url = ?, public_key_jwk = ?
    WHERE id = ?
  `).run(nextName, nextUsername, nextBio, nextAvatar, nextKey, userId);

  return getUserById(userId);
}

export function saveUserPrivacy(
  userId: string,
  privacy: PrivacySettings,
  newPasscode?: string | null
): UserProfile | undefined {
  if (newPasscode !== undefined) {
    const encoded = newPasscode
      ? (() => {
          const { hash, salt } = hashSecret(newPasscode);
          return `${salt}:${hash}`;
        })()
      : null;
    db.prepare(`
      UPDATE users
      SET privacy_last_seen = ?, privacy_avatar = ?, privacy_calls = ?, passcode_hash = ?
      WHERE id = ?
    `).run(privacy.lastSeen, privacy.avatar, privacy.calls, encoded, userId);
  } else {
    db.prepare(`
      UPDATE users
      SET privacy_last_seen = ?, privacy_avatar = ?, privacy_calls = ?
      WHERE id = ?
    `).run(privacy.lastSeen, privacy.avatar, privacy.calls, userId);
  }
  return getUserById(userId);
}

export function verifyUserPasscode(userId: string, passcode: string): boolean {
  const row = db
    .prepare('SELECT passcode_hash FROM users WHERE id = ?')
    .get(userId) as { passcode_hash: string | null } | undefined;
  if (!row || !row.passcode_hash) return true;
  const [salt, hash] = row.passcode_hash.split(':');
  if (!salt || !hash) return false;
  return verifySecret(passcode, hash, salt);
}

export function createEmailUser(input: {
  email: string;
  name: string;
  username: string;
  avatarUrl?: string;
}): UserProfile {
  const now = Date.now();
  const id = `u_${crypto.randomBytes(6).toString('hex')}`;
  const cleanEmail = input.email.trim().toLowerCase();
  let cleanUsername = input.username.trim().toLowerCase().replace(/[^a-z0-9_@]/g, '');
  if (!cleanUsername.startsWith('@')) cleanUsername = `@${cleanUsername}`;
  if (cleanUsername.length < 3) {
    cleanUsername = `@user_${id.slice(2, 7)}`;
  }

  // Ensure unique username if taken
  const dup = db
    .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?)')
    .get(cleanUsername) as { id: string } | undefined;
  if (dup) {
    cleanUsername = `${cleanUsername}_${id.slice(2, 5)}`;
  }

  const palette = ['#2AABEE', '#0EA5E9', '#6366F1', '#10B981', '#F59E0B', '#EC4899'];
  const accentColor = palette[Math.floor(Math.random() * palette.length)];

  db.prepare(`
    INSERT INTO users (id, email, name, username, phone, bio, avatar_url, accent_color, last_seen, created_at)
    VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?)
  `).run(
    id,
    cleanEmail,
    input.name.trim(),
    cleanUsername,
    'В сети через Телегра',
    input.avatarUrl ?? null,
    accentColor,
    now,
    now
  );

  // Create personal Saved Messages chat for the new user
  const savedChat: ChatRoom = {
    id: `chat_saved_${id}`,
    type: 'saved',
    title: 'Избранное',
    description: 'Личное облачное хранилище заметок и файлов.',
    accentColor: '#2AABEE',
    memberIds: [id],
    pinnedBy: [id],
    mutedBy: [],
    unreadBy: {},
  };
  saveNewChat(savedChat);

  // Add user to Product Core & Architecture channel so they see live rooms
  const publicRooms = db
    .prepare("SELECT * FROM chats WHERE id IN ('chat_product', 'chat_arch')")
    .all() as unknown as ChatRow[];
  for (const row of publicRooms) {
    const chat = rowToChat(row);
    if (!chat.memberIds.includes(id)) {
      chat.memberIds.push(id);
      updateChat(chat);
    }
  }

  return getUserById(id)!;
}

export function getAllChats(): ChatRoom[] {
  const rows = db.prepare('SELECT * FROM chats ORDER BY created_at DESC').all() as unknown as ChatRow[];
  return rows.map(rowToChat);
}

export function getChatById(chatId: string): ChatRoom | undefined {
  const row = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId) as unknown as ChatRow | undefined;
  return row ? rowToChat(row) : undefined;
}

export function saveNewChat(chat: ChatRoom): void {
  db.prepare(`
    INSERT OR IGNORE INTO chats (id, type, title, username, description, avatar_url, accent_color, verified, is_encrypted, subscriber_count, pinned_message_id, member_ids_json, pinned_by_json, muted_by_json, unread_by_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    chat.id,
    chat.type,
    chat.title,
    chat.username ?? null,
    chat.description,
    chat.avatarUrl ?? null,
    chat.accentColor,
    chat.verified ? 1 : 0,
    chat.isEncrypted ? 1 : 0,
    chat.subscriberCount ?? null,
    chat.pinnedMessageId ?? null,
    JSON.stringify(chat.memberIds),
    JSON.stringify(chat.pinnedBy),
    JSON.stringify(chat.mutedBy),
    JSON.stringify(chat.unreadBy),
    Date.now()
  );
}

export function updateChat(chat: ChatRoom): void {
  db.prepare(`
    UPDATE chats
    SET title = ?, description = ?, pinned_message_id = ?, member_ids_json = ?, pinned_by_json = ?, muted_by_json = ?, unread_by_json = ?, is_encrypted = ?
    WHERE id = ?
  `).run(
    chat.title,
    chat.description,
    chat.pinnedMessageId ?? null,
    JSON.stringify(chat.memberIds),
    JSON.stringify(chat.pinnedBy),
    JSON.stringify(chat.mutedBy),
    JSON.stringify(chat.unreadBy),
    chat.isEncrypted ? 1 : 0,
    chat.id
  );
}

export function getMessagesGroupedByChat(): Record<string, ChatMessage[]> {
  const rows = db.prepare('SELECT * FROM messages ORDER BY created_at ASC').all() as unknown as MessageRow[];
  const grouped: Record<string, ChatMessage[]> = {};
  for (const row of rows) {
    const msg = rowToMessage(row);
    if (!grouped[msg.chatId]) grouped[msg.chatId] = [];
    grouped[msg.chatId].push(msg);
  }
  return grouped;
}

export function getMessageById(messageId: string): ChatMessage | undefined {
  const row = db.prepare('SELECT * FROM messages WHERE id = ?').get(messageId) as unknown as MessageRow | undefined;
  return row ? rowToMessage(row) : undefined;
}

export function insertMessage(msg: ChatMessage): void {
  db.prepare(`
    INSERT OR IGNORE INTO messages (id, chat_id, sender_id, text, ciphertext, iv, is_encrypted, created_at, edited_at, reply_to_id, forwarded_from_name, reactions_json, attachments_json, poll_json, read_by_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    msg.id,
    msg.chatId,
    msg.senderId,
    msg.text,
    msg.ciphertext ?? null,
    msg.iv ?? null,
    msg.isEncrypted ? 1 : 0,
    msg.createdAt,
    msg.editedAt ?? null,
    msg.replyToId ?? null,
    msg.forwardedFromName ?? null,
    JSON.stringify(msg.reactions ?? []),
    msg.attachments ? JSON.stringify(msg.attachments) : null,
    msg.poll ? JSON.stringify(msg.poll) : null,
    JSON.stringify(msg.readBy ?? [])
  );
}

export function updateMessage(msg: ChatMessage): void {
  db.prepare(`
    UPDATE messages
    SET text = ?, edited_at = ?, reactions_json = ?, poll_json = ?, read_by_json = ?
    WHERE id = ?
  `).run(
    msg.text,
    msg.editedAt ?? null,
    JSON.stringify(msg.reactions ?? []),
    msg.poll ? JSON.stringify(msg.poll) : null,
    JSON.stringify(msg.readBy ?? []),
    msg.id
  );
}

export function deleteMessageById(messageId: string): void {
  db.prepare('DELETE FROM messages WHERE id = ?').run(messageId);
}

export function createSessionForUser(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const now = Date.now();
  const expiresAt = now + 30 * 86_400_000;
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, now, expiresAt);
  return token;
}

export function getUserBySessionToken(token: string): UserProfile | undefined {
  const tokenHash = hashToken(token);
  const row = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: string; expires_at: number } | undefined;
  if (!row || row.expires_at < Date.now()) return undefined;
  return getUserById(row.user_id);
}

export function deleteSessionToken(token: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

export function storeAuthCode(email: string, code: string): void {
  const { hash, salt } = hashSecret(code);
  const expiresAt = Date.now() + 10 * 60_000;
  db.prepare(`
    INSERT INTO auth_codes (email, code_hash, salt, expires_at, attempts)
    VALUES (?, ?, ?, ?, 0)
    ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, salt = excluded.salt, expires_at = excluded.expires_at, attempts = 0
  `).run(email.trim().toLowerCase(), hash, salt, expiresAt);
}

export function verifyAuthCode(email: string, code: string): { ok: boolean; error?: string } {
  const cleanEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM auth_codes WHERE email = ?')
    .get(cleanEmail) as { email: string; code_hash: string; salt: string; expires_at: number; attempts: number } | undefined;

  if (!row) return { ok: false, error: 'Код подтверждения не найден. Запросите новый.' };
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM auth_codes WHERE email = ?').run(cleanEmail);
    return { ok: false, error: 'Срок действия кода истёк. Запросите новый.' };
  }
  if (row.attempts >= 5) {
    return { ok: false, error: 'Слишком много попыток. Запросите новый код.' };
  }

  const valid = verifySecret(code.trim(), row.code_hash, row.salt);
  if (!valid) {
    db.prepare('UPDATE auth_codes SET attempts = attempts + 1 WHERE email = ?').run(cleanEmail);
    return { ok: false, error: 'Неверный код подтверждения.' };
  }

  db.prepare('DELETE FROM auth_codes WHERE email = ?').run(cleanEmail);
  return { ok: true };
}

export function saveUploadedFileRecord(record: {
  id: string;
  uploaderId: string;
  originalName: string;
  mimeType: string;
  size: number;
  storedName: string;
}): void {
  db.prepare(`
    INSERT INTO uploaded_files (id, uploader_id, original_name, mime_type, size, stored_name, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.uploaderId,
    record.originalName,
    record.mimeType,
    record.size,
    record.storedName,
    Date.now()
  );
}

export function getUploadedFileRecord(id: string):
  | {
      id: string;
      uploaderId: string;
      originalName: string;
      mimeType: string;
      size: number;
      storedName: string;
    }
  | undefined {
  const row = db
    .prepare('SELECT * FROM uploaded_files WHERE id = ?')
    .get(id) as
    | {
        id: string;
        uploader_id: string;
        original_name: string;
        mime_type: string;
        size: number;
        stored_name: string;
      }
    | undefined;
  if (!row) return undefined;
  return {
    id: row.id,
    uploaderId: row.uploader_id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: row.size,
    storedName: row.stored_name,
  };
}

export function buildSnapshot(onlineUserIds: string[], typingByChat: Record<string, string[]>): MessengerSnapshot {
  const chats = getAllChats();
  const messages = getMessagesGroupedByChat();
  for (const c of chats) {
    if (!messages[c.id]) messages[c.id] = [];
  }
  return {
    users: getAllUsers(),
    chats,
    messages,
    onlineUserIds,
    typingByChat,
  };
}
