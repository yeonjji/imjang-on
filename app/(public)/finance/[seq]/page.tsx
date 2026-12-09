import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getLoanProduct, LOAN_SECTIONS, isDisplayable, visibleSectionFields, splitGlance, decodeEntities } from '@/lib/loan/detail';
import { DetailSection } from '@/components/ui/detail-section';
import { KeyValueList } from '../_components/detail-parts';
import { MobileStickyCta } from '../_components/mobile-sticky-cta';
import { SourceCaption } from '@/components/ui/source-caption';
import { formatAsOf } from '@/lib/format';
import { JsonLd, breadcrumbSchema, financialProductSchema } from '@/lib/seo/json-ld';
import { SITE_URL } from '@/lib/site';
import { LoanHero } from './_components/loan-hero';
import { LoanSidebar, loanCtaHref } from './_components/loan-sidebar';
import { getLoanSummaries } from '@/lib/loan/list';
import { recommendLoans, MAX_RELATED } from '@/lib/loan/related';
import { RelatedLoans } from './_components/related-loans';
import { getLoanDiscovery } from '@/lib/loan/discovery';
import { LoanDiscoverySection } from './_components/loan-discovery-section';
import { InterestCalculator } from '@/components/ui/interest-calculator';
import { loanCalculatorConfig } from '@/lib/loan/calculator-config';
import { BoardBriefingSection } from '../../_components/board-briefing-section';
import { RelatedGuides } from '../../_components/related-guides';
import { Faq } from '../../_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildLoanFaq } from '@/lib/faq/builders/loan';
import { qualifiedTitle } from '@/lib/seo/title';

export const revalidate = 86_400;

// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
// 빌드타임에 각 상세를 프리렌더하지 않아 빌드가 Supabase에 접근하지 않는다 — 빌드 중 DB 블립으로
// 배포가 깨지는 것을 방지(subscription/board 등과 동일 패턴).
export function generateStaticParams() { return []; }

export async function generateMetadata({
  params,
}: {
  params: Promise<{ seq: string }>;
}): Promise<Metadata> {
  const { seq } = await params;
  const product = await getLoanProduct(Number(seq));
  if (!product) return {};
  const provider = product.ofrinstnm ? `${product.ofrinstnm} ` : '';
  const limit = product.lnlmt ? ` 한도 ${product.lnlmt.toLocaleString('ko-KR')}만원` : '';
  const target = product.targetTags.length ? `, ${product.targetTags.slice(0, 2).join('·')} 대상` : '';
  return {
    title: qualifiedTitle(
      product.finprdnm,
      product.ofrinstnm ? decodeEntities(product.ofrinstnm) : null,
      '한도·금리 — 주거금융',
    ),
    description: `${provider}${product.finprdnm}${limit}${target}. 금리·자격요건·신청방법을 한눈에 확인하세요.`,
    alternates: { canonical: `/finance/${seq}` },
  };
}

export default async function LoanDetailPage({ params }: { params: Promise<{ seq: string }> }) {
  const { seq } = await params;
  const product = await getLoanProduct(Number(seq));
  if (!product) notFound();

  const raw = product.rawJson as Record<string, unknown>;
  const rltsite = isDisplayable(raw.rltsite) ? String(raw.rltsite) : null;
  const related = recommendLoans(product, await getLoanSummaries(), MAX_RELATED);
  const discovery = await getLoanDiscovery(product);
  // 만기일시상환 상품만 '대출 이자 계산기'를 '한눈에' 바로 아래 노출(계산은 브라우저).
  const calculator = loanCalculatorConfig(product);

  const loanFaq = composeDetailFaq(
    buildLoanFaq({
      finprdnm: product.finprdnm,
      lnlmt: product.lnlmt,
      irt: product.irt,
      ofrinstnm: product.ofrinstnm,
      targetTags: product.targetTags,
      updatedAt: product.updatedAt,
    }),
  );

  const glance = visibleSectionFields(raw, LOAN_SECTIONS[0]);
  const { headline, rest } = splitGlance(glance);
  const ctaHref = loanCtaHref(rltsite);

  return (
    <div>
      <JsonLd
        data={[
          financialProductSchema({
            type: 'LoanOrCredit',
            name: product.finprdnm,
            url: `${SITE_URL}/finance/${seq}`,
            providerName: product.ofrinstnm ?? '서민금융진흥원',
            amount: product.lnlmt != null ? { currency: 'KRW', value: product.lnlmt * 10000 } : null,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '주거금융', url: `${SITE_URL}/finance` },
            { name: product.finprdnm, url: `${SITE_URL}/finance/${seq}` },
          ]),
        ]}
      />
      <LoanHero product={product} headline={headline} />

      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
        <main className="flex min-w-0 flex-col">
          {LOAN_SECTIONS.map((section, i) => {
            const visible = visibleSectionFields(raw, section);
            if (visible.length === 0) return null;

            // '한눈에' 핵심 수치는 머리 띠로 갔다. 나머지가 없어도 계산기는 같은 자리에 남는다.
            if (section.title === '한눈에') {
              return (
                <Fragment key={section.title}>
                  {rest.length > 0 && (
                    <DetailSection titleId="loan-sec-0-h" title="한눈에" bodyClassName="md:px-6 md:py-1">
                      <KeyValueList items={rest} />
                    </DetailSection>
                  )}
                  {calculator && <InterestCalculator variant="loan" {...calculator} />}
                </Fragment>
              );
            }

            return (
              <DetailSection key={section.title} titleId={`loan-sec-${i}-h`} title={section.title} bodyClassName="md:px-6 md:py-1">
                <KeyValueList items={visible} />
              </DetailSection>
            );
          })}

          <div className="mt-2.5 px-4 md:mt-4 md:px-0">
            <SourceCaption ids={['kinfa-loan']} />
            <p className="mt-2 rounded-field bg-fill-subtle px-3.5 py-3 text-[13px] leading-relaxed text-muted">
              데이터 기준일 {formatAsOf(product.updatedAt)} · 대출한도·금리·상환조건은 상품 안내 기준이며 변경될 수 있어{' '}
              <strong className="font-semibold">실제와 다를 수 있습니다</strong>. 실제 한도·금리는 소득·부채 등 개인
              상황에 따라 달라지니, 정확한 내용은 취급기관·서민금융진흥원에서 확인하세요.
            </p>
          </div>

          <RelatedLoans items={related} />
          <LoanDiscoverySection discovery={discovery} />
          <BoardBriefingSection />
          <RelatedGuides pageKey="finance" variant="section" />
          {loanFaq && <Faq items={loanFaq} variant="block" />}
        </main>

        <aside className="min-w-0 lg:pt-0">
          <LoanSidebar product={product} rltsite={rltsite} />
        </aside>
      </div>
      {ctaHref && <MobileStickyCta href={ctaHref}>관련 사이트에서 보기 →</MobileStickyCta>}
    </div>
  );
}
