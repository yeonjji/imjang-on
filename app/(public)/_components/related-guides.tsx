import Link from 'next/link';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { DetailSection } from '@/components/ui/detail-section';
import { guideCategoryForPage } from '@/lib/guide/page-category';
import { getGuidesByCategory, getGuidesBySlugs, type RelatedGuideItem } from '@/lib/guide/queries';

/**
 * POI/매물 상세 하단 '관련 가이드' 섹션의 순수 표현 뷰.
 * items가 비면 렌더하지 않는다(빈 블록 금지).
 */
export function RelatedGuidesView({
  items,
  className,
  variant = 'card',
}: {
  items: RelatedGuideItem[];
  className?: string;
  variant?: 'card' | 'section' | 'inline';
}) {
  if (items.length === 0) return null;

  if (variant === 'inline') {
    return (
      <section
        aria-labelledby="guides-h"
        className={cn(
          'mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-8 md:border-x-0 md:border-b-0 md:bg-transparent md:px-0 md:pb-0 md:pt-5',
          className,
        )}
      >
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <h2 id="guides-h" className="text-[17px] font-bold text-ink md:text-lg">
            관련 가이드
          </h2>
          <p className="text-[13px] text-muted">실제 절차·개념을 정리한 안내 글</p>
          <Link href="/guide" className="ml-auto text-sm font-bold text-brand hover:underline">
            전체 보기 →
          </Link>
        </div>
        <div className="mt-2">
          {items.map((g) => (
            <Link
              key={g.slug}
              href={`/guide/${g.slug}`}
              className="flex items-center border-t border-fill py-3 first:border-t-0 hover:text-brand"
            >
              <h3 className="line-clamp-2 min-w-0 break-words text-[15px] font-semibold leading-snug text-ink">{g.title}</h3>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  if (variant === 'section') {
    return (
      <DetailSection
        titleId="guides-h"
        title="관련 가이드"
        caption="실제 절차·개념을 정리한 안내 글"
        action={
          <Link href="/guide" className="text-sm font-bold text-brand hover:underline">
            전체 보기 →
          </Link>
        }
        bodyClassName="md:px-6 md:py-1"
      >
        {items.map((g) => (
          <Link
            key={g.slug}
            href={`/guide/${g.slug}`}
            className="flex items-center border-t border-fill py-3 first:border-t-0 hover:text-brand"
          >
            <h3 className="line-clamp-2 min-w-0 break-words text-[15px] font-semibold leading-snug text-ink">{g.title}</h3>
          </Link>
        ))}
      </DetailSection>
    );
  }

  return (
    <Card className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-2.5 gap-y-1">
        <div>
          <h2 className="text-lg font-bold text-ink">관련 가이드</h2>
          <p className="mt-1 text-[13px] text-[var(--color-muted)]">실제 절차·개념을 정리한 안내 글</p>
        </div>
        <Link href="/guide" className="text-[13px] font-bold text-brand hover:underline">
          전체 보기 →
        </Link>
      </div>

      <div className="mt-[18px] grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((g) => (
          <Link
            key={g.slug}
            href={`/guide/${g.slug}`}
            className="flex flex-col rounded-[16px] border border-[var(--color-line)] bg-fill p-4 transition hover:border-brand hover:bg-brand-soft"
          >
            <h3 className="line-clamp-2 text-[15px] font-black leading-snug tracking-tight text-ink">
              {g.title}
            </h3>
          </Link>
        ))}
      </div>
    </Card>
  );
}

/**
 * 관련 가이드 블록(async 데이터 래퍼).
 * pageKey가 GuideCategory에 매핑되지 않거나 PUBLISHED 가이드가 없으면 null.
 */
export async function RelatedGuides({
  pageKey,
  slugs,
  className,
  limit = 4,
  variant,
}: {
  pageKey: string;
  /** 지정하면 카테고리 대신 이 slug들(PUBLISHED만, 지정 순서)을 쓴다. */
  slugs?: string[];
  className?: string;
  limit?: number;
  variant?: 'card' | 'section' | 'inline';
}) {
  let items: RelatedGuideItem[];
  if (slugs) {
    items = await getGuidesBySlugs(slugs);
  } else {
    const category = guideCategoryForPage(pageKey);
    if (!category) return null;
    items = await getGuidesByCategory(category, limit);
  }
  return <RelatedGuidesView items={items} className={className} variant={variant} />;
}
