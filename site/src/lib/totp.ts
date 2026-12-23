/** TOTP (RFC 6238) and HOTP (RFC 4226) with Web Crypto. */
import { base32ToBytes, bytesToBase32 } from './codec';

export type TotpAlgo = 'SHA-1' | 'SHA-256' | 'SHA-512';

export interface TotpOpts {
  /** Unix time in milliseconds. Defaults to now. */
  time?: number;
  period?: number;
  digits?: number;
  algo?: TotpAlgo;
}

export async function hotp(key: Uint8Array, counter: number, digits = 6, algo: TotpAlgo = 'SHA-1'): Promise<string> {
  if (digits < 6 || digits > 10) throw new Error('Digits must be between 6 and 10');
  const msg = new ArrayBuffer(8);
  const view = new DataView(msg);
  view.setUint32(0, Math.floor(counter / 0x100000000));
  view.setUint32(4, counter >>> 0);
  const k = await crypto.subtle.importKey('raw', key as BufferSource, { name: 'HMAC', hash: algo }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, msg));
  const offset = (mac[mac.length - 1] as number) & 0x0f;
  const bin =
    (((mac[offset] as number) & 0x7f) << 24) |
    ((mac[offset + 1] as number) << 16) |
    ((mac[offset + 2] as number) << 8) |
    (mac[offset + 3] as number);
  return String(bin % 10 ** digits).padStart(digits, '0');
}

export async function totp(secretBase32: string, opts: TotpOpts = {}): Promise<string> {
  const { time = Date.now(), period = 30, digits = 6, algo = 'SHA-1' } = opts;
  if (period < 1) throw new Error('Period must be at least 1 second');
  const counter = Math.floor(time / 1000 / period);
  return hotp(base32ToBytes(secretBase32), counter, digits, algo);
}

export function secondsRemaining(time: number = Date.now(), period = 30): number {
  return period - (Math.floor(time / 1000) % period);
}

export interface OtpAuthUri {
  secret: string;
  period?: number;
  digits?: number;
  algo?: TotpAlgo;
  issuer?: string;
  account?: string;
}

/** Parse an otpauth://totp/... URI. Returns null when the text is not such a URI. */
export function parseOtpAuth(text: string): OtpAuthUri | null {
  const t = text.trim();
  if (!/^otpauth:\/\/totp\//i.test(t)) return null;
  let url: URL;
  let label: string;
  try {
    url = new URL(t);
    label = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
  } catch {
    return null;
  }
  const secret = url.searchParams.get('secret');
  if (!secret) return null;
  const algoRaw = (url.searchParams.get('algorithm') ?? 'SHA1')
    .toUpperCase()
    .replace('SHA', 'SHA-')
    .replace('SHA--', 'SHA-');
  const algo: TotpAlgo = algoRaw === 'SHA-256' || algoRaw === 'SHA-512' ? algoRaw : 'SHA-1';
  const [labelIssuer, labelAccount] = label.includes(':') ? label.split(/:(.*)/s) : [undefined, label];
  return {
    secret,
    algo,
    period: Number(url.searchParams.get('period')) || 30,
    digits: Number(url.searchParams.get('digits')) || 6,
    issuer: url.searchParams.get('issuer') ?? labelIssuer ?? undefined,
    account: (labelAccount ?? '').trim() || undefined,
  };
}

/** A new random 160-bit secret in base32. */
export function generateSecret(bytes = 20): string {
  return bytesToBase32(crypto.getRandomValues(new Uint8Array(bytes)));
}
