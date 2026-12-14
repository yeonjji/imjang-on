import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// 홈 page.tsx는 DB를 읽는 async 서버 컴포넌트라 SSR로 그리기 어렵다. 본문 구성만 소스로 확인한다.
describe('홈 본문 섹션 구성(D안, 2026-12-14)', () => {
  const src = readFileSync(join(__dirname, '../../app/(public)/page.tsx'), 'utf8');
  it('목적별 카드는 본문에 따로 그리지 않는다(히어로 안으로 이동)', () => {
    expect(src).not.toContain('<HomePurposeCards');
  });
});
