# PHP + MySQL backend

This branch keeps the React/TypeScript frontend and replaces the Node/Express server with PHP. SQLite is not supported.

## Requirements

- PHP 8.1+ with PDO and pdo_mysql
- MySQL 8.0+ or compatible MariaDB
- Apache with mod_rewrite and PHP-FPM/mod_php
- Node.js only to build the existing React frontend
- Composer for SMTP mail via PHPMailer

## Installation

1. Create a MySQL database and user with utf8mb4_unicode_ci collation.
2. Copy php/config.example.php to php/config.local.php and fill in database credentials, SMTP and optional Gemini key. The PHP runtime loads this file through php/config.php. Never commit config.local.php.
3. Run composer install --no-dev --optimize-autoloader.
4. Run php php/install.php from the repository root. This creates the MySQL schema and inserts demo data only when users is empty.
5. Build the unchanged React frontend: npm ci && npm run build.
6. Point the domain document root to this repository root (the folder containing index.php and .htaccess). Upload the complete repository contents, including the built dist/ folder. Ensure storage/uploads is writable by PHP and not directly web-accessible. On shared hosting, use the PHP website mode; DEFAULT_APP_PORT and Node.js application variables are not used by this PHP/Apache deployment.
7. Confirm /api/health returns ok=true and db=mysql.

## Compatibility notes

- The frontend keeps the existing /api/* contract and HTTP long-polling fallback.
- Real-time events are stored in MySQL, so they are shared across PHP-FPM workers and shared hosting instances using the same database.
- WebRTC media remains peer-to-peer in the browser; PHP relays call signaling events only.
- E2E message encryption remains in the existing browser Web Crypto implementation. Private keys remain in browser localStorage.
- Node is required only for the existing Vite build, not to serve requests. The .htaccess does not start Passenger/Node.
- For production, set allow_demo_user_switch to false after moving to authenticated accounts. Demo switching remains available as a development compatibility mode.
- Do not point the web server at the php/ directory. The project root is the document root.

## Verification checklist

Test health, request-code and verify-code, logout/session, snapshot, search, privacy/passcode, upload/download, sending/editing/deleting messages, reactions, polls, chat creation, presence, and call signaling from two browser sessions. Test on the actual hosting account because SMTP, PHP limits, long polling, and rewrite behavior depend on its configuration.


For uploads, set PHP post_max_size to at least 32M and memory_limit to a suitable value. If your hosting panel allows per-directory PHP settings, apply them for this document root. Existing Node-generated dist files are build artifacts and are not committed; build them before deployment. Legacy Node scrypt passcodes are verified during the first passcode check and upgraded to PHP password_hash automatically.
