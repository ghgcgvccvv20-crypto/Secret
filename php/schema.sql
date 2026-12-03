SET NAMES utf8mb4;
CREATE TABLE IF NOT EXISTS users (
 id VARCHAR(128) PRIMARY KEY, email VARCHAR(191) NULL UNIQUE, name VARCHAR(255) NOT NULL,
 username VARCHAR(128) NOT NULL UNIQUE, phone VARCHAR(64) NOT NULL DEFAULT '', bio TEXT NOT NULL,
 avatar_url TEXT NULL, accent_color VARCHAR(32) NOT NULL DEFAULT '#2AABEE', public_key_jwk LONGTEXT NULL,
 privacy_last_seen VARCHAR(32) NOT NULL DEFAULT 'everyone', privacy_avatar VARCHAR(32) NOT NULL DEFAULT 'everyone',
 privacy_calls VARCHAR(32) NOT NULL DEFAULT 'everyone', passcode_hash VARCHAR(255) NULL,
 last_seen BIGINT NOT NULL, created_at BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS auth_codes (
 email VARCHAR(191) PRIMARY KEY, code_hash VARCHAR(255) NOT NULL, salt VARCHAR(64) NOT NULL,
 expires_at BIGINT NOT NULL, attempts INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS sessions (
 token_hash VARCHAR(128) PRIMARY KEY, user_id VARCHAR(128) NOT NULL, created_at BIGINT NOT NULL,
 expires_at BIGINT NOT NULL, INDEX idx_sessions_user(user_id),
 CONSTRAINT fk_sessions_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS chats (
 id VARCHAR(128) PRIMARY KEY, type VARCHAR(32) NOT NULL, title VARCHAR(255) NOT NULL,
 username VARCHAR(128) NULL, description TEXT NOT NULL, avatar_url TEXT NULL,
 accent_color VARCHAR(32) NOT NULL DEFAULT '#2AABEE', verified TINYINT(1) NOT NULL DEFAULT 0,
 is_encrypted TINYINT(1) NOT NULL DEFAULT 0, subscriber_count INT NULL, pinned_message_id VARCHAR(128) NULL,
 member_ids_json LONGTEXT NOT NULL, pinned_by_json LONGTEXT NOT NULL, muted_by_json LONGTEXT NOT NULL,
 unread_by_json LONGTEXT NOT NULL, created_at BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS messages (
 id VARCHAR(128) PRIMARY KEY, chat_id VARCHAR(128) NOT NULL, sender_id VARCHAR(128) NOT NULL,
 text LONGTEXT NOT NULL, ciphertext LONGTEXT NULL, iv VARCHAR(128) NULL, is_encrypted TINYINT(1) NOT NULL DEFAULT 0,
 created_at BIGINT NOT NULL, edited_at BIGINT NULL, reply_to_id VARCHAR(128) NULL, forwarded_from_name VARCHAR(255) NULL,
 reactions_json LONGTEXT NOT NULL, attachments_json LONGTEXT NULL, poll_json LONGTEXT NULL, read_by_json LONGTEXT NOT NULL,
 INDEX idx_messages_chat(chat_id,created_at),
 CONSTRAINT fk_messages_chat FOREIGN KEY(chat_id) REFERENCES chats(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS uploaded_files (
 id VARCHAR(128) PRIMARY KEY, uploader_id VARCHAR(128) NOT NULL, original_name VARCHAR(255) NOT NULL,
 mime_type VARCHAR(255) NOT NULL, size BIGINT NOT NULL, stored_name VARCHAR(255) NOT NULL, created_at BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS realtime_events (
 seq BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, target_user_id VARCHAR(128) NULL,
 event_json LONGTEXT NOT NULL, created_at BIGINT NOT NULL, INDEX idx_realtime_target_seq(target_user_id,seq)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS user_presence (
 user_id VARCHAR(128) PRIMARY KEY, last_ping BIGINT NOT NULL,
 INDEX idx_presence_ping(last_ping)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS typing_state (
 chat_id VARCHAR(128) NOT NULL, user_id VARCHAR(128) NOT NULL, updated_at BIGINT NOT NULL,
 PRIMARY KEY(chat_id,user_id), INDEX idx_typing_updated(updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
