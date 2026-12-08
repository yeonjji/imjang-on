import Link from 'next/link';
import { HOME_UPDATE_ROWS } from '@/lib/data-update-cycles';

/** 홈 '데이터 출처·갱신 안내' — 갱신 주기는 /about과 같은 공용 상수(실제 타이머와 테스트로 묶임). */
export function HomeDataSources() {
  return (
    <section
      className="mt-12 grid grid-cols-1 gap-6 rounded-[22px] border border-[var(--color-line)] bg-white p-5 shadow-[var(--shadow-soft)] md:grid-cols-[0.8fr_1.2fr] md:p-6"
      aria-labelledby="home-sources-h"
    >
      <div>
        <h2 id="home-sources-h" className="text-lg font-black text-[var(--color-blue-dark)]">임장ON의 데이터는 어디서 오나요?</h2>
        <p className="mt-1.5 text-sm text-[var(--color-muted-on-soft)]">
          국토교통부·한국부동산원·건강보험심사평가원·교육부 같은 공공기관의 원자료를 받아 정리하고, 같은 동네끼리 비교할 수 있게 집계합니다. 페이지마다 출처와 기준일을 함께 표시합니다.
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-extrabold text-[var(--color-blue)]">
          <Link href="/about" className="hover:underline">서비스 소개 →</Link>
          <Link href="/data-source" className="hover:underline">데이터 출처 전체 →</Link>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">주요 데이터와 갱신 주기</caption>
          <thead>
            <tr className="text-xs text-[var(--color-muted-on-soft)]">
              <th scope="col" className="border-b border-[var(--color-line)] px-2 py-1.5 text-left font-bold">데이터</th>
              <th scope="col" className="border-b border-[var(--color-line)] px-2 py-1.5 text-left font-bold">제공기관</th>
              <th scope="col" className="border-b border-[var(--color-line)] px-2 py-1.5 text-left font-bold">갱신</th>
            </tr>
          </thead>
          <tbody>
            {HOME_UPDATE_ROWS.map((r) => (
              <tr key={r.data}>
                <td className="border-b border-[var(--color-line)] px-2 py-1.5 align-top">{r.data}</td>
                <td className="border-b border-[var(--color-line)] px-2 py-1.5 align-top">{r.provider}</td>
                <td className="whitespace-nowrap border-b border-[var(--color-line)] px-2 py-1.5 align-top font-bold text-[var(--color-blue-dark)]">{r.cycle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
