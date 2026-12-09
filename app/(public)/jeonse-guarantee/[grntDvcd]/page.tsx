import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getJeonseProduct, getProductRegions } from '@/lib/jeonse/detail';
import { formatWon, bankNames } from '@/lib/jeonse/labels';
import { getTransactionTeaser } from '@/lib/board/detail-teasers';
import { getWeeklySubscriptions, flattenWeeklyBoard } from '@/lib/subscription';
import { getLoanSummaries, type LoanSummary } from '@/lib/loan/list';
import { relatedLoansForJeonse } from '@/lib/jeonse/related-loans';
import { JeonseHero } from './_components/jeonse-hero';
import { JeonseSidebar } from './_components/jeonse-sidebar';
import { JeonseDiscoverySection } from './_components/jeonse-discovery-section';
import { BoardBriefingSection } from '@/app/(public)/_components/board-briefing-section';
import { RelatedGuides } from '@/app/(public)/_components/related-guides';
import { Faq } from '@/app/(public)/_components/faq';
import { composeDetailFaq } from '@/lib/faq/compose';
import { buildJeonseFaq } from '@/lib/faq/builders/jeonse';
import { shortSidoFromRegionCode } from '@/lib/region';
import { DetailSection } from '@/components/ui/detail-section';
import { KeyValueList } from '@/app/(public)/finance/_components/detail-parts';
import { MobileStickyCta } from '@/app/(public)/finance/_components/mobile-sticky-cta';
import { InterestCalculator } from '@/components/ui/interest-calculator';
import { SourceCaption } from '@/components/ui/source-caption';
import { JsonLd, breadcrumbSchema, financialProductSchema } from '@/lib/seo/json-ld';
import { SITE_URL } from '@/lib/site';

export const revalidate = 86_400;

// 빈 배열 → 프리빌드 없이 첫 요청 시 렌더 후 revalidate 동안 ISR 캐시(dynamicParams 기본 true).
// 빌드타임에 각 상세를 프리렌더하지 않아 빌드가 Supabase에 접근하지 않는다 — 빌드 중 DB 블립으로
// 배포가 깨지는 것을 방지(subscription/board 등과 동일 패턴).
export function generateStaticParams() { return []; }

export async function generateMetadata({
  params,
}: {
  params: Promise<{ grntDvcd: string }>;
}): Promise<Metadata> {
  const { grntDvcd } = await params;
  const p = await getJeonseProduct(grntDvcd);
  if (!p) return {};
  return {
    title: `${p.rcmdProdNm} — 전세자금보증`,
    description: `${p.rcmdProdNm}의 신청 대상·예상 보증료율·최대 한도·취급은행을 한눈에. 한국주택금융공사(HF) 전세자금보증 상품 안내.`,
    alternates: { canonical: `/jeonse-guarantee/${grntDvcd}` },
  };
}

export default async function JeonseGuaranteeDetailPage({ params }: { params: Promise<{ grntDvcd: string }> }) {
  const { grntDvcd } = await params;
  const product = await getJeonseProduct(grntDvcd);
  if (!product) notFound();

  const jeonseFaq = composeDetailFaq(
    buildJeonseFaq({
      rcmdProdNm: product.rcmdProdNm,
      maxLoanLmtAmt: product.maxLoanLmtAmt,
      rentGrntMaxLoanLmtRate: product.rentGrntMaxLoanLmtRate,
      exptGrfeRateCont: product.exptGrfeRateCont,
      grntReqTrgtDvcd: product.grntReqTrgtDvcd,
      rcmdGrntProdDvcd: product.rcmdGrntProdDvcd,
      trtBankCont: product.trtBankCont,
      updatedAt: product.updatedAt,
    }),
  );
  const regions = await getProductRegions(grntDvcd);

  const [briefing, weeklyBoard, allLoans] = await Promise.all([
    getTransactionTeaser(),
    getWeeklySubscriptions().catch(() => null),
    getLoanSummaries().catch(() => [] as LoanSummary[]),
  ]);
  const weeklySubscriptions = weeklyBoard ? flattenWeeklyBoard(weeklyBoard, 4) : [];
  const relatedLoans = relatedLoansForJeonse(product, allLoans, 3);

  const targets = product.reqTrgtCont
    ? product.reqTrgtCont.split('|').map((s) => s.trim()).filter(Boolean)
    : [];
  const banks = bankNames(product.trtBankCont);
  const raw = product.rawJson as Record<string, unknown>;
  const qscNm = typeof raw.qscNm === 'string' && raw.qscNm.trim() ? raw.qscNm.trim() : null;
  const qscTlno = typeof raw.qscTlno === 'string' && raw.qscTlno.trim() ? raw.qscTlno.trim() : null;

  return (
    <div>
      <JsonLd
        data={[
          financialProductSchema({
            type: 'FinancialProduct',
            name: product.rcmdProdNm,
            url: `${SITE_URL}/jeonse-guarantee/${grntDvcd}`,
            providerName: '한국주택금융공사',
            amount: product.maxLoanLmtAmt != null ? { currency: 'KRW', value: product.maxLoanLmtAmt } : null,
            feesAndCommissions: product.exptGrfeRateCont,
          }),
          breadcrumbSchema([
            { name: '홈', url: `${SITE_URL}/` },
            { name: '맞춤 전세보증 찾기', url: `${SITE_URL}/jeonse-guarantee` },
            { name: product.rcmdProdNm, url: `${SITE_URL}/jeonse-guarantee/${grntDvcd}` },
          ]),
        ]}
      />
      <JeonseHero product={product} />

      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
          <main className="flex min-w-0 flex-col">
            {targets.length > 0 && (
              <DetailSection titleId="jg-targets-h" title="신청 대상" bodyClassName="md:px-6 md:py-1">
                <ul>
                  {targets.map((t, i) => (
                    <li key={i} className="flex gap-2 border-t border-fill py-3 text-[15px] text-ink first:border-t-0">
                      <span aria-hidden className="text-brand">•</span>
                      <span className="min-w-0 break-keep break-words">{t}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            )}

            {(product.grntPrmeCont || product.intSprtCont) && (
              <DetailSection titleId="jg-pref-h" title="우대 · 이자지원" bodyClassName="md:px-6 md:py-1">
                <KeyValueList
                  items={[
                    ...(product.grntPrmeCont ? [{ label: '우대 내용', value: product.grntPrmeCont }] : []),
                    ...(product.intSprtCont ? [{ label: '이자 지원', value: product.intSprtCont }] : []),
                  ]}
                />
              </DetailSection>
            )}

            {/* 보증상품이라 대출금리·상환방식 데이터가 없다 → 금리·금액 모두 직접 입력, 보증한도는 넘기지 않는다. */}
            <InterestCalculator variant="jeonse" rate={{ kind: 'manual' }} />

            {regions.length > 0 && (
              <DetailSection titleId="jg-regions-h" title="지역별 최대 임차보증금" bodyClassName="md:px-6 md:py-1">
                <ul className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
                  {regions.map((r) => (
                    <li
                      key={r.trgtLwdgCd}
                      className="flex items-center justify-between border-t border-fill py-3 text-sm first:border-t-0 lg:[&:nth-child(2)]:border-t-0"
                    >
                      <span className="text-ink">{shortSidoFromRegionCode(r.trgtLwdgCd) ?? r.trgtLwdgCd}</span>
                      <span className="font-bold text-ink tabular-nums">{formatWon(r.maxRentGrntAmt)}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            )}

            <div className="mt-2.5 px-4 md:mt-4 md:px-0">
              <SourceCaption ids={['hf-jeonse-guarantee']} />
            </div>
          </main>

          <aside className="min-w-0">
            <JeonseSidebar
              banks={banks}
              contact={[qscNm, qscTlno].filter(Boolean).join(' · ') || null}
              guidUrl={product.guidUrl}
              updatedAt={product.updatedAt}
            />
          </aside>
        </div>

        <div className="lg:w-[calc(100%_-_300px)]">
          <JeonseDiscoverySection
            briefing={briefing}
            weeklySubscriptions={weeklySubscriptions}
            relatedLoans={relatedLoans}
          />

          <BoardBriefingSection heading="임장ON 브리핑" className="mt-10" />
          <RelatedGuides pageKey="jeonse-guarantee" variant="section" />
          {jeonseFaq && <Faq items={jeonseFaq} variant="block" />}
        </div>
      </div>
      {product.guidUrl && <MobileStickyCta href={product.guidUrl}>HF에서 신청·자세히 보기 ↗</MobileStickyCta>}
    </div>
  );
}
