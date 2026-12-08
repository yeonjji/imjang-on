import Link from 'next/link';
import { FEATURED_ANALYSIS as A } from '@/lib/home/featured-analysis';

/** 홈 '데이터로 읽는 부동산' — 가이드 원문 수치를 막대 + 표로(표가 수치의 기준, 막대는 장식). */
export function HomeFeaturedAnalysis() {
  const href = `/guide/${A.guideSlug}`;
  const meta: [string, string][] = [
    ['집계 대상', A.meta.target],
    ['기간', A.meta.period],
    ['제외', A.meta.excluded],
    ['집계일', A.meta.asOf],
    ['출처', A.meta.source],
  ];
  return (
    <section className="mt-12" aria-labelledby="home-analysis-h">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <div>
          <h2 id="home-analysis-h" className="text-xl font-black tracking-tight text-[var(--color-blue-dark)] md:text-[22px]">데이터로 읽는 부동산</h2>
          <p className="mt-0.5 text-sm text-[var(--color-muted)]">임장ON이 공공 원자료를 직접 집계한 결과입니다.</p>
        </div>
        <Link href="/guide" className="shrink-0 text-[13px] font-bold text-[var(--color-blue)] hover:underline">분석 가이드 전체 →</Link>
      </div>
      <div className="grid grid-cols-1 gap-6 rounded-[22px] border border-[var(--color-line)] bg-white p-5 shadow-[var(--shadow-soft)] md:grid-cols-2 md:gap-8 md:p-7">
        <div>
          <p className="text-xs font-extrabold text-[var(--color-blue)]">{A.eyebrow}</p>
          <h3 className="mt-1.5 text-lg font-black leading-snug text-[var(--color-blue-dark)] md:text-[22px]">{A.title}</h3>
          <p className="mt-2 text-sm text-[var(--color-muted-on-soft)]">{A.body}</p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-[var(--color-soft)] px-4 py-3 text-sm">
            {meta.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-bold text-[var(--color-muted-on-soft)]">{k}</dt>
                <dd className="text-[var(--color-text)]">{v}</dd>
              </div>
            ))}
          </dl>
          <Link href={href} className="mt-3.5 inline-block text-sm font-extrabold text-[var(--color-blue)] hover:underline">원문 분석과 비교 방법 보기 →</Link>
        </div>
        <figure className="m-0 flex flex-col gap-2">
          <figcaption className="text-sm font-bold text-[var(--color-text)]">{A.metric}</figcaption>
          <div aria-hidden="true" className="flex flex-col gap-2">
            {A.rows.map((row) => {
              const hl = row.label === A.highlight;
              return (
                <div key={row.label} className="grid grid-cols-[6em_minmax(0,1fr)_3.6em] items-center gap-2.5 text-sm">
                  <span className={hl ? 'font-extrabold text-[var(--color-blue-dark)]' : ''}>{row.label}</span>
                  <span className="h-3 overflow-hidden rounded-md bg-[#e2ebf8]">
                    <span className={`block h-full rounded-md ${hl ? 'bg-[var(--color-blue)]' : 'bg-[#93b4ee]'}`} style={{ width: `${row.pct}%` }} />
                  </span>
                  <strong className="text-right tabular-nums">{`${row.pct.toFixed(1)}%`}</strong>
                </div>
              );
            })}
          </div>
          <table className="mt-2 w-full border-collapse text-sm tabular-nums">
            <caption className="sr-only">건물 유형별 등록 건물 수와 1년간 매매 0건 비율</caption>
            <thead>
              <tr className="text-xs text-[var(--color-muted-on-soft)]">
                <th scope="col" className="border-b border-[var(--color-line)] px-2 py-1.5 text-left font-bold">구분</th>
                <th scope="col" className="border-b border-[var(--color-line)] px-2 py-1.5 text-right font-bold">등록 건물</th>
                <th scope="col" className="border-b border-[var(--color-line)] px-2 py-1.5 text-right font-bold">매매 0건</th>
              </tr>
            </thead>
            <tbody>
              {A.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="border-b border-[var(--color-line)] px-2 py-1.5 text-left font-normal">{row.label}</th>
                  <td className="border-b border-[var(--color-line)] px-2 py-1.5 text-right">{`${row.buildings.toLocaleString('ko-KR')}곳`}</td>
                  <td className="border-b border-[var(--color-line)] px-2 py-1.5 text-right">{`${row.pct.toFixed(1)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </div>
    </section>
  );
}
