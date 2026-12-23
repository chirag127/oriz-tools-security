/** Hash and HMAC. SHA family uses Web Crypto. MD5 uses a pure implementation. */
import { bytesToBase64, bytesToHex } from './codec';
import { md5 } from './md5';

export type HashAlgo = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
export type HmacAlgo = Exclude<HashAlgo, 'MD5'>;
export type Encoding = 'hex' | 'base64';

export const HASH_ALGOS: { id: HashAlgo; bits: number; note: string }[] = [
  { id: 'SHA-256', bits: 256, note: 'Default choice. Strong and widely supported.' },
  { id: 'SHA-512', bits: 512, note: 'Longer digest. Fast on 64-bit CPUs.' },
  { id: 'SHA-384', bits: 384, note: 'Truncated SHA-512.' },
  { id: 'SHA-1', bits: 160, note: 'Broken for collisions. Legacy checksums only.' },
  { id: 'MD5', bits: 128, note: 'Broken. Use only for file checksums, never for security.' },
];

function encode(bytes: Uint8Array, enc: Encoding): string {
  return enc === 'hex' ? bytesToHex(bytes) : bytesToBase64(bytes);
}

export async function hashBytes(data: Uint8Array, algo: HashAlgo): Promise<Uint8Array> {
  if (algo === 'MD5') return md5(data);
  return new Uint8Array(await crypto.subtle.digest(algo, data as BufferSource));
}

export async function hashText(text: string, algo: HashAlgo, enc: Encoding = 'hex'): Promise<string> {
  return encode(await hashBytes(new TextEncoder().encode(text), algo), enc);
}

export async function hashFile(file: Blob, algo: HashAlgo, enc: Encoding = 'hex'): Promise<string> {
  return encode(await hashBytes(new Uint8Array(await file.arrayBuffer()), algo), enc);
}

export async function hmac(message: string, key: string, algo: HmacAlgo, enc: Encoding = 'hex'): Promise<string> {
  const te = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    te.encode(key) as BufferSource,
    { name: 'HMAC', hash: algo },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, te.encode(message) as BufferSource);
  return encode(new Uint8Array(sig), enc);
}

/** Compare Base64 exactly; ignore case, spaces and a 0x prefix for hexadecimal. */
export function digestsMatch(a: string, b: string, enc: Encoding): boolean {
  if (enc === 'base64') return a.length > 0 && a === b;
  const norm = (s: string) => s.trim().replace(/^0x/i, '').replace(/\s+/g, '').toLowerCase();
  const x = norm(a);
  const y = norm(b);
  return x.length > 0 && x === y;
}
