import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EDITORIAL } from '@/lib/editorial';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe('운영 표기명', () => {
  it('EDITORIAL.name은 임장ON 운영자', () => expect(EDITORIAL.name).toBe('임장ON 운영자'));
  it('app·lib·components에 옛 표기명 하드코딩이 없다', () => {
    const hits = ['app', 'lib', 'components']
      .flatMap((d) => walk(join(process.cwd(), d)))
      .filter((f) => /\.(ts|tsx)$/.test(f) && readFileSync(f, 'utf8').includes('임장ON 편집자'));
    expect(hits).toEqual([]);
  });
});
