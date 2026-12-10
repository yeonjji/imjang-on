import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ALIAS = /--color-(card|soft|text|blue-dark|muted-on-soft|blue|sky|sky-soft|green|red)(?![-a-z])/g;
const SHADOW = /--shadow-soft\b/g;

export function findLegacyAliasUses(source: string): string[] {
  return [...(source.match(ALIAS) ?? []), ...(source.match(SHADOW) ?? [])];
}

const ROOT = join(__dirname, '..', '..');
const SKIP_DIRS = new Set(['node_modules', '.next']);
const SKIP_FILES = new Set(['opengraph-image.tsx']);
const SKIP_PATHS = new Set(['lib/seo/og.tsx']);

function walk(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|css)$/.test(name) && !SKIP_FILES.has(name) && !SKIP_PATHS.has(relative(ROOT, p))) out.push(p);
  }
}

describe('옛 색 별칭 재유입 가드', () => {
  it('app·components·lib에 옛 별칭 표기가 없다', () => {
    const files: string[] = [];
    for (const d of ['app', 'components', 'lib']) walk(join(ROOT, d), files);
    const hits: string[] = [];
    for (const f of files) {
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        for (const m of findLegacyAliasUses(line)) hits.push(`${relative(ROOT, f)}:${i + 1}: ${m}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it('별칭만 잡고 다른 토큰 접두어는 오탐하지 않는다', () => {
    expect(findLegacyAliasUses('text-[var(--color-blue-dark)] bg-[var(--color-soft)]')).toHaveLength(2);
    expect(findLegacyAliasUses('text-[var(--color-blue-strong)] bg-fill text-ink var(--color-sky-softer)')).toHaveLength(0);
    expect(findLegacyAliasUses('shadow-[var(--shadow-soft)]')).toHaveLength(1);
    expect(findLegacyAliasUses('var(--color-brand-soft) var(--color-deal-jeonse-bg)')).toHaveLength(0);
  });
});
