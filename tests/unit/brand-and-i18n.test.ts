import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe('Milestone 1 — Brand Assets & Bilingual Localization Foundation', () => {
  const requiredSvgs = [
    'logo-horizontal-light.svg',
    'logo-horizontal-dark.svg',
    'logo-mark.svg',
    'logo-mark-dark.svg',
    'logo-mono-dark.svg',
    'logo-mono-light.svg',
    'logo-compact.svg',
    'app-icon.svg',
    'favicon.svg',
    'social-preview.svg',
  ];

  const requiredPngs = [
    'logo-horizontal-light.png',
    'logo-horizontal-dark.png',
    'logo-mark.png',
    'logo-mark-dark.png',
    'app-icon-512.png',
    'app-icon-192.png',
    'favicon-32x32.png',
    'favicon-16x16.png',
    'og-image.png',
  ];

  it('contains all canonical SVG brand assets without embedded white rectangular backgrounds', () => {
    for (const file of requiredSvgs) {
      const fullPath = path.join(ROOT, 'public/brand', file);
      expect(fs.existsSync(fullPath), `Missing SVG asset: ${file}`).toBe(true);
      const content = fs.readFileSync(fullPath, 'utf8');
      expect(content).toContain('<svg');
      expect(content).toContain('viewBox=');
      if (file.startsWith('logo-') || file === 'favicon.svg') {
        expect(content).not.toMatch(/<rect[^>]*fill="#fff(fff)?"/i);
        expect(content).not.toMatch(/<rect[^>]*fill="white"/i);
      }
    }
  });

  it('contains all exported PNG brand assets with non-empty byte sizes', () => {
    for (const file of requiredPngs) {
      const fullPath = path.join(ROOT, 'public/brand', file);
      expect(fs.existsSync(fullPath), `Missing PNG asset: ${file}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size).toBeGreaterThan(200);
    }
  });

  it('maintains 100% key parity between English (en) and French (fr) translation namespaces', () => {
    const namespaces = ['common', 'marketing', 'auth', 'dashboard', 'modules'];
    for (const ns of namespaces) {
      const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'messages/en', `${ns}.json`), 'utf8'));
      const fr = JSON.parse(fs.readFileSync(path.join(ROOT, 'messages/fr', `${ns}.json`), 'utf8'));
      const enKeys = collectKeys(en);
      const frKeys = collectKeys(fr);
      expect(frKeys, `Translation key mismatch in namespace ${ns}`).toEqual(enKeys);
    }
  });
});
