import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'app/(public)';
const LAYOUT = join(ROOT, 'layout.tsx');

describe('<main> 랜드마크는 (public)/layout.tsx 하나뿐', () => {
  it('layout 외 (public) 아래 tsx에 <main 태그가 없다', () => {
    const files = (readdirSync(ROOT, { recursive: true }) as string[])
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => join(ROOT, f))
      .filter((f) => f !== LAYOUT);
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((f) => /<main[\s>]/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
  it('layout.tsx에는 <main>이 있다', () => {
    expect(readFileSync(LAYOUT, 'utf8')).toMatch(/<main[\s>]/);
  });
});
