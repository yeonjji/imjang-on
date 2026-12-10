import Link from 'next/link';
import { listPublishedGuides, listAllPublishedGuides } from '@/lib/guide/queries';
import { groupGuidesByCategory } from '@/lib/guide/group';
import { GUIDE_CATEGORIES, guideCategoryLabel } from '@/lib/guide/labels';
import { PageHeader } from '@/components/ui/page-header';
import { Section } from '@/components/ui/section';
import { Block } from '@/components/ui/block';
import { GuideRow, GuidePageLinks, guideChipClass } from './_components/guide-list-parts';
import type { GuideCategory } from '@prisma/client';
import type { Metadata } from 'next';

export const revalidate = 3_600;

interface Props { searchParams: Promise<{ category?: string; page?: string }>; }

/** board와 같은 이유로 자기참조 canonical — 근거는 `board/page.tsx` 주석 참고. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const params = new URLSearchParams();
  if (isCategory(sp.category)) params.set('category', sp.category);
  const page = Number(sp.page);
  if (Number.isFinite(page) && page > 1) params.set('page', String(page));
  const qs = params.toString();
  const label = isCategory(sp.category) ? `${guideCategoryLabel(sp.category)} ` : '';
  return {
    title: page > 1 ? `${label}생활·부동산 가이드 (${page}페이지)` : `${label}생활·부동산 가이드`,
    description: '부동산 실거래가·청약·금융·의료·보육·학교·생활 정보를 쉽게 풀어 설명하는 상록 가이드.',
    alternates: { canonical: qs ? `/guide?${qs}` : '/guide' },
  };
}

function isCategory(v: string | undefined): v is GuideCategory {
  return !!v && GUIDE_CATEGORIES.some((c) => c.value === v);
}

function buildHref(opts: { category?: GuideCategory; page?: number }): string {
  const params = new URLSearchParams();
  if (opts.category) params.set('category', opts.category);
  if (opts.page && opts.page > 1) params.set('page', String(opts.page));
  const qs = params.toString();
  return qs ? `/guide?${qs}` : '/guide';
}

export default async function GuideListPage({ searchParams }: Props) {
  const sp = await searchParams;
  const parsedPage = Number(sp.page ?? 1);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
  const category = isCategory(sp.category) ? sp.category : undefined;

  return (
    <>
      <PageHeader
        eyebrow="가이드"
        title="생활·부동산 가이드"
        description="공공데이터를 토대로 개념·절차를 쉽게 풀어 설명합니다."
        actions={
          <>
            <Link href={buildHref({})} aria-current={!category ? 'page' : undefined} className={guideChipClass(!category)}>전체</Link>
            {GUIDE_CATEGORIES.map((c) => (
              <Link key={c.value} href={buildHref({ category: c.value })} aria-current={category === c.value ? 'page' : undefined} className={guideChipClass(category === c.value)}>
                {c.label}
              </Link>
            ))}
          </>
        }
      />
      <div className="mx-auto max-w-[960px] pb-16 md:px-6">
        {!category ? <SectionContent /> : <GridContent page={page} category={category} />}
      </div>
    </>
  );
}

async function SectionContent() {
  const all = await listAllPublishedGuides();
  const sections = groupGuidesByCategory(all);

  if (sections.length === 0) {
    return (
      <Block standalone className="py-12 text-center text-muted md:mt-9 md:py-12">
        아직 게시된 가이드가 없습니다.
      </Block>
    );
  }

  return (
    <>
      {sections.map((section) => (
        <Section key={section.category} titleId={`guide-cat-${section.category}`} title={`${section.label} 가이드`} className="md:mt-9">
          <Block className="md:overflow-hidden">
            <ul>
              {section.items.map((g) => (
                <GuideRow key={g.slug} slug={g.slug} title={g.title} summary={g.summary} category={g.category} />
              ))}
            </ul>
          </Block>
        </Section>
      ))}
    </>
  );
}

async function GridContent({ page, category }: { page: number; category: GuideCategory }) {
  const { rows, totalPages } = await listPublishedGuides({ page, category });

  if (rows.length === 0) {
    return (
      <Block standalone className="py-12 text-center text-muted md:mt-9 md:py-12">
        아직 게시된 가이드가 없습니다.
      </Block>
    );
  }

  return (
    <>
      <Block standalone className="py-1 md:mt-9 md:overflow-hidden md:px-0 md:py-0">
        <ul>
          {rows.map((g) => (
            <GuideRow key={g.slug} slug={g.slug} title={g.title} summary={g.summary} category={g.category} />
          ))}
        </ul>
      </Block>
      <GuidePageLinks page={page} totalPages={totalPages} hrefFor={(p) => buildHref({ category, page: p })} />
    </>
  );
}
