import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Block, rowClass } from '@/components/ui/block';
import { Section } from '@/components/ui/section';
import { cn } from '@/lib/cn';

export interface HomeGuideCard { slug: string; title: string; summary: string; label: string }

/** 홈 '계약하기 전에 읽어 볼 가이드' — 게시된 가이드의 실제 제목·요약(lib/home/recommended-guides 순서). */
export function HomeRecommendedGuides({ guides }: { guides: HomeGuideCard[] }) {
  if (guides.length === 0) return null;
  return (
    <Section
      titleId="home-guides-h"
      title="계약하기 전에 읽어 볼 가이드"
      caption="운영 데이터로 직접 세어 본 분석입니다."
      action={<Link href="/guide" className="text-sm font-semibold text-ink-sub hover:text-ink">가이드 전체 →</Link>}
    >
      <Block className="md:px-7 md:py-1.5">
        {guides.map((g) => (
          <Link
            key={g.slug}
            href={`/guide/${g.slug}`}
            className={cn(rowClass, 'flex-col items-start gap-1 hover:bg-fill-subtle md:flex-row md:items-center md:gap-3 md:py-4')}
          >
            <Badge tone="brand" className="shrink-0 text-sm md:w-[52px] md:justify-center">{g.label}</Badge>
            <span className="min-w-0 flex-1">
              <strong className="block text-base font-bold text-ink">{g.title}</strong>
              <span className="line-clamp-2 text-sm text-ink-sub">{g.summary}</span>
            </span>
            <span className="shrink-0 text-sm font-medium text-muted">읽어 보기 →</span>
          </Link>
        ))}
      </Block>
    </Section>
  );
}
