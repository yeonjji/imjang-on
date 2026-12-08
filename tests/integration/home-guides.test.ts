import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/db';
import { getHomeGuides } from '@/lib/home/recommended-guides';

const slot = (slug: string, label: string) => ({ slug, label });
const SRC = { sourceName: '테스트', sourceUrl: 'https://example.com', sourceDate: new Date('2026-01-01'), sourceExcerpt: '테스트' };

describe('getHomeGuides', () => {
  beforeAll(async () => {
    await prisma.guide.deleteMany({ where: { slug: { startsWith: 'ut-home-' } } });
    await prisma.guide.createMany({ data: [
      { slug: 'ut-home-a', title: '가 제목', summary: '가 요약', body: 'b', category: 'REALESTATE', status: 'PUBLISHED', dedupeKey: 'ut-home-a', ...SRC },
      { slug: 'ut-home-b', title: '나 제목', summary: '나 요약', body: 'b', category: 'SCHOOL', status: 'PUBLISHED', dedupeKey: 'ut-home-b', ...SRC },
      { slug: 'ut-home-draft', title: '초안', summary: '초안 요약', body: 'b', category: 'LIFE', status: 'DRAFT', dedupeKey: 'ut-home-draft', ...SRC },
    ] });
  });
  afterAll(async () => { await prisma.guide.deleteMany({ where: { slug: { startsWith: 'ut-home-' } } }); });

  it('설정 순서·설정 라벨로, 게시된 글만(초안·없는 slug는 빠짐)', async () => {
    const out = await getHomeGuides([slot('ut-home-b', '생활'), slot('ut-home-draft', '생활'), slot('ut-home-none', '금융'), slot('ut-home-a', '실거래')]);
    expect(out).toEqual([
      { slug: 'ut-home-b', title: '나 제목', summary: '나 요약', label: '생활' },
      { slug: 'ut-home-a', title: '가 제목', summary: '가 요약', label: '실거래' },
    ]);
  });
});
