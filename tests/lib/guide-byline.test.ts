import { describe, it, expect } from 'vitest';
import { guideByline } from '@/lib/guide/byline';

describe('guideByline', () => {
  it('수정일이 다르면 수정일을 붙인다', () => {
    expect(guideByline('2026-06-30', '2026-12-27')).toBe('글 임장ON 운영자 · 2026.06.30 작성 · 2026.12.27 수정');
  });
  it('수정일이 같으면 생략한다', () => {
    expect(guideByline('2026-06-30', '2026-06-30')).toBe('글 임장ON 운영자 · 2026.06.30 작성');
  });
});
