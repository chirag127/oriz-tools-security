export interface SecurityTool {
  slug: string;
  name: string;
  tagline: string;
  title: string;
  description: string;
  steps: { title: string; text: string }[];
  faqs: { question: string; answer: string }[];
  related: string[];
}

export const BASE = '/tools/security/';

export const TOOLS: SecurityTool[] = [
  {
    slug: 'password',
    name: 'Password generator',
    tagline: 'Make strong random passwords with your browser. Nothing is sent anywhere.',
    title: 'Password Generator: Strong Random Passwords | ORIZ',
    description:
      'Free password generator. Pick length and character sets, get a strong random password made on your device with the browser crypto random source.',
    steps: [
      { title: 'Pick a length', text: 'Use at least 16 characters. Longer is stronger.' },
      { title: 'Choose characters', text: 'Turn on lowercase, uppercase, digits and symbols as the site allows.' },
      { title: 'Copy it', text: 'Press Copy and paste it into your password manager.' },
    ],
    faqs: [
      {
        question: 'How is the password made?',
        answer:
          'The page uses crypto.getRandomValues, the secure random source built into your browser. It picks each character without modulo bias.',
      },
      {
        question: 'Is the password stored or sent?',
        answer: 'No. It is made on your device and is never uploaded or saved.',
      },
      {
        question: 'How long should a password be?',
        answer:
          'Use 16 characters or more for normal accounts and 20 or more for important ones. Use a password manager to remember them.',
      },
      {
        question: 'What does Avoid look-alike characters do?',
        answer:
          'It removes characters such as O, 0, I, l, 1 and the pipe sign, so a password is easier to read and type by hand.',
      },
    ],
    related: ['password-strength', 'hash', 'totp'],
  },
  {
    slug: 'password-strength',
    name: 'Password strength checker',
    tagline: 'Check how strong a password is. The text stays in your browser.',
    title: 'Password Strength Checker: Entropy and Crack Time | ORIZ',
    description:
      'Free password strength checker. See entropy in bits, an estimated crack time and warnings for common passwords, sequences and repeats. Runs offline.',
    steps: [
      { title: 'Type a password', text: 'Type or paste the password you want to test.' },
      { title: 'Read the score', text: 'See the label, the entropy in bits and the estimated crack time.' },
      { title: 'Fix the warnings', text: 'Make it longer and remove the patterns the page points out.' },
    ],
    faqs: [
      {
        question: 'Is it safe to type my real password?',
        answer:
          'The check runs only in your browser and nothing is sent. Still, test a similar password if you prefer.',
      },
      {
        question: 'What is entropy?',
        answer: 'Entropy in bits measures how many guesses an attacker needs. Each extra bit doubles the work.',
      },
      {
        question: 'How is crack time worked out?',
        answer: 'It assumes 10 billion guesses per second against a fast offline attack and takes the average case.',
      },
      {
        question: 'Why is a long simple phrase rated lower than a random one?',
        answer:
          'This is an estimate based on character variety and patterns. Random characters score highest for the same length.',
      },
    ],
    related: ['password', 'hash', 'encrypt'],
  },
  {
    slug: 'hash',
    name: 'Hash generator',
    tagline: 'MD5, SHA-1, SHA-256, SHA-384, SHA-512 and HMAC for text and files.',
    title: 'Hash Generator: MD5, SHA-256, SHA-512 and HMAC | ORIZ',
    description:
      'Free online hash generator for text and files. MD5, SHA-1, SHA-256, SHA-384, SHA-512 and HMAC. Compare a checksum. Runs in your browser.',
    steps: [
      { title: 'Add input', text: 'Type text or choose a file. Files are read on your device.' },
      { title: 'Pick an algorithm', text: 'Choose SHA-256 for most uses. Turn on HMAC and add a key if you need it.' },
      { title: 'Copy or compare', text: 'Copy the digest, or paste an expected checksum to see if it matches.' },
    ],
    faqs: [
      {
        question: 'Are my files uploaded?',
        answer: 'No. The hash is computed in your browser with Web Crypto and a small MD5 routine.',
      },
      {
        question: 'Which hash should I use?',
        answer:
          'Use SHA-256 or SHA-512. MD5 and SHA-1 are broken for security and are only fine for simple file checksums.',
      },
      {
        question: 'What is HMAC?',
        answer: 'HMAC mixes a secret key into the hash, so only someone with the key can make the same value.',
      },
      {
        question: 'Why does my hash not match?',
        answer: 'Check for a trailing newline or space in the text. Even one extra byte changes the whole hash.',
      },
    ],
    related: ['encrypt', 'password', 'totp'],
  },
  {
    slug: 'encrypt',
    name: 'Encrypt and decrypt',
    tagline: 'Lock text or files with a password using AES-256-GCM. Everything stays on your device.',
    title: 'AES Encrypt and Decrypt Text and Files Online | ORIZ',
    description:
      'Free AES-256-GCM encryption for text and files with a password. PBKDF2 key derivation. Runs in your browser, nothing is uploaded.',
    steps: [
      { title: 'Add text or a file', text: 'Type text, or choose a file to lock or unlock.' },
      { title: 'Set a password', text: 'Use a long password. Without it the data cannot be opened.' },
      { title: 'Encrypt or decrypt', text: 'Copy the result, or download the encrypted file.' },
    ],
    faqs: [
      {
        question: 'Which cipher is used?',
        answer:
          'AES-256-GCM. The key comes from your password with PBKDF2 (SHA-256, 310,000 rounds) and a random salt.',
      },
      {
        question: 'Can you recover a lost password?',
        answer: 'No. There is no copy of your password or data anywhere but your device.',
      },
      {
        question: 'Can other tools open the output?',
        answer: 'The format is simple: ORZ1, salt, IV, then ciphertext. Decrypt with this page.',
      },
      {
        question: 'Is a file size limit applied?',
        answer: 'The limit is your device memory. Very large files may fail on phones.',
      },
    ],
    related: ['password', 'hash', 'password-strength'],
  },
  {
    slug: 'totp',
    name: '2FA code generator (TOTP)',
    tagline: 'Make one-time codes from a base32 secret or an otpauth link. Works offline.',
    title: 'TOTP 2FA Code Generator Online | ORIZ',
    description:
      'Free TOTP generator. Paste a base32 secret or otpauth link and get live 2FA codes with a countdown. SHA-1, SHA-256, SHA-512. Runs in your browser.',
    steps: [
      { title: 'Paste the secret', text: 'Paste the base32 secret or the full otpauth link from the site.' },
      { title: 'Check the settings', text: 'Most sites use 6 digits, 30 seconds and SHA-1.' },
      { title: 'Use the code', text: 'Copy the current code before the timer ends.' },
    ],
    faqs: [
      {
        question: 'Is my secret sent anywhere?',
        answer: 'No. The code is worked out in your browser and the secret is not stored.',
      },
      {
        question: 'Why is my code rejected?',
        answer: 'Your device clock may be off. Set the time to automatic and try again.',
      },
      {
        question: 'Should I keep secrets here?',
        answer: 'No. Use a trusted authenticator app for daily use. This page is for testing and backup checks.',
      },
      {
        question: 'What is TOTP?',
        answer: 'Time based one-time password, RFC 6238. It turns a secret and the current time into a short code.',
      },
    ],
    related: ['hash', 'password', 'encrypt'],
  },
];

export function getTool(slug: string): SecurityTool {
  const t = TOOLS.find(x => x.slug === slug);
  if (!t) throw new Error(`Unknown tool: ${slug}`);
  return t;
}

export const toolHref = (slug: string): string => `${BASE}${slug}/`;

/** Related tools as kit link card items. */
export function relatedFor(tool: SecurityTool) {
  return tool.related.map(s => {
    const r = getTool(s);
    return { title: r.name, description: r.tagline, href: toolHref(r.slug), arrow: true };
  });
}
