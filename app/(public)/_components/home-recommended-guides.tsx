import Link from 'next/link';

export interface HomeGuideCard { slug: string; title: string; summary: string; label: string }

/** 홈 '계약하기 전에 읽어 볼 가이드' — 게시된 가이드의 실제 제목·요약(lib/home/recommended-guides 순서). */
export function HomeRecommendedGuides({ guides }: { guides: HomeGuideCard[] }) {
  if (guides.length === 0) return null;
  return (
    <section className="mt-12" aria-labelledby="home-guides-h">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <div>
          <h2 id="home-guides-h" className="text-xl font-black tracking-tight text-[var(--color-blue-dark)] md:text-[22px]">계약하기 전에 읽어 볼 가이드</h2>
          <p className="mt-0.5 text-sm text-[var(--color-muted)]">운영 데이터로 직접 세어 본 분석입니다.</p>
        </div>
        <Link href="/guide" className="shrink-0 text-[13px] font-bold text-[var(--color-blue)] hover:underline">가이드 전체 →</Link>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-3.5">
        {guides.map((g) => (
          <Link
            key={g.slug}
            href={`/guide/${g.slug}`}
            className="flex flex-col gap-1.5 rounded-[22px] border border-[var(--color-line)] bg-white p-5 shadow-[var(--shadow-soft)] transition-colors hover:border-[var(--color-blue)]"
          >
            <span className="self-start rounded-full bg-[var(--color-sky-soft)] px-2.5 py-px text-xs font-extrabold text-[var(--color-blue-dark)]">{g.label}</span>
            <strong className="text-base leading-snug text-[var(--color-blue-dark)]">{g.title}</strong>
            <span className="line-clamp-3 text-sm text-[var(--color-muted-on-soft)]">{g.summary}</span>
            <span className="mt-auto pt-1 text-sm font-extrabold text-[var(--color-blue)]">읽어 보기 →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
