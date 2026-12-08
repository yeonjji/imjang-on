import Link from 'next/link';
import { Block } from '@/components/ui/block';
import { HOME_UPDATE_ROWS } from '@/lib/data-update-cycles';

/** 홈 '데이터 출처·갱신 안내' — 갱신 주기는 /about과 같은 공용 상수(실제 타이머와 테스트로 묶임). */
export function HomeDataSources() {
  return (
    <Block
      as="section"
      standalone
      tone="subtle"
      aria-labelledby="home-sources-h"
      className="flex flex-col gap-6 md:flex-row md:flex-wrap md:gap-8 md:p-7"
    >
      <div className="md:flex-[1_1_320px]">
        <h2 id="home-sources-h" className="text-[17px] font-bold text-ink md:text-lg">임장ON의 데이터는 어디서 오나요?</h2>
        <p className="mt-1.5 text-sm text-ink-sub">
          국토교통부·한국부동산원·건강보험심사평가원·교육부 같은 공공기관의 원자료를 받아 정리하고, 같은 동네끼리 비교할 수 있게 집계합니다. 페이지마다 출처와 기준일을 함께 표시합니다.
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-bold text-brand">
          <Link href="/about" className="hover:underline">서비스 소개 →</Link>
          <Link href="/data-source" className="hover:underline">데이터 출처 전체 →</Link>
        </div>
      </div>
      <div className="overflow-x-auto md:flex-[1.4_1_460px]">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">주요 데이터와 갱신 주기</caption>
          <thead>
            <tr>
              <th scope="col" className="border-b border-line py-2 pr-3 text-left text-sm font-semibold text-muted">데이터</th>
              <th scope="col" className="border-b border-line py-2 pr-3 text-left text-sm font-semibold text-muted">제공기관</th>
              <th scope="col" className="border-b border-line py-2 pr-3 text-left text-sm font-semibold text-muted">갱신</th>
            </tr>
          </thead>
          <tbody>
            {HOME_UPDATE_ROWS.map((r) => (
              <tr key={r.data}>
                <td className="border-b border-fill py-2.5 pr-3 align-top">{r.data}</td>
                <td className="border-b border-fill py-2.5 pr-3 align-top">{r.provider}</td>
                <td className="whitespace-nowrap border-b border-fill py-2.5 align-top font-bold text-ink">{r.cycle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Block>
  );
}
