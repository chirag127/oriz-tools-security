import { describe, expect, it } from 'vitest';
import { base32ToBytes, bytesToBase32, bytesToHex } from '../src/lib/codec';
import { decryptText, encryptText } from '../src/lib/encrypt';
import { digestsMatch, hashText, hmac } from '../src/lib/hash';
import { md5 } from '../src/lib/md5';
import { buildPool, estimateStrength, generatePassword } from '../src/lib/password';
import { hotp, parseOtpAuth, totp } from '../src/lib/totp';

describe('password generator', () => {
  const base = { length: 24, lower: true, upper: true, digits: true, symbols: true };
  it('makes the requested length', () => expect(generatePassword(base)).toHaveLength(24));
  it('uses only digits when asked', () => expect(generatePassword({ ...base, lower: false, upper: false, symbols: false })).toMatch(/^\d{24}$/));
  it('includes every selected set', () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword({ ...base, length: 4 });
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/\d/);
      expect(p).toMatch(/[^a-zA-Z0-9]/);
    }
  });
  it('drops look-alike characters', () => expect(buildPool({ ...base, noAmbiguous: true })).not.toMatch(/[O0Il1|]/));
  it('throws with no sets', () =>
    expect(() => generatePassword({ ...base, lower: false, upper: false, digits: false, symbols: false })).toThrow());
});

describe('password strength', () => {
  it('rates common passwords very weak', () => expect(estimateStrength('password').label).toBe('very weak'));
  it('rates a long random password strong', () => expect(estimateStrength('k9$Tq!x2Zp#Lm8vR4wYb').score).toBeGreaterThanOrEqual(3));
  it('warns about sequences', () => expect(estimateStrength('abcdXyz9!').warnings.join(' ')).toMatch(/sequence/));
  it('handles empty input', () => expect(estimateStrength('').bits).toBe(0));
});

describe('hash', () => {
  it('SHA-256 of empty string', async () =>
    expect(await hashText('', 'SHA-256')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'));
  it('SHA-1 of abc', async () => expect(await hashText('abc', 'SHA-1')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d'));
  it('MD5 vectors (RFC 1321)', async () => {
    expect(await hashText('', 'MD5')).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(await hashText('abc', 'MD5')).toBe('900150983cd24fb0d6963f7d28e17f72');
    expect(bytesToHex(md5(new TextEncoder().encode('12345678901234567890123456789012345678901234567890123456789012345678901234567890')))).toBe(
      '57edf4a22be3c955ac49da2e2107b67a',
    );
  });
  it('HMAC-SHA-256 (RFC 4231 case 2)', async () =>
    expect(await hmac('what do ya want for nothing?', 'Jefe', 'SHA-256')).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    ));
  it('compares hexadecimal digests loosely', () => expect(digestsMatch('0xABCD ef', 'abcdef', 'hex')).toBe(true));
  it('compares Base64 digests exactly', () => {
    expect(digestsMatch('AbCd+/==', 'aBcD+/==', 'base64')).toBe(false);
    expect(digestsMatch('0xAA', 'AA', 'base64')).toBe(false);
    expect(digestsMatch('AbCd+/==', 'AbCd+/==', 'base64')).toBe(true);
    expect(digestsMatch('AbCd+/==', ' AbCd+/== ', 'base64')).toBe(false);
  });
  it.each(['hex', 'base64'] as const)('does not match empty %s digests', enc => {
    expect(digestsMatch('', '', enc)).toBe(false);
  });
});

describe('encrypt', () => {
  const fast = 1000;
  it('round trips text', async () => {
    const enc = await encryptText('hello world', 'pw', fast);
    expect(await decryptText(enc, 'pw', fast)).toBe('hello world');
  });
  it('fails with a wrong password', async () => {
    const enc = await encryptText('secret', 'pw', fast);
    await expect(decryptText(enc, 'other', fast)).rejects.toThrow(/Wrong password/);
  });
  it('makes different output each time', async () =>
    expect(await encryptText('x', 'pw', fast)).not.toBe(await encryptText('x', 'pw', fast)));
});

describe('totp', () => {
  const secret = bytesToBase32(new TextEncoder().encode('12345678901234567890'));
  it('base32 round trip', () => expect(new TextDecoder().decode(base32ToBytes(secret))).toBe('12345678901234567890'));
  it('HOTP RFC 4226 vectors', async () => {
    const key = new TextEncoder().encode('12345678901234567890');
    expect(await hotp(key, 0)).toBe('755224');
    expect(await hotp(key, 1)).toBe('287082');
  });
  it('TOTP RFC 6238 vector at t=59 (8 digits)', async () =>
    expect(await totp(secret, { time: 59_000, digits: 8 })).toBe('94287082'));
  it('parses an otpauth link', () => {
    const r = parseOtpAuth('otpauth://totp/Example:alice@x.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&digits=8&algorithm=SHA256');
    expect(r).toMatchObject({ secret: 'JBSWY3DPEHPK3PXP', issuer: 'Example', digits: 8, algo: 'SHA-256', account: 'alice@x.com' });
  });
  it.each(['%', '%GG', '%E0%A4%A', '%FF'])('rejects a malformed percent-encoded OTP label: %s', label => {
    expect(parseOtpAuth(`otpauth://totp/${label}?secret=JBSWY3DPEHPK3PXP`)).toBeNull();
  });
  it('decodes a valid percent-encoded OTP label', () => {
    expect(parseOtpAuth('otpauth://totp/Example%3Aalice%40example.invalid?secret=JBSWY3DPEHPK3PXP')).toMatchObject({
      issuer: 'Example', account: 'alice@example.invalid', secret: 'JBSWY3DPEHPK3PXP',
    });
  });
  it('rejects bad base32', async () => await expect(totp('!!!!')).rejects.toThrow());
});
