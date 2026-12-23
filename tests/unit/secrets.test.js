import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Everything under client/src ships to every visitor. Vite inlines each `import.meta.env.VITE_*` value into the
 * public JavaScript, so a secret must never be read there. Server secrets (GITHUB_TOKEN, mail keys) live in
 * server/ and Render's environment only.
 */
const root = fileURLToPath(new URL('../../client/src', import.meta.url));
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(jsx?|mjs)$/.test(e.name) ? [join(dir, e.name)] : []));
const sources = files(root).map((f) => [f.slice(root.length + 1), readFileSync(f, 'utf8')]);

describe('client code holds no secrets', () => {
  it('never reads a server secret or contains a GitHub token', () => {
    for (const [file, text] of sources) {
      expect(text, file).not.toMatch(/GITHUB_TOKEN|process\.env|ghp_[A-Za-z0-9]|github_pat_|BREVO_API_KEY|RESEND_API_KEY|SMTP_PASS/);
    }
  });
  it('uses no VITE_ variable that looks like a secret', () => {
    const names = new Set(sources.flatMap(([, text]) => text.match(/VITE_[A-Z0-9_]+/g) || []));
    expect(names.size).toBeGreaterThan(0);
    for (const name of names) expect(name).not.toMatch(/TOKEN|SECRET|KEY|PASSWORD|PASS\b/);
  });
});
