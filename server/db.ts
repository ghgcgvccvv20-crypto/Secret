import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { createSeedSnapshot } from '../src/shared/seedData.ts';
import type {
  ChatMessage,
  ChatRoom,
  MessengerSnapshot,
  PrivacyLevel,
  PrivacySettings,
  UserProfile,
} from '../src/shared/types.ts';

function resolveProjectRoot(): string {
  const baseDir =
    typeof __dirname !== 'undefined'
      ? __dirname
      : typeof import.meta?.url === 'string'
        ? path.dirname(fileURLToPath(import.meta.url))
        : process.cwd();
  if (fs.existsSync(path.join(baseDir, 'package.json'))) {
    return baseDir;
  }
  const parent = path.resolve(baseDir, '..');
  if (fs.existsSync(path.join(parent, 'package.json'))) {
    return parent;
  }
  return process.cwd();
}

export const ROOT_DIR = resolveProjectRoot();
export const DATA_DIR = path.join(ROOT_DIR, '.data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'telegra.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

interface DbDriver {
  dialect: 'mysql' | 'sqlite';
  queryAll<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

let driverPromise: Promise<DbDriver> | null = null;

async function createDriver(): Promise<DbDriver> {
  const mysqlDb = process.env.MYSQL_DATABASE?.trim();
  const mysqlUser = process.env.MYSQL_USER?.trim();

  if (mysqlDb && mysqlUser) {
    const socketFromEnv = process.env.MYSQL_SOCKET?.trim();
    const socketCandidates = [
      ...(socketFromEnv ? [socketFromEnv] : []),
      '/tmp/mysql.sock',
      '/var/run/mysqld/mysqld.sock',
    ];
    const socketPath = socketCandidates.find((p) => fs.existsSync(p));

    const pool = mysql.createPool({
      host: process.env.MYSQL_HOST?.trim() || 'localhost',
      port: Number(process.env.MYSQL_PORT || 3306),
      ...(socketPath ? { socketPath } : {}),
      user: mysqlUser,
      password: process.env.MYSQL_PASSWORD ?? '',
      database: mysqlDb,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    const ddlStatements = [
      `CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(128) PRIMARY KEY,
        email VARCHAR(191) UNIQUE,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(128) UNIQUE NOT NULL,
        phone VARCHAR(64) NOT NULL DEFAULT '',
        bio TEXT NOT NULL,
        avatar_url TEXT NULL,
        accent_color VARCHAR(32) NOT NULL DEFAULT '#2AABEE',
        public_key_jwk TEXT NULL,
        privacy_last_seen VARCHAR(32) NOT NULL DEFAULT 'everyone',
        privacy_avatar VARCHAR(32) NOT NULL DEFAULT 'everyone',
        privacy_calls VARCHAR(32) NOT NULL DEFAULT 'everyone',
        passcode_hash VARCHAR(255) NULL,
        last_seen BIGINT NOT NULL,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS auth_codes (
        email VARCHAR(191) PRIMARY KEY,
        code_hash VARCHAR(255) NOT NULL,
        salt VARCHAR(64) NOT NULL,
        expires_at BIGINT NOT NULL,
        attempts INT NOT NULL DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS sessions (
        token_hash VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        created_at BIGINT NOT NULL,
        expires_at BIGINT NOT NULL,
        INDEX idx_sessions_user (user_id),
        CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS chats (
        id VARCHAR(128) PRIMARY KEY,
        type VARCHAR(32) NOT NULL,
        title VARCHAR(255) NOT NULL,
        username VARCHAR(128) NULL,
        description TEXT NOT NULL,
        avatar_url TEXT NULL,
        accent_color VARCHAR(32) NOT NULL DEFAULT '#2AABEE',
        verified TINYINT(1) NOT NULL DEFAULT 0,
        is_encrypted TINYINT(1) NOT NULL DEFAULT 0,
        subscriber_count INT NULL,
        pinned_message_id VARCHAR(128) NULL,
        member_ids_json LONGTEXT NOT NULL,
        pinned_by_json LONGTEXT NOT NULL,
        muted_by_json LONGTEXT NOT NULL,
        unread_by_json LONGTEXT NOT NULL,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS messages (
        id VARCHAR(128) PRIMARY KEY,
        chat_id VARCHAR(128) NOT NULL,
        sender_id VARCHAR(128) NOT NULL,
        text LONGTEXT NOT NULL,
        ciphertext LONGTEXT NULL,
        iv VARCHAR(128) NULL,
        is_encrypted TINYINT(1) NOT NULL DEFAULT 0,
        created_at BIGINT NOT NULL,
        edited_at BIGINT NULL,
        reply_to_id VARCHAR(128) NULL,
        forwarded_from_name VARCHAR(255) NULL,
        reactions_json LONGTEXT NOT NULL,
        attachments_json LONGTEXT NULL,
        poll_json LONGTEXT NULL,
        read_by_json LONGTEXT NOT NULL,
        INDEX idx_messages_chat (chat_id, created_at),
        CONSTRAINT fk_messages_chat FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS uploaded_files (
        id VARCHAR(128) PRIMARY KEY,
        uploader_id VARCHAR(128) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(255) NOT NULL,
        size BIGINT NOT NULL,
        stored_name VARCHAR(255) NOT NULL,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ];

    for (const stmt of ddlStatements) {
      await pool.query(stmt);
    }

    return {
      dialect: 'mysql',
      async queryAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
        const [rows] = await pool.query(sql, params);
        return rows as T[];
      },
      async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
        const [rows] = await pool.query(sql, params);
        const list = rows as T[];
        return list[0];
      },
      async execute(sql: string, params: unknown[] = []): Promise<void> {
        await pool.query(sql, params);
      },
    };
  }

  // Local / preview fallback using built-in Node SQLite
  const { DatabaseSync } = await import('node:sqlite');
  const sqlite = new DatabaseSync(DB_PATH);
  sqlite.exec('PRAGMA journal_mode = WAL;');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(`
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

  type SqliteArg = string | number | bigint | Uint8Array | null;
  const bind = (params: unknown[]): SqliteArg[] =>
    params.map((p) => (p === undefined ? null : (p as SqliteArg)));

  return {
    dialect: 'sqlite',
    async queryAll<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      return sqlite.prepare(sql).all(...bind(params)) as unknown as T[];
    },
    async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | undefined> {
      return sqlite.prepare(sql).get(...bind(params)) as unknown as T | undefined;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      sqlite.prepare(sql).run(...bind(params));
    },
  };
}

async function getDb(): Promise<DbDriver> {
  if (!driverPromise) {
    driverPromise = createDriver();
  }
  return driverPromise;
}

export async function getDatabaseDialect(): Promise<'mysql' | 'sqlite'> {
  const db = await getDb();
  return db.dialect;
}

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
    lastSeen: Number(row.last_seen),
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
    subscriberCount:
      row.subscriber_count !== null && row.subscriber_count !== undefined
        ? Number(row.subscriber_count)
        : undefined,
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
    createdAt: Number(row.created_at),
    editedAt: row.edited_at ? Number(row.edited_at) : undefined,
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

export async function seedDatabaseIfEmpty(): Promise<void> {
  const db = await getDb();
  const countRow = await db.queryOne<{ cnt: number }>('SELECT COUNT(*) as cnt FROM users');
  if (countRow && Number(countRow.cnt) > 0) return;

  const seed = createSeedSnapshot();
  for (const u of seed.users) {
    await db.execute(
      `INSERT INTO users (id, email, name, username, phone, bio, avatar_url, accent_color, last_seen, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        u.email ?? `${u.id}@telegra.local`,
        u.name,
        u.username.toLowerCase(),
        u.phone,
        u.bio,
        u.avatarUrl ?? null,
        u.accentColor,
        u.lastSeen,
        Date.now(),
      ]
    );
  }

  for (const c of seed.chats) {
    await db.execute(
      `INSERT INTO chats (id, type, title, username, description, avatar_url, accent_color, verified, is_encrypted, subscriber_count, pinned_message_id, member_ids_json, pinned_by_json, muted_by_json, unread_by_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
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
        Date.now(),
      ]
    );
  }

  for (const chatId of Object.keys(seed.messages)) {
    for (const m of seed.messages[chatId]) {
      await db.execute(
        `INSERT INTO messages (id, chat_id, sender_id, text, created_at, edited_at, reply_to_id, forwarded_from_name, reactions_json, attachments_json, poll_json, read_by_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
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
          JSON.stringify(m.readBy ?? []),
        ]
      );
    }
  }
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const db = await getDb();
  const rows = await db.queryAll<UserRow>('SELECT * FROM users ORDER BY created_at ASC');
  return rows.map(rowToUser);
}

export async function getUserById(userId: string): Promise<UserProfile | undefined> {
  const db = await getDb();
  const row = await db.queryOne<UserRow>('SELECT * FROM users WHERE id = ?', [userId]);
  return row ? rowToUser(row) : undefined;
}

export async function getUserByEmail(email: string): Promise<UserProfile | undefined> {
  const db = await getDb();
  const row = await db.queryOne<UserRow>(
    'SELECT * FROM users WHERE LOWER(email) = LOWER(?)',
    [email.trim()]
  );
  return row ? rowToUser(row) : undefined;
}

export async function searchUsersInDb(query: string): Promise<UserProfile[]> {
  const db = await getDb();
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const withoutAt = clean.startsWith('@') ? clean.slice(1) : clean;
  const pattern = `%${withoutAt}%`;
  const rows = await db.queryAll<UserRow>(
    'SELECT * FROM users WHERE LOWER(username) LIKE ? OR LOWER(name) LIKE ? ORDER BY name ASC LIMIT 20',
    [pattern, pattern]
  );
  return rows.map(rowToUser);
}

export async function saveUserProfile(
  userId: string,
  updates: {
    name?: string;
    username?: string;
    bio?: string;
    avatarUrl?: string;
    publicKeyJwk?: string;
  }
): Promise<UserProfile | undefined> {
  const db = await getDb();
  const existing = await getUserById(userId);
  if (!existing) return undefined;

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  let nextUsername =
    updates.username !== undefined ? updates.username.trim().toLowerCase() : existing.username;
  if (nextUsername && !nextUsername.startsWith('@')) {
    nextUsername = `@${nextUsername}`;
  }
  const nextBio = updates.bio !== undefined ? updates.bio.trim() : existing.bio;
  const nextAvatar =
    updates.avatarUrl !== undefined ? updates.avatarUrl : existing.avatarUrl ?? null;
  const nextKey =
    updates.publicKeyJwk !== undefined ? updates.publicKeyJwk : existing.publicKeyJwk ?? null;

  await db.execute(
    `UPDATE users
     SET name = ?, username = ?, bio = ?, avatar_url = ?, public_key_jwk = ?
     WHERE id = ?`,
    [nextName, nextUsername, nextBio, nextAvatar, nextKey, userId]
  );

  return getUserById(userId);
}

export async function saveUserPrivacy(
  userId: string,
  privacy: PrivacySettings,
  newPasscode?: string | null
): Promise<UserProfile | undefined> {
  const db = await getDb();
  if (newPasscode !== undefined) {
    const encoded = newPasscode
      ? (() => {
          const { hash, salt } = hashSecret(newPasscode);
          return `${salt}:${hash}`;
        })()
      : null;
    await db.execute(
      `UPDATE users
       SET privacy_last_seen = ?, privacy_avatar = ?, privacy_calls = ?, passcode_hash = ?
       WHERE id = ?`,
      [privacy.lastSeen, privacy.avatar, privacy.calls, encoded, userId]
    );
  } else {
    await db.execute(
      `UPDATE users
       SET privacy_last_seen = ?, privacy_avatar = ?, privacy_calls = ?
       WHERE id = ?`,
      [privacy.lastSeen, privacy.avatar, privacy.calls, userId]
    );
  }
  return getUserById(userId);
}

export async function verifyUserPasscode(userId: string, passcode: string): Promise<boolean> {
  const db = await getDb();
  const row = await db.queryOne<{ passcode_hash: string | null }>(
    'SELECT passcode_hash FROM users WHERE id = ?',
    [userId]
  );
  if (!row || !row.passcode_hash) return true;
  const [salt, hash] = row.passcode_hash.split(':');
  if (!salt || !hash) return false;
  return verifySecret(passcode, hash, salt);
}

export async function createEmailUser(input: {
  email: string;
  name: string;
  username: string;
  avatarUrl?: string;
}): Promise<UserProfile> {
  const db = await getDb();
  const now = Date.now();
  const id = `u_${crypto.randomBytes(6).toString('hex')}`;
  const cleanEmail = input.email.trim().toLowerCase();
  let cleanUsername = input.username.trim().toLowerCase().replace(/[^a-z0-9_@]/g, '');
  if (!cleanUsername.startsWith('@')) cleanUsername = `@${cleanUsername}`;
  if (cleanUsername.length < 3) {
    cleanUsername = `@user_${id.slice(2, 7)}`;
  }

  const dup = await db.queryOne<{ id: string }>(
    'SELECT id FROM users WHERE LOWER(username) = LOWER(?)',
    [cleanUsername]
  );
  if (dup) {
    cleanUsername = `${cleanUsername}_${id.slice(2, 5)}`;
  }

  const palette = ['#2AABEE', '#0EA5E9', '#6366F1', '#10B981', '#F59E0B', '#EC4899'];
  const accentColor = palette[Math.floor(Math.random() * palette.length)];

  await db.execute(
    `INSERT INTO users (id, email, name, username, phone, bio, avatar_url, accent_color, last_seen, created_at)
     VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?)`,
    [
      id,
      cleanEmail,
      input.name.trim(),
      cleanUsername,
      'В сети через Телегра',
      input.avatarUrl ?? null,
      accentColor,
      now,
      now,
    ]
  );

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
  await saveNewChat(savedChat);

  const publicRooms = await db.queryAll<ChatRow>(
    "SELECT * FROM chats WHERE id IN ('chat_product', 'chat_arch')"
  );
  for (const row of publicRooms) {
    const chat = rowToChat(row);
    if (!chat.memberIds.includes(id)) {
      chat.memberIds.push(id);
      await updateChat(chat);
    }
  }

  const created = await getUserById(id);
  return created!;
}

export async function getAllChats(): Promise<ChatRoom[]> {
  const db = await getDb();
  const rows = await db.queryAll<ChatRow>('SELECT * FROM chats ORDER BY created_at DESC');
  return rows.map(rowToChat);
}

export async function getChatById(chatId: string): Promise<ChatRoom | undefined> {
  const db = await getDb();
  const row = await db.queryOne<ChatRow>('SELECT * FROM chats WHERE id = ?', [chatId]);
  return row ? rowToChat(row) : undefined;
}

export async function saveNewChat(chat: ChatRoom): Promise<void> {
  const db = await getDb();
  const prefix = db.dialect === 'mysql' ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
  await db.execute(
    `${prefix} chats (id, type, title, username, description, avatar_url, accent_color, verified, is_encrypted, subscriber_count, pinned_message_id, member_ids_json, pinned_by_json, muted_by_json, unread_by_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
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
      Date.now(),
    ]
  );
}

export async function updateChat(chat: ChatRoom): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE chats
     SET title = ?, description = ?, pinned_message_id = ?, member_ids_json = ?, pinned_by_json = ?, muted_by_json = ?, unread_by_json = ?, is_encrypted = ?
     WHERE id = ?`,
    [
      chat.title,
      chat.description,
      chat.pinnedMessageId ?? null,
      JSON.stringify(chat.memberIds),
      JSON.stringify(chat.pinnedBy),
      JSON.stringify(chat.mutedBy),
      JSON.stringify(chat.unreadBy),
      chat.isEncrypted ? 1 : 0,
      chat.id,
    ]
  );
}

export async function getMessagesGroupedByChat(): Promise<Record<string, ChatMessage[]>> {
  const db = await getDb();
  const rows = await db.queryAll<MessageRow>('SELECT * FROM messages ORDER BY created_at ASC');
  const grouped: Record<string, ChatMessage[]> = {};
  for (const row of rows) {
    const msg = rowToMessage(row);
    if (!grouped[msg.chatId]) grouped[msg.chatId] = [];
    grouped[msg.chatId].push(msg);
  }
  return grouped;
}

export async function getMessageById(messageId: string): Promise<ChatMessage | undefined> {
  const db = await getDb();
  const row = await db.queryOne<MessageRow>('SELECT * FROM messages WHERE id = ?', [messageId]);
  return row ? rowToMessage(row) : undefined;
}

export async function insertMessage(msg: ChatMessage): Promise<void> {
  const db = await getDb();
  const prefix = db.dialect === 'mysql' ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
  await db.execute(
    `${prefix} messages (id, chat_id, sender_id, text, ciphertext, iv, is_encrypted, created_at, edited_at, reply_to_id, forwarded_from_name, reactions_json, attachments_json, poll_json, read_by_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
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
      JSON.stringify(msg.readBy ?? []),
    ]
  );
}

export async function updateMessage(msg: ChatMessage): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE messages
     SET text = ?, edited_at = ?, reactions_json = ?, poll_json = ?, read_by_json = ?
     WHERE id = ?`,
    [
      msg.text,
      msg.editedAt ?? null,
      JSON.stringify(msg.reactions ?? []),
      msg.poll ? JSON.stringify(msg.poll) : null,
      JSON.stringify(msg.readBy ?? []),
      msg.id,
    ]
  );
}

export async function deleteMessageById(messageId: string): Promise<void> {
  const db = await getDb();
  await db.execute('DELETE FROM messages WHERE id = ?', [messageId]);
}

export async function createSessionForUser(userId: string): Promise<string> {
  const db = await getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const now = Date.now();
  const expiresAt = now + 30 * 86_400_000;
  await db.execute(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    [tokenHash, userId, now, expiresAt]
  );
  return token;
}

export async function getUserBySessionToken(token: string): Promise<UserProfile | undefined> {
  const db = await getDb();
  const tokenHash = hashToken(token);
  const row = await db.queryOne<{ user_id: string; expires_at: number }>(
    'SELECT user_id, expires_at FROM sessions WHERE token_hash = ?',
    [tokenHash]
  );
  if (!row || Number(row.expires_at) < Date.now()) return undefined;
  return getUserById(row.user_id);
}

export async function deleteSessionToken(token: string): Promise<void> {
  const db = await getDb();
  await db.execute('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
}

export async function storeAuthCode(email: string, code: string): Promise<void> {
  const db = await getDb();
  const { hash, salt } = hashSecret(code);
  const expiresAt = Date.now() + 10 * 60_000;
  const cleanEmail = email.trim().toLowerCase();

  if (db.dialect === 'mysql') {
    await db.execute(
      `INSERT INTO auth_codes (email, code_hash, salt, expires_at, attempts)
       VALUES (?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), salt = VALUES(salt), expires_at = VALUES(expires_at), attempts = 0`,
      [cleanEmail, hash, salt, expiresAt]
    );
  } else {
    await db.execute(
      `INSERT INTO auth_codes (email, code_hash, salt, expires_at, attempts)
       VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, salt = excluded.salt, expires_at = excluded.expires_at, attempts = 0`,
      [cleanEmail, hash, salt, expiresAt]
    );
  }
}

export async function verifyAuthCode(
  email: string,
  code: string
): Promise<{ ok: boolean; error?: string }> {
  const db = await getDb();
  const cleanEmail = email.trim().toLowerCase();
  const row = await db.queryOne<{
    email: string;
    code_hash: string;
    salt: string;
    expires_at: number;
    attempts: number;
  }>('SELECT * FROM auth_codes WHERE email = ?', [cleanEmail]);

  if (!row) return { ok: false, error: 'Код подтверждения не найден. Запросите новый.' };
  if (Number(row.expires_at) < Date.now()) {
    await db.execute('DELETE FROM auth_codes WHERE email = ?', [cleanEmail]);
    return { ok: false, error: 'Срок действия кода истёк. Запросите новый.' };
  }
  if (Number(row.attempts) >= 5) {
    return { ok: false, error: 'Слишком много попыток. Запросите новый код.' };
  }

  const valid = verifySecret(code.trim(), row.code_hash, row.salt);
  if (!valid) {
    await db.execute('UPDATE auth_codes SET attempts = attempts + 1 WHERE email = ?', [
      cleanEmail,
    ]);
    return { ok: false, error: 'Неверный код подтверждения.' };
  }

  await db.execute('DELETE FROM auth_codes WHERE email = ?', [cleanEmail]);
  return { ok: true };
}

export async function saveUploadedFileRecord(record: {
  id: string;
  uploaderId: string;
  originalName: string;
  mimeType: string;
  size: number;
  storedName: string;
}): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO uploaded_files (id, uploader_id, original_name, mime_type, size, stored_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.uploaderId,
      record.originalName,
      record.mimeType,
      record.size,
      record.storedName,
      Date.now(),
    ]
  );
}

export async function getUploadedFileRecord(id: string): Promise<
  | {
      id: string;
      uploaderId: string;
      originalName: string;
      mimeType: string;
      size: number;
      storedName: string;
    }
  | undefined
> {
  const db = await getDb();
  const row = await db.queryOne<{
    id: string;
    uploader_id: string;
    original_name: string;
    mime_type: string;
    size: number;
    stored_name: string;
  }>('SELECT * FROM uploaded_files WHERE id = ?', [id]);
  if (!row) return undefined;
  return {
    id: row.id,
    uploaderId: row.uploader_id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: Number(row.size),
    storedName: row.stored_name,
  };
}

export async function buildSnapshot(
  onlineUserIds: string[],
  typingByChat: Record<string, string[]>
): Promise<MessengerSnapshot> {
  const [chats, messages, users] = await Promise.all([
    getAllChats(),
    getMessagesGroupedByChat(),
    getAllUsers(),
  ]);
  for (const c of chats) {
    if (!messages[c.id]) messages[c.id] = [];
  }
  return {
    users,
    chats,
    messages,
    onlineUserIds,
    typingByChat,
  };
}
