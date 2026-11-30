import { describe, test, expect } from 'vitest';
import { deriveSharedAesKey, encryptText, decryptText } from '../utils/e2ee';

async function createEcdhPair() {
  const pair = await window.crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey']
  );
  return {
    publicKey: await window.crypto.subtle.exportKey('jwk', pair.publicKey),
    privateKey: await window.crypto.subtle.exportKey('jwk', pair.privateKey),
  };
}

describe('Web Crypto E2EE Utilities', () => {
  test('derives matching shared AES-GCM keys for Alice & Bob and decrypts ciphertext', async () => {
    const alice = await createEcdhPair();
    const bob = await createEcdhPair();

    const aliceSharedKey = await deriveSharedAesKey(alice.privateKey, bob.publicKey);
    const bobSharedKey = await deriveSharedAesKey(bob.privateKey, alice.publicKey);

    const secretText = 'Top secret E2EE message!';
    const { ciphertext, iv } = await encryptText(secretText, aliceSharedKey);

    expect(ciphertext).not.toBe(secretText);
    expect(iv).toBeTruthy();

    const decrypted = await decryptText(ciphertext, iv, bobSharedKey);
    expect(decrypted).toBe(secretText);
  });

  test('returns graceful fallback when decrypting with a wrong key', async () => {
    const alice = await createEcdhPair();
    const bob = await createEcdhPair();
    const eve = await createEcdhPair();

    const aliceBobKey = await deriveSharedAesKey(alice.privateKey, bob.publicKey);
    const eveBobKey = await deriveSharedAesKey(eve.privateKey, bob.publicKey);

    const { ciphertext, iv } = await encryptText('Private note', aliceBobKey);
    const wrongResult = await decryptText(ciphertext, iv, eveBobKey);

    expect(wrongResult).toBe('🔒 Encrypted with an earlier key');
  });
});
