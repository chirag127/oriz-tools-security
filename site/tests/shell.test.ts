// Build-output check for the shared kit shell (owner decision 2026-12-20). Run `pnpm build` first.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const out = fileURLToPath(new URL('../out/tools/security/', import.meta.url));
const pages = ['', 'password/', 'password-strength/', 'hash/', 'encrypt/', 'totp/'];

function read(page: string): string {
  const file = `${out}${page}index.html`;
  if (!existsSync(file)) throw new Error(`Missing ${file}. Run pnpm build first.`);
  return readFileSync(file, 'utf8');
}

const part = (html: string, tag: string, attr: string): string => {
  const start = html.indexOf(`<${tag}${attr}`);
  if (start < 0) return '';
  return html.slice(start, html.indexOf(`</${tag}>`, start) + tag.length + 3);
};

describe.each(pages)('page /tools/security/%s', (page) => {
  const html = read(page);
  const header = part(html, 'header', ' data-oriz-header');
  const footer = part(html, 'footer', ' class="mt-16 border-t"');

  it('uses the kit header with no pills and nothing sticky', () => {
    expect(header).not.toBe('');
    expect(header).not.toMatch(/rounded-full/);
    expect(html).not.toMatch(/\bsticky\b/);
    expect(header).toMatch(/aria-label="Sections"/);
    expect(header).toContain('href="/tools/security/password/"');
    expect(header).toContain('More tools');
  });

  it('has the kit sidebar with grouped security links', () => {
    expect(html).toMatch(/<nav aria-label="Security tools" class="hidden w-56 shrink-0 border-r/);
    expect(html).toContain('data-oriz-sidebar-heading');
    for (const heading of ['Passwords', 'Hashing and encryption', 'Two-factor codes']) expect(html).toContain(heading);
  });

  it('has the kit footer with the AGPL license and the Cookies link', () => {
    expect(footer).toContain('AGPL-3.0-or-later');
    expect(footer).toContain('href="/legal/cookies/">Cookies</a>');
    expect(html).not.toMatch(/\bMIT\b/);
    expect(html).not.toMatch(/Cookie policy/i);
  });

  it('uses the kit page frame', () => {
    expect(html).toContain('data-oriz-frame-grid');
  });
});

describe('link cards', () => {
  it('the home page lists every tool as a kit link card', () => {
    const html = read('');
    expect(html.match(/class="group\/card /g)).toHaveLength(5);
    expect(html.match(/data-oriz-card-description/g)).toHaveLength(5);
  });

  it('tool pages show related tools as kit link cards', () => {
    const html = read('hash/');
    expect(html).toMatch(/id="related"/);
    expect(html.match(/class="group\/card /g)?.length).toBe(3);
  });
});
