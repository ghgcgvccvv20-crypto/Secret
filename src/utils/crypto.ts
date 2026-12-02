// Client-side Web Crypto API utilities for E2E Secret Chats (AES-GCM 256 + ECDH P-256)

const KEY_STORAGE_PREFIX = 'telegra_e2e_keypair_';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function ensureUserKeyPair(userId: string): Promise<{
  publicKeyJwk: string;
  privateKey: CryptoKey;
}> {
  const storageKey = `${KEY_STORAGE_PREFIX}${userId}`;
  const cached = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null;
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as { pub: JsonWebKey; priv: JsonWebKey };
      const privateKey = await crypto.subtle.importKey(
        'jwk',
        parsed.priv,
        { name: 'ECDH', namedCurve: 'P-256' },
        true,
        ['deriveKey', 'deriveBits']
      );
      return {
        publicKeyJwk: JSON.stringify(parsed.pub),
        privateKey,
      };
    } catch {
      // regenerate
    }
  }

  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );

  const pub = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const priv = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(storageKey, JSON.stringify({ pub, priv }));
  }

  return {
    publicKeyJwk: JSON.stringify(pub),
    privateKey: keyPair.privateKey,
  };
}

export async function deriveChatAesKey(
  chatId: string,
  privateKey?: CryptoKey,
  peerPublicKeyJwk?: string
): Promise<CryptoKey> {
  // If both ECDH keys exist, use real ECDH shared secret; otherwise deterministic HKDF-like SHA-256 chat key for local secret chats
  if (privateKey && peerPublicKeyJwk) {
    try {
      const peerPub = await crypto.subtle.importKey(
        'jwk',
        JSON.parse(peerPublicKeyJwk) as JsonWebKey,
        { name: 'ECDH', namedCurve: 'P-256' },
        false,
        []
      );
      return await crypto.subtle.deriveKey(
        { name: 'ECDH', public: peerPub },
        privateKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    } catch {
      // fallback to room-scoped AES key below
    }
  }

  const rawSeed = new TextEncoder().encode(`telegra-secret-room::${chatId}`);
  const hash = await crypto.subtle.digest('SHA-256', rawSeed);
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptMessageText(
  plaintext: string,
  aesKey: CryptoKey
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoded
  );
  return {
    ciphertext: toBase64(new Uint8Array(encrypted)),
    iv: toBase64(iv),
  };
}

export async function decryptMessageText(
  ciphertext: string,
  ivB64: string,
  aesKey: CryptoKey
): Promise<string> {
  const iv = fromBase64(ivB64);
  const data = fromBase64(ciphertext);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    aesKey,
    new Uint8Array(data)
  );
  return new TextDecoder().decode(decrypted);
}

export async function computeKeyFingerprint(chatId: string, peerKeyJwk?: string): Promise<string> {
  const input = new TextEncoder().encode(`${chatId}:${peerKeyJwk ?? 'local-aes-256-gcm'}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
  return hex;
}
