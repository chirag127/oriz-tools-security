/** Password generation (CSPRNG) and strength estimate. Pure logic. */

export interface PasswordOpts {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  /** Drop look-alike characters such as O, 0, I, l, 1 and |. */
  noAmbiguous?: boolean;
}

const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~',
} as const;
const AMBIGUOUS = new Set('O0Il1|'.split(''));

function filterSet(chars: string, noAmbiguous?: boolean): string {
  return noAmbiguous ? [...chars].filter(c => !AMBIGUOUS.has(c)).join('') : chars;
}

function selectedSets(opts: PasswordOpts): string[] {
  const sets: string[] = [];
  if (opts.lower) sets.push(filterSet(SETS.lower, opts.noAmbiguous));
  if (opts.upper) sets.push(filterSet(SETS.upper, opts.noAmbiguous));
  if (opts.digits) sets.push(filterSet(SETS.digits, opts.noAmbiguous));
  if (opts.symbols) sets.push(filterSet(SETS.symbols, opts.noAmbiguous));
  return sets;
}

export function buildPool(opts: PasswordOpts): string {
  return selectedSets(opts).join('');
}

/** Uniform index in [0, max) using rejection sampling, so there is no modulo bias. */
export function randIndex(max: number): number {
  if (max < 1 || max > 0x100000000) throw new Error('max out of range');
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0] as number;
  } while (x >= limit);
  return x % max;
}

export function generatePassword(opts: PasswordOpts): string {
  const sets = selectedSets(opts);
  if (sets.length === 0) throw new Error('Select at least one character set');
  if (!Number.isInteger(opts.length) || opts.length < 1) throw new Error('Length must be at least 1');
  if (opts.length > 512) throw new Error('Length must be 512 or less');
  const pool = sets.join('');
  // The result must contain every selected set when the length allows it.
  const mustCover = opts.length >= sets.length;
  for (let attempt = 0; attempt < 1000; attempt++) {
    let out = '';
    for (let i = 0; i < opts.length; i++) out += pool[randIndex(pool.length)];
    if (!mustCover || sets.every(s => [...out].some(c => s.includes(c)))) return out;
  }
  throw new Error('Could not generate a password with these options');
}

export function poolSize(opts: PasswordOpts): number {
  return buildPool(opts).length;
}

/** Entropy of a random password with this pool and length, in bits. */
export function entropyBits(pool: number, length: number): number {
  return pool > 1 ? Math.round(length * Math.log2(pool) * 10) / 10 : 0;
}

export type StrengthLabel = 'very weak' | 'weak' | 'fair' | 'strong' | 'very strong';

export interface Strength {
  bits: number;
  score: 0 | 1 | 2 | 3 | 4;
  label: StrengthLabel;
  /** Time to guess at 10 billion guesses per second, on average. */
  crackTime: string;
  warnings: string[];
}

const COMMON = new Set([
  'password',
  '123456',
  '12345678',
  '123456789',
  'qwerty',
  'abc123',
  'letmein',
  'welcome',
  'admin',
  'iloveyou',
  'monkey',
  'dragon',
  'football',
  'baseball',
  'master',
  'login',
  'princess',
  'sunshine',
  'passw0rd',
  'password1',
  'qwerty123',
  '111111',
  '000000',
  '1234567',
  '12345',
  '1q2w3e4r',
  'trustno1',
  'p@ssw0rd',
  'zaq12wsx',
  'whatever',
  'shadow',
  'superman',
  'hello',
  'freedom',
  'changeme',
]);

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890'];

function observedPool(pw: string): number {
  let n = 0;
  if (/[a-z]/.test(pw)) n += 26;
  if (/[A-Z]/.test(pw)) n += 26;
  if (/[0-9]/.test(pw)) n += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) n += 33;
  return n || 1;
}

function hasSequence(pw: string): boolean {
  const s = pw.toLowerCase();
  for (let i = 0; i + 3 <= s.length; i++) {
    const a = s.charCodeAt(i);
    const b = s.charCodeAt(i + 1);
    const c = s.charCodeAt(i + 2);
    if ((b - a === 1 && c - b === 1) || (a - b === 1 && b - c === 1)) return true;
  }
  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i + 4 <= row.length; i++) {
      const part = row.slice(i, i + 4);
      if (s.includes(part) || s.includes([...part].reverse().join(''))) return true;
    }
  }
  return false;
}

export function formatCrackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds > 3.15e18) return 'centuries beyond counting';
  if (seconds < 1) return 'instantly';
  const units: [string, number][] = [
    ['second', 1],
    ['minute', 60],
    ['hour', 3600],
    ['day', 86400],
    ['year', 31557600],
    ['thousand years', 31557600e3],
    ['million years', 31557600e6],
    ['billion years', 31557600e9],
  ];
  let chosen = units[0] as [string, number];
  for (const u of units) if (seconds >= u[1]) chosen = u;
  const v = Math.round(seconds / chosen[1]);
  const name = chosen[0];
  if (name.includes(' ')) return `${v} ${name}`;
  return `${v} ${name}${v === 1 ? '' : 's'}`;
}

export function estimateStrength(pw: string): Strength {
  if (!pw) return { bits: 0, score: 0, label: 'very weak', crackTime: 'instantly', warnings: [] };
  const warnings: string[] = [];
  const unique = new Set(pw).size;
  // Low variety lowers the effective length.
  let effLen = Math.min(pw.length, unique * 1.5);
  let bits = effLen * Math.log2(observedPool(pw));
  if (COMMON.has(pw.toLowerCase())) {
    warnings.push('This is one of the most common passwords.');
    bits = Math.min(bits, 10);
  }
  if (hasSequence(pw)) {
    warnings.push('Contains a sequence such as abc, 123 or qwer.');
    bits *= 0.75;
  }
  if (/(.)\1{2,}/.test(pw)) {
    warnings.push('Contains a repeated character run.');
    bits *= 0.85;
  }
  if (pw.length < 12) warnings.push('Shorter than 12 characters.');
  if (!/[^a-zA-Z0-9]/.test(pw) && pw.length < 16) warnings.push('Add a symbol or make it longer.');
  bits = Math.round(bits * 10) / 10;
  const score: Strength['score'] = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 90 ? 3 : 4;
  const label = (['very weak', 'weak', 'fair', 'strong', 'very strong'] as const)[score];
  const seconds = 2 ** Math.max(0, bits - 1) / 1e10;
  effLen = 0;
  return { bits, score, label, crackTime: formatCrackTime(seconds), warnings };
}
