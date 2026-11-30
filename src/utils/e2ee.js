import axios from 'axios';

const STORAGE_PREFIX = 'e2ee_keys_';

function toBase64(bytes) {
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    binary += String.fromCharCode(arr[i]);
  }
  return btoa(binary);
}

function fromBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates an ECDH P-256 identity key pair if not stored locally yet,
 * persists it in localStorage, and uploads the public key to the server.
 */
export async function ensureIdentityKeys(userId, apiBaseUrl) {
  if (!userId || !window.crypto?.subtle) return null;

  const storageKey = `${STORAGE_PREFIX}${userId}`;
  const existing = localStorage.getItem(storageKey);

  if (existing) {
    const parsed = JSON.parse(existing);
    try {
      await axios.put(`${apiBaseUrl}/chat/user/public-key`, {
        publicKey: JSON.stringify(parsed.publicKey),
      });
    } catch {
      // Non-fatal if offline or already synced
    }
    return parsed;
  }

  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey']
  );

  const publicKey = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  const privateKey = await window.crypto.subtle.exportKey('jwk', keyPair.privateKey);
  const stored = { publicKey, privateKey };

  localStorage.setItem(storageKey, JSON.stringify(stored));

  await axios.put(`${apiBaseUrl}/chat/user/public-key`, {
    publicKey: JSON.stringify(publicKey),
  });

  return stored;
}

/**
 * Derives a shared AES-256-GCM symmetric key from our private JWK and peer's public JWK.
 */
export async function deriveSharedAesKey(myPrivateJwk, peerPublicJwkInput) {
  if (!myPrivateJwk || !peerPublicJwkInput || !window.crypto?.subtle) return null;

  const peerJwk =
    typeof peerPublicJwkInput === 'string' ? JSON.parse(peerPublicJwkInput) : peerPublicJwkInput;

  const privateKey = await window.crypto.subtle.importKey(
    'jwk',
    myPrivateJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveKey']
  );

  const publicKey = await window.crypto.subtle.importKey(
    'jwk',
    peerJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  return window.crypto.subtle.deriveKey(
    { name: 'ECDH', public: publicKey },
    privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts plaintext using AES-256-GCM with a random 12-byte IV.
 */
export async function encryptText(plaintext, aesKey) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoded
  );

  return {
    ciphertext: toBase64(new Uint8Array(encryptedBuffer)),
    iv: toBase64(iv),
  };
}

/**
 * Decrypts AES-256-GCM ciphertext. Returns a fallback label if decryption fails.
 */
export async function decryptText(ciphertext, iv, aesKey) {
  if (!aesKey || !ciphertext || !iv) {
    return '🔒 Encrypted message';
  }
  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(iv) },
      aesKey,
      fromBase64(ciphertext)
    );
    return new TextDecoder().decode(decryptedBuffer);
  } catch {
    return '🔒 Encrypted with an earlier key';
  }
}

export async function fetchPeerPublicKey(peerId, apiBaseUrl) {
  if (!peerId) return '';
  try {
    const res = await axios.get(`${apiBaseUrl}/chat/users`);
    const peer = res.data?.users?.find((u) => u._id === peerId);
    return peer?.publicKey || '';
  } catch {
    return '';
  }
}

export async function decryptMessageList(messages, aesKey) {
  return Promise.all(
    messages.map(async (msg) => {
      if (!msg.encrypted || !msg.iv) return msg;
      const plaintext = await decryptText(msg.content, msg.iv, aesKey);
      return { ...msg, content: plaintext };
    })
  );
}
