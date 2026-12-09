export interface FaqTocItem {
  id: string;
  label: string;
}

/** 모바일·태블릿(lg 미만): 사이트 헤더(72px) 바로 아래 sticky 칩 줄. 앵커 링크만. */
export function FaqTocChips({ items }: { items: FaqTocItem[] }) {
  return (
    <nav aria-label="주제" className="sticky top-[72px] z-10 border-b border-line bg-surface lg:hidden">
      <div className="flex gap-1.5 overflow-x-auto px-4 py-2.5">
        {items.map(({ id, label }) => (
          <a
            key={id}
            href={`#${id}`}
            className="shrink-0 whitespace-nowrap rounded-chip bg-fill px-3 py-2 text-sm font-semibold text-ink-sub hover:text-ink"
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** 데스크톱(lg 이상): 왼쪽 220px 목차. 앵커 링크만. */
export function FaqTocAside({ items }: { items: FaqTocItem[] }) {
  return (
    <aside className="sticky top-[96px] hidden w-[220px] shrink-0 pt-8 lg:block">
      <nav
        aria-label="주제"
        className="max-h-[calc(100vh-112px)] overflow-y-auto rounded-section border border-line bg-surface p-2.5"
      >
        <p className="px-3 py-1.5 text-[15px] font-bold text-ink">주제</p>
        {items.map(({ id, label }) => (
          <a
            key={id}
            href={`#${id}`}
            className="block rounded-chip px-3 py-[7px] text-sm text-ink-sub hover:bg-fill hover:text-ink"
          >
            {label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
