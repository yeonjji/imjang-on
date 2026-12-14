import Link from 'next/link';
import { HeroSearch } from './hero-search';
import { HomePurposeCards } from './home-purpose-cards';
import type { PopularRegion } from '@/lib/region';

/**
 * 홈 히어로의 파란 박스. 서비스 가치 문구 + 검색·인기 지역·주요 버튼 + 목적별 바로가기 카드.
 * 예전 이모지 아이콘 그리드(TypeIconGrid)는 2026-12-08 개편으로 목적별 카드가 됐고, 2026-12-14 D안으로
 * 그 카드가 본문 섹션에서 버튼 아래로 올라왔다(오른쪽 패널보다 짧던 왼쪽 빈자리 채움).
 *
 * 2열 배치(오른쪽 동네 거래 카드와 나란히)는 page.tsx의 래퍼가 정한다. 히어로가
 * 스스로 그리드가 되면 카드가 이 박스의 패딩 안에 들어가고, 그러면 박스 전체가
 * 카드 높이에 끌려 부풀어 왼쪽 아래에 죽은 여백이 남는다(실측 158px).
 */
export function HeroSection({ popularRegions }: { popularRegions: PopularRegion[] }) {
  return (
    <section className="flex flex-col gap-3.5 border-b border-line bg-surface px-4 pb-6 pt-[18px] md:gap-[18px] md:px-6 md:pb-11 md:pt-12 xl:border-0 xl:bg-transparent xl:p-0">
      <span className="text-[13px] font-bold text-brand">
        집을 고르는 데 필요한 공공 기록
      </span>
      <h1 className="text-[27px] font-extrabold leading-[1.28] tracking-[-0.035em] text-ink md:text-[38px] md:leading-[1.24]">
        집값부터 생활환경까지,<br />
        살고 싶은 동네를 알아보세요
      </h1>
      <p className="max-w-[56ch] text-[15px] text-ink-sub">
        실제 거래가격, 청약 일정, 주거비와 주변 생활시설을 한곳에서 확인하고 비교해 보세요.
      </p>

      <HeroSearch popularRegions={popularRegions} />

      <div className="grid grid-cols-2 gap-2 md:flex">
        <Link
          href="/list"
          className="rounded-field bg-brand px-[22px] py-3 text-center font-bold text-white hover:bg-brand-strong"
        >
          실거래가 찾기
        </Link>
        <Link
          href="/subscription"
          className="rounded-field border border-line bg-surface px-4 py-[11px] text-center font-bold text-ink hover:bg-fill"
        >
          청약 일정 보기
        </Link>
      </div>

      <HomePurposeCards />
    </section>
  );
}
