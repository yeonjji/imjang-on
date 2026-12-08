import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Block } from '@/components/ui/block';
import { Section } from '@/components/ui/section';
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
    <Section
      titleId="home-analysis-h"
      title="데이터로 읽는 부동산"
      caption="임장ON이 공공 원자료를 직접 집계한 결과입니다."
      action={<Link href="/guide" className="text-sm font-semibold text-ink-sub hover:text-ink">분석 가이드 전체 →</Link>}
    >
      <Block className="flex flex-col gap-6 md:flex-row md:flex-wrap md:gap-9 md:p-7">
        <div className="flex flex-col md:min-w-0 md:flex-[1_1_420px]">
          <Badge tone="brand" className="self-start text-sm">{A.eyebrow}</Badge>
          <h3 className="mt-2 text-lg font-extrabold leading-[1.35] tracking-[-0.02em] text-ink md:text-[21px]">{A.title}</h3>
          <p className="mt-2 text-sm text-ink-sub">{A.body}</p>
          <dl className="mt-4 grid grid-cols-[72px_1fr] gap-x-3 gap-y-1 border-t border-fill pt-3 text-sm">
            {meta.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-medium text-muted">{k}</dt>
                <dd className="text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <Link href={href} className="mt-3.5 inline-block text-sm font-bold text-brand hover:underline">원문 분석과 비교 방법 보기 →</Link>
        </div>
        <figure className="m-0 flex flex-col gap-2 md:min-w-0 md:flex-[1_1_380px]">
          <figcaption className="text-sm font-bold text-ink">{A.metric}</figcaption>
          <div aria-hidden="true" className="flex flex-col gap-2">
            {A.rows.map((row) => {
              const hl = row.label === A.highlight;
              return (
                <div key={row.label} className="grid grid-cols-[6em_minmax(0,1fr)_3.6em] items-center gap-2.5 text-sm">
                  <span className={hl ? 'font-bold text-ink' : 'text-ink-sub'}>{row.label}</span>
                  <span className="h-2 overflow-hidden rounded-[4px] bg-fill">
                    <span className="block h-full rounded-[4px] bg-brand" style={{ width: `${row.pct}%` }} />
                  </span>
                  <strong className="text-right tabular-nums">{`${row.pct.toFixed(1)}%`}</strong>
                </div>
              );
            })}
          </div>
          <table className="mt-2 w-full border-collapse text-sm tabular-nums">
            <caption className="sr-only">건물 유형별 등록 건물 수와 1년간 매매 0건 비율</caption>
            <thead>
              <tr>
                <th scope="col" className="border-b border-line py-2 text-left text-sm font-semibold text-muted">구분</th>
                <th scope="col" className="border-b border-line py-2 text-right text-sm font-semibold text-muted">등록 건물</th>
                <th scope="col" className="border-b border-line py-2 text-right text-sm font-semibold text-muted">매매 0건</th>
              </tr>
            </thead>
            <tbody>
              {A.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="border-b border-fill py-2.5 text-left font-normal">{row.label}</th>
                  <td className="border-b border-fill py-2.5 text-right">{`${row.buildings.toLocaleString('ko-KR')}곳`}</td>
                  <td className="border-b border-fill py-2.5 text-right">{`${row.pct.toFixed(1)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </Block>
    </Section>
  );
}
