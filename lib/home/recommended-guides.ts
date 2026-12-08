/**
 * 홈 추천 가이드 4편(2026-12-08 사용자 선정). 라벨은 홈 칸 이름이라 DB category와 다를 수 있다
 * ('초품아' 글은 SCHOOL이지만 홈에서는 '생활' 칸).
 */
import { prisma } from '@/lib/db';
import type { HomeGuideCard } from '@/app/(public)/_components/home-recommended-guides';

export const HOME_GUIDE_SLOTS: { slug: string; label: string }[] = [
  { slug: '실거래가어떻게읽고활용할까', label: '실거래' },
  { slug: '특별공급유형별대상과요건쉽게이해하기', label: '청약' },
  { slug: '전세냐월세냐전월세전환율로따져보기', label: '금융' },
  { slug: '초품아는얼마나될까단지에서배정초등학교까지거리', label: '생활' },
];

/** 게시된 글만 실제 제목·요약으로, 설정 순서대로. 비공개·삭제된 slug는 빠진다. */
export async function getHomeGuides(slots: { slug: string; label: string }[] = HOME_GUIDE_SLOTS): Promise<HomeGuideCard[]> {
  const rows = await prisma.guide.findMany({
    where: { status: 'PUBLISHED', slug: { in: slots.map((s) => s.slug) } },
    select: { slug: true, title: true, summary: true },
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return slots.flatMap((s) => {
    const g = bySlug.get(s.slug);
    return g ? [{ slug: g.slug, title: g.title, summary: g.summary, label: s.label }] : [];
  });
}
