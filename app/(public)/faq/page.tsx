import type { Metadata } from 'next';
import { FAQ_PAGE_ORDER, FAQ_CATEGORY_LABEL, resolveFaq } from '@/lib/faq/data';
import { getFaqStats } from '@/lib/faq/stats';
import { FaqList } from '../_components/faq';
import { InfoHeader } from '../_components/info-page';
import { FaqTocChips, FaqTocAside } from './_components/faq-toc';
import { faqSchema, breadcrumbSchema, JsonLd } from '@/lib/seo/json-ld';
import { SITE_URL } from '@/lib/site';

// 답 속 숫자(getFaqStats)는 하루 1회 계산 — 페이지도 하루 주기로 다시 만든다.
export const revalidate = 86_400;

export const metadata: Metadata = {
  title: '자주 묻는 질문',
  description:
    '임장ON이 실거래가·청약·대출·생활시설 공공데이터를 어디서 언제 받아 어떻게 정리하는지, 무엇은 보여주지 않는지 모았습니다.',
  alternates: { canonical: '/faq' },
};

export default async function FaqPage() {
  const stats = await getFaqStats();
  const sections = FAQ_PAGE_ORDER.map((c) => ({ c, items: resolveFaq(c, stats) }));
  const allItems = sections.flatMap((s) => s.items);

  const toc = sections
    .filter((s) => s.items.length > 0)
    .map((s) => ({ id: `faq-${s.c}`, label: FAQ_CATEGORY_LABEL[s.c] }));

  return (
    <>
      <InfoHeader
        title="자주 묻는 질문"
        description={<span className="break-keep">임장ON이 다루는 공공데이터를 어디서 받아 어떻게 정리하는지 모았습니다.</span>}
        meta={stats ? `답 속 숫자는 매일 새로 계산합니다 · ${stats.asOf} 기준` : undefined}
      />
      <FaqTocChips items={toc} />
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 lg:flex lg:items-start lg:gap-7">
        <FaqTocAside items={toc} />
        <article className="min-w-0 flex-1 md:max-w-[760px]">
          {sections.map(({ c, items }) => (
            <FaqList
              key={c}
              id={`faq-${c}`}
              className="scroll-mt-[140px] md:mt-8 lg:scroll-mt-24"
              items={items}
              title={FAQ_CATEGORY_LABEL[c]}
              variant="block"
            />
          ))}
        </article>
      </div>
      <JsonLd
        data={[
          faqSchema(allItems),
          breadcrumbSchema([
            { name: '홈', url: SITE_URL },
            { name: '자주 묻는 질문', url: `${SITE_URL}/faq` },
          ]),
        ]}
      />
    </>
  );
}
