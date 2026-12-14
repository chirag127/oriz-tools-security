/**
 * AES-256-GCM with a PBKDF2 key. Output layout:
 * "ORZ1" (4 bytes) + salt (16) + iv (12) + ciphertext with the GCM tag.
 */
import { base64ToBytes, bytesToBase64 } from './codec';

const MAGIC = new TextEncoder().encode('ORZ1');
const SALT_LEN = 16;
const IV_LEN = 12;
export const PBKDF2_ITERATIONS = 310_000;

async function deriveKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password) as BufferSource,
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptBytes(
  data: Uint8Array,
  password: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<Uint8Array> {
  if (!password) throw new Error('Enter a password');
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));
  const key = await deriveKey(password, salt, iterations);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, data as BufferSource),
  );
  const out = new Uint8Array(MAGIC.length + SALT_LEN + IV_LEN + ct.length);
  out.set(MAGIC, 0);
  out.set(salt, MAGIC.length);
  out.set(iv, MAGIC.length + SALT_LEN);
  out.set(ct, MAGIC.length + SALT_LEN + IV_LEN);
  return out;
}

export async function decryptBytes(
  blob: Uint8Array,
  password: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<Uint8Array> {
  if (!password) throw new Error('Enter a password');
  const header = MAGIC.length + SALT_LEN + IV_LEN;
  if (blob.length < header + 16) throw new Error('Data is too short to be an ORIZ encrypted payload');
  for (let i = 0; i < MAGIC.length; i++) {
    if (blob[i] !== MAGIC[i]) throw new Error('Not an ORIZ encrypted payload');
  }
  const salt = blob.slice(MAGIC.length, MAGIC.length + SALT_LEN);
  const iv = blob.slice(MAGIC.length + SALT_LEN, header);
  const ct = blob.slice(header);
  const key = await deriveKey(password, salt, iterations);
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, ct as BufferSource),
    );
  } catch {
    throw new Error('Wrong password or the data was changed');
  }
}

export async function encryptText(text: string, password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  return bytesToBase64(await encryptBytes(new TextEncoder().encode(text), password, iterations));
}

export async function decryptText(payload: string, password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(payload);
  } catch {
    throw new Error('Input is not valid base64');
  }
  return new TextDecoder().decode(await decryptBytes(bytes, password, iterations));
}
