import { TypeHub } from './_components/type-hub';
import { HeroSection } from './_components/hero-section';
import { AmenityHub } from './_components/amenity-hub';
import { MarketBriefing } from './_components/market-briefing';
import { WeeklySubscriptionBoard } from './_components/weekly-subscription-board';
import { HomeNews } from './_components/home-news';
import { DongTransactionPanel } from './_components/dong-transaction-panel';
import { HomePurposeCards } from './_components/home-purpose-cards';
import { HomeFeaturedAnalysis } from './_components/home-featured-analysis';
import { HousingCostCalculator } from './_components/housing-cost-calculator';
import { HomeRecommendedGuides } from './_components/home-recommended-guides';
import { HomeDataSources } from './_components/home-data-sources';
import { heroRowClass, HERO_BAND_CLASS, HERO_CONTAINER_CLASS, HOME_BODY_CLASS } from './_components/home-layout';
import { cn } from '@/lib/cn';
import { getHomeGuides } from '@/lib/home/recommended-guides';
import { getHomeWeekBoard } from '@/lib/subscription';
import { readHomeSnapshot } from '@/lib/dashboard-snapshot';
import { getHomeLatestPosts } from '@/lib/board/post';
import { isBoardPublic } from '@/lib/board/visibility';
import { getSidoList } from '@/lib/region';
import { readDongOptions, pickTopDong } from '@/lib/dong-options';
import { getDongTransactions } from '@/lib/transaction/dong';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '전국 아파트·오피스텔·연립다세대 실거래가',
  description: '집값부터 생활환경까지. 아파트·오피스텔·빌라 실거래가, 청약 일정, 월 주거비 계산과 학교·병원 등 주변 생활시설을 공공 기록으로 확인하고 같은 동네끼리 비교해 보세요.',
};

// 홈 데이터는 일일 ETL 스냅샷/추정치라 ISR로 캐시한다(15분). 매 요청 원본 렌더 대신
// 캐시를 서빙해 Fast Origin Transfer·Fluid를 절감한다. 빌드타임 빈 프리렌더는
// 배포 후 warm-hub-cache 워크플로가 revalidate + 워밍으로 즉시 실데이터로 교체한다.
export const revalidate = 900;

/**
 * 런타임 DB 블립(커넥션 한계 등)으로 일부 쿼리가 실패해도
 * 페이지 전체가 죽지 않도록 항목별 fallback으로 폴백한다.
 */
async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (err) {
    console.error('[home] data fetch failed during render, using fallback', err);
    return fallback;
  }
}

export default async function HomePage() {
  const [snapshot, weeklyBoard, latestPosts, sidoList, guides] = await Promise.all([
    // 브리핑·인기지역은 5M행 집계라 요청 경로에서 너무 느리다. 일일 ingest가 미리 계산해 둔 스냅샷을 즉시 읽는다.
    safe(readHomeSnapshot(), { briefing: null, popularRegions: [] }),
    safe(getHomeWeekBoard(), {
      summary: { open: 0, upcoming: 0, closed: 0 },
      total: 0,
      days: [],
    }),
    safe(isBoardPublic() ? getHomeLatestPosts(5) : Promise.resolve([]), []),
    safe(getSidoList(), []),
    safe(getHomeGuides(), []),
  ]);
  const { briefing, popularRegions } = snapshot;

  // 히어로 오른쪽 동네 거래 패널의 첫 화면은 인기 지역 1위 시군구의 거래 최다 동을
  // 서버가 그린다. 드롭다운을 바꾸면 그때부터 클라이언트가 조회한다.
  // topDong은 dongs에서 파생한다 — 같은 시군구의 동 목록 스냅샷을 두 번 읽지 않는다.
  const top = popularRegions[0] ?? null;
  const dongs = top ? await safe(readDongOptions(top.sigunguCode), []) : [];
  const topDong = pickTopDong(dongs);
  const dongItems =
    top && topDong
      ? await safe(
          getDongTransactions({
            sigunguCode: top.sigunguCode,
            umd: topDong.umd,
            propertyType: 'APARTMENT',
            limit: 12,
          }),
          [],
        )
      : [];

  const panel =
    top && topDong ? (
      <DongTransactionPanel
        initialSido={top.sido}
        initialSigunguCode={top.sigunguCode}
        initialSigunguName={top.sigungu}
        initialUmd={topDong.umd}
        initialDongs={dongs}
        initialItems={dongItems}
        sidoList={sidoList}
      />
    ) : null;

  return (
    <>
      <div className={HERO_BAND_CLASS}>
        <div className={cn(HERO_CONTAINER_CLASS, heroRowClass(panel !== null))}>
          <HeroSection popularRegions={popularRegions} />
          {panel}
        </div>
      </div>

      <div className={HOME_BODY_CLASS}>

      {/* 2026-12-08 개편 순서: 목적별 카드 → 대표 분석 → 청약 → 주거비 계산기 → 추천 가이드 → 기존 허브 → 브리핑 → 출처 안내.
          데이터 보유량 통계 바는 비공개 데이터가 섞인 수치라 홈에서 뺐다(lib/stats는 그대로). */}
      <HomePurposeCards />

      <HomeFeaturedAnalysis />

      <WeeklySubscriptionBoard board={weeklyBoard} />

      <section id="housing-cost" className="mt-12 scroll-mt-24" aria-labelledby="home-housing-h">
        <h2 id="home-housing-h" className="mb-4 text-xl font-black tracking-tight text-[var(--color-blue-dark)] md:text-[22px]">월 주거비 계산기</h2>
        <HousingCostCalculator />
      </section>

      <HomeRecommendedGuides guides={guides} />

      <div className="mt-12">
        <TypeHub />
      </div>

      <div id="life" className="scroll-mt-24">
        <AmenityHub />
      </div>

      <MarketBriefing briefing={briefing} />

      <HomeDataSources />

      <HomeNews posts={latestPosts} />
      </div>
    </>
  );
}
