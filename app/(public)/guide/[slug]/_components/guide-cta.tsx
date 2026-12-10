import Link from 'next/link';
import type { GuideCategory } from '@prisma/client';
import { LIFE_GROUPS, LIFE_ITEM_EMOJI } from '@/app/(public)/_components/life-menu';
import { BoardDetailCta } from '@/app/(public)/board/[id]/_components/board-detail-cta';

function pick(slug: (typeof LIFE_GROUPS)[number]['slug']) {
  return LIFE_GROUPS.find((g) => g.slug === slug)!;
}

function CtaBlock({
  titleId,
  title,
  subtitle,
  children,
}: {
  titleId: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="border-y border-line bg-surface px-4 py-5 md:rounded-section md:border md:p-5"
    >
      <h2 id={titleId} className="text-[17px] font-bold tracking-[-0.01em] text-ink">
        {title}
      </h2>
      <p className="mt-1 text-[13px] text-muted">{subtitle}</p>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** 좌표 앵커가 없어 각 시설의 전국 목록으로 보내는 링크 행. */
function LinkRows({ links }: { links: { href: string; label: string; emoji?: string }[] }) {
  return (
    <>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="flex items-center justify-between gap-2 border-t border-fill py-3 text-[15px] font-semibold text-ink first:border-t-0 hover:text-brand"
        >
          <span className="flex min-w-0 items-center gap-2.5 break-keep">
            {l.emoji && <span aria-hidden>{l.emoji}</span>}
            {l.label}
          </span>
          <span aria-hidden className="shrink-0 text-brand">
            →
          </span>
        </Link>
      ))}
    </>
  );
}

/**
 * 가이드 상세 하단 CTA. 글의 카테고리에 맞는 시설/데이터로 안내한다.
 * - 의료: 병원·약국 / 학교·보육: 학교·어린이집 / 생활: 생활편의 4종
 * - 부동산·청약·금융: 실거래가·청약·금융 데이터 CTA(BoardDetailCta)가 곧 주제 CTA
 */
export function GuideCta({ category }: { category: GuideCategory }) {
  switch (category) {
    case 'MEDICAL': {
      const g = pick('medical');
      return (
        <CtaBlock titleId="guide-cta-medical" title="우리 동네 의료 인프라" subtitle={g.intro}>
          <LinkRows links={g.items.map((i) => ({ href: i.href, label: i.label, emoji: LIFE_ITEM_EMOJI[i.label] }))} />
        </CtaBlock>
      );
    }
    case 'SCHOOL':
    case 'CHILDCARE': {
      const g = pick('education');
      return (
        <CtaBlock titleId="guide-cta-education" title="교육·보육 시설 둘러보기" subtitle={g.intro}>
          <LinkRows links={g.items.map((i) => ({ href: i.href, label: i.label, emoji: LIFE_ITEM_EMOJI[i.label] }))} />
        </CtaBlock>
      );
    }
    case 'LIFE':
      return (
        <CtaBlock titleId="guide-cta-life" title="생활편의 둘러보기" subtitle="교육·의료·상권·도시인프라를 한눈에">
          <LinkRows links={LIFE_GROUPS.map((g) => ({ href: g.items[0].href, label: g.label }))} />
        </CtaBlock>
      );
    default:
      return <BoardDetailCta variant="stack" />;
  }
}
