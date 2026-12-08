import Link from 'next/link';
import { formatBillion } from '@/lib/format';
import type { MarketBriefing } from '@/lib/briefing';
import { SourceCaption } from '@/components/ui/source-caption';
import { Section } from '@/components/ui/section';
import { Block, rowClass } from '@/components/ui/block';
import { cn } from '@/lib/cn';

/** 시군구로 필터된 실거래가 목록 링크. sido가 있으면 필터 패널에서 선택 상태로 표시된다. */
function listRegionHref({ sigunguCode, sido }: { sigunguCode: string; sido: string }): string {
  const qs = new URLSearchParams({ region: sigunguCode });
  if (sido) qs.set('sido', sido);
  return `/list?${qs.toString()}`;
}

export function MarketBriefing({ briefing }: { briefing: MarketBriefing | null }) {
  if (!briefing) return null;
  const { summary, popularRegions, surgeRegions, hashtags, refDate, isFallback } = briefing;
  const maxCount = popularRegions[0]?.count ?? 1;
  const [, mm, dd] = refDate.split('-');

  return (
    <Section
      titleId="home-briefing-h"
      title="📈 오늘의 부동산 한입 브리핑"
      caption={`${Number(mm)}월 ${Number(dd)}일${isFallback ? ' 최근' : ''} 수집 기준 · 매매`}
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {hashtags.map((t) => (
          <span key={t} className="rounded-chip border border-line bg-surface px-[11px] py-1.5 text-sm font-semibold text-ink-sub">
            {t}
          </span>
        ))}
      </div>

      {/* 오늘의 실거래 한눈에 */}
      <Block className="md:px-2 md:py-[22px]">
        <h3 className="text-base font-bold text-ink md:px-5">오늘 시장에서 무슨 일이 있었나</h3>
        <div className="mt-3 grid grid-cols-2 gap-3.5 md:flex md:flex-wrap md:gap-0">
          <Tile k="🧾 오늘 등록된 실거래" v={`${summary.txCount.toLocaleString('ko-KR')}건`} sub="전국 매매 신고분" href="/list" />
          {summary.highest && (
            <Tile k="🔥 최고가 거래" v={formatBillion(summary.highest.amountManwon)} sub={`${summary.highest.regionLabel} · ${summary.highest.propertyName}`} href={`/${summary.highest.slug}/${summary.highest.propertyId}`} />
          )}
          {summary.lowest && (
            <Tile k="📉 최저가 거래" v={formatBillion(summary.lowest.amountManwon)} sub={`${summary.lowest.regionLabel} · ${summary.lowest.propertyName}`} href={`/${summary.lowest.slug}/${summary.lowest.propertyId}`} />
          )}
          {summary.topRegion && (
            <Tile k="🚀 가장 많이 거래된 지역" v={summary.topRegion.label} sub={`${summary.topRegion.count}건`} href={listRegionHref(summary.topRegion)} />
          )}
          {summary.topAreaBand && <Tile k="💡 최다 거래 평형" v={summary.topAreaBand.label.replace('전용 ', '')} sub="전용면적 기준" href={`/list?area=${summary.topAreaBand.areaRange}`} />}
        </div>
      </Block>

      <div className="mt-4 flex flex-col gap-4 md:flex-row">
        {/* 인기 동네 TOP5 */}
        {popularRegions.length > 0 && (
          <Block className="md:flex-1 md:p-[22px]">
            <h3 className="mb-3.5 text-base font-bold text-ink">오늘 가장 인기있는 동네</h3>
            <ul className="flex flex-col gap-2.5">
              {popularRegions.map((r, i) => (
                <li key={r.code} className="flex items-center gap-3">
                  <span className="w-4 flex-none text-sm font-bold text-ink">{i + 1}</span>
                  <Link href={listRegionHref(r)} className="w-[88px] flex-none truncate text-sm font-bold text-ink hover:underline">{r.label}</Link>
                  <span className="h-2 flex-1 overflow-hidden rounded-[4px] bg-fill">
                    <span className="block h-full rounded-[4px] bg-brand" style={{ width: `${Math.max(8, (r.count / maxCount) * 100)}%` }} />
                  </span>
                  <span className="w-9 text-right text-sm tabular-nums text-ink">{r.count}건</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        {/* 거래량 급증 동네 */}
        {surgeRegions.length > 0 && (
          <Block className="md:flex-1 md:p-[22px]">
            <h3 className="mb-2 text-base font-bold text-ink">오늘의 발견</h3>
            <p className="mb-3 text-sm text-muted">최근 30일 거래량이 직전 30일보다 급증한 지역</p>
            <ul>
              {surgeRegions.map((s) => (
                <li key={s.code} className={rowClass}>
                  <Link href={listRegionHref(s)} className="text-sm font-bold text-ink hover:underline">
                    📍 {s.label}
                    <small className="mt-0.5 block text-[13px] font-medium text-muted">최근 30일 {s.recent}건 (직전 {s.prev}건)</small>
                  </Link>
                  <span className="text-[15px] font-bold tabular-nums text-deal-jeonse">+{s.changePct}%</span>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>

      <SourceCaption ids={['molit-rtms']} />
    </Section>
  );
}

function Tile({ k, v, sub, href }: { k: string; v: string; sub: string; href?: string }) {
  const body = (
    <div className="h-full md:px-5 md:py-1">
      <div className="flex items-center gap-1.5 text-[13px] text-muted">{k}</div>
      <div className={cn('mt-1.5 text-[21px] font-extrabold leading-tight tabular-nums text-ink md:text-2xl', href && 'hover:underline')}>{v}</div>
      <div className="mt-0.5 truncate text-[13px] text-muted">{sub}</div>
    </div>
  );
  return (
    <div className="md:min-w-0 md:flex-[1_1_170px] md:border-l md:border-fill md:first:border-l-0">
      {href ? <Link href={href} className="block h-full">{body}</Link> : body}
    </div>
  );
}
