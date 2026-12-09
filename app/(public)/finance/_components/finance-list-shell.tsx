import type { ReactNode } from 'react';

/** 금융 목록 셸: md부터 260px 필터 사이드바 + 본문 열. 모바일 필터는 mobileFilter 슬롯. */
export function FinanceListShell({
  mobileFilter,
  filterPanel,
  children,
}: {
  mobileFilter: ReactNode;
  filterPanel: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      {mobileFilter}
      <div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">
        <aside className="sticky top-[88px] hidden w-[260px] shrink-0 md:block">
          <div className="max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5">
            {filterPanel}
          </div>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </>
  );
}
