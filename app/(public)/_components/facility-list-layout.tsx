import Link from 'next/link';
import { Fragment } from 'react';
import type * as React from 'react';
import { Block } from '@/components/ui/block';

export interface BreadcrumbItem {
  label: React.ReactNode;
  href?: string;
}

export function ListBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 ? <span>›</span> : null}
          {item.href ? (
            <Link href={item.href}>{item.label}</Link>
          ) : (
            <span className="font-semibold text-ink-sub">{item.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export interface FacilityListLayoutProps {
  header: React.ReactNode;
  mobileFilter: React.ReactNode;
  filterPanel: React.ReactNode;
  countLabel: React.ReactNode;
  isEmpty: boolean;
  emptyText: React.ReactNode;
  children?: React.ReactNode;
  pagination?: React.ReactNode;
  source?: React.ReactNode;
  faq?: React.ReactNode;
}

export function FacilityListLayout({
  header,
  mobileFilter,
  filterPanel,
  countLabel,
  isEmpty,
  emptyText,
  children,
  pagination,
  source,
  faq,
}: FacilityListLayoutProps) {
  return (
    <>
      {header}
      {mobileFilter}
      <div className="mx-auto max-w-[1180px] pb-16 md:flex md:items-start md:gap-5 md:px-6 md:pt-6">
        <aside className="sticky top-[88px] hidden w-[260px] shrink-0 md:block">
          <div className="max-h-[calc(100vh-104px)] overflow-y-auto rounded-section border border-line bg-surface px-5 pb-3.5 pt-1.5">
            {filterPanel}
          </div>
          {/* 광고 영역 (AdSense 미연동 — 연동 후 활성화)
          <div className="mt-4 rounded-card border border-dashed border-[#93c5fd] bg-white/65 p-5 text-center text-xs text-[var(--color-muted)]">광고 영역</div>
          */}
        </aside>
        <main className="min-w-0 flex-1">
          <p className="px-4 pb-2 pt-3 text-sm font-bold text-ink md:px-0 md:pb-3 md:pt-0 md:text-base">
            {countLabel}
          </p>
          {isEmpty ? (
            <Block className="border-y border-line bg-surface px-4 py-12 text-center text-muted">{emptyText}</Block>
          ) : (
            <Block className="border-y border-line bg-surface md:overflow-hidden">{children}</Block>
          )}
          {pagination ? <div className="mt-4 px-4 md:mt-6 md:px-0">{pagination}</div> : null}
          {source}
          {faq}
        </main>
      </div>
    </>
  );
}
