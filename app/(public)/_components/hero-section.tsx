import Link from 'next/link';
import { HeroSearch } from './hero-search';
import type { PopularRegion } from '@/lib/region';

/**
 * 홈 히어로의 파란 박스. 서비스 가치 문구 + 검색·인기 지역·주요 버튼.
 * 예전 이모지 아이콘 그리드(TypeIconGrid)는 2026-12-08 개편으로 목적별 카드(page.tsx)로 바뀌었다.
 *
 * 2열 배치(오른쪽 동네 거래 카드와 나란히)는 page.tsx의 래퍼가 정한다. 히어로가
 * 스스로 그리드가 되면 카드가 이 박스의 패딩 안에 들어가고, 그러면 박스 전체가
 * 카드 높이에 끌려 부풀어 왼쪽 아래에 죽은 여백이 남는다(실측 158px).
 */
export function HeroSection({ popularRegions }: { popularRegions: PopularRegion[] }) {
  return (
    <section className="rounded-[22px] border border-[var(--color-line)] bg-white shadow-[var(--shadow-soft)] p-6 md:p-10">
      <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-[var(--color-sky-soft)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-blue-dark)]">
        집을 고르는 데 필요한 공공 기록
      </span>
      <h1 className="text-2xl font-black leading-tight tracking-tight text-[var(--color-blue-dark)] md:text-4xl">
        집값부터 생활환경까지,<br />
        <span className="text-[var(--color-blue)]">살고 싶은 동네</span>를 알아보세요
      </h1>
      <p className="mt-3 max-w-[56ch] text-[15px] text-[var(--color-muted-on-soft)]">
        실제 거래가격, 청약 일정, 주거비와 주변 생활시설을 한곳에서 확인하고 비교해 보세요.
      </p>

      <HeroSearch popularRegions={popularRegions} />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/list"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-blue)] px-6 py-3.5 font-extrabold text-white"
        >
          실거래가 찾기
        </Link>
        <Link
          href="/subscription"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-line)] bg-white px-6 py-3.5 font-extrabold text-[var(--color-blue-dark)]"
        >
          청약 일정 보기
        </Link>
      </div>

    </section>
  );
}
