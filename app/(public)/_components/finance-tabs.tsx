import Link from 'next/link';
import { FINANCE_ITEMS } from './finance-menu';

interface Props {
  /** 현재 리스트의 정확한 path(쿼리 제외). 예: '/finance', '/jeonse-guarantee' */
  currentHref: string;
}

/**
 * 금융정보 리스트 페이지(서민금융 · 전세보증) 상단의 형제 탭 바.
 * 생활편의 SiblingTabs와 동일한 밑줄식 스타일. 두 항목 모두 상시 노출이라
 * SoonModal·live 분기 없이 Link/span만 렌더한다.
 */
export function FinanceTabs({ currentHref }: Props) {
  return (
    <div data-testid="finance-tabs" className="-mb-px">
      <nav aria-label="금융정보 카테고리" className="flex gap-5 overflow-x-auto overflow-y-hidden md:gap-6">
        {FINANCE_ITEMS.map((item) => {
          const active = item.href === currentHref;
          const base = 'whitespace-nowrap border-b-2 pb-2.5 text-[15px] font-bold md:pb-3 md:text-base';
          if (active) {
            return (
              <span key={item.href} aria-current="page" className={`${base} border-brand text-brand`}>
                {item.tabLabel}
              </span>
            );
          }
          return (
            <Link key={item.href} href={item.href} className={`${base} border-transparent text-muted hover:text-ink`}>
              {item.tabLabel}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
