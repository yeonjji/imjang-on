import Link from 'next/link';
import type * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { ListBreadcrumb, type BreadcrumbItem } from '@/app/(public)/_components/facility-list-layout';
import { SIDE_BLOCK } from '@/app/(public)/_components/facility-detail-ui';

export interface FacilityDetailHeroProps {
  breadcrumb: BreadcrumbItem[];
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  meta: React.ReactNode[];
  badges?: React.ReactNode[];
  stats?: React.ReactNode;
}

export function MetaItem({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-start gap-[5px]">
      <Icon aria-hidden size={15} className="mt-[3px] shrink-0 text-muted" />
      <span className="min-w-0 break-words group-hover/meta:underline">{children}</span>
    </span>
  );
}

export function FacilityDetailHero({ breadcrumb, eyebrow, title, meta, badges, stats }: FacilityDetailHeroProps) {
  const items = meta.filter(Boolean);
  const tags = badges?.filter(Boolean);
  return (
    <PageHeader
      breadcrumb={breadcrumb.length ? <ListBreadcrumb items={breadcrumb} /> : undefined}
      eyebrow={eyebrow}
      title={title}
      description={
        items.length ? (
          <span className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
            {items.map((m, i) => (
              <span key={i} className="min-w-0 break-words">{m}</span>
            ))}
          </span>
        ) : undefined
      }
      actions={tags?.length ? tags : undefined}
      stats={stats}
    />
  );
}

export function FacilityDetailLayout({ hero, sidebar, children }: { hero: React.ReactNode; sidebar: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      {hero}
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6 md:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-5">
        <main className="flex min-w-0 flex-col">{children}</main>
        <aside className="mt-2.5 md:mt-9 lg:mt-0 empty:hidden">{sidebar}</aside>
      </div>
    </>
  );
}

export interface SideLinkItem {
  key: string;
  href: string;
  label: React.ReactNode;
  sub?: React.ReactNode;
  tag?: React.ReactNode;
  prefetch?: false;
}

export interface FacilitySidebarProps {
  anchors?: ReadonlyArray<{ href: string; label: string }>;
  list?: { title: React.ReactNode; items: SideLinkItem[]; more: { href: string; label: React.ReactNode } };
}

export function FacilitySidebar({ anchors, list }: FacilitySidebarProps) {
  const showAnchors = !!anchors && anchors.length > 0;
  const showList = !!list && list.items.length > 0;
  if (!showAnchors && !showList) return null;
  return (
    <div className="sticky top-24 flex flex-col gap-2.5 lg:max-h-[calc(100vh-7rem)] lg:gap-3 lg:overflow-y-auto">
      {showAnchors && anchors ? (
        <div className={`${SIDE_BLOCK} p-2.5`}>
          <h3 className="px-3 py-1.5 text-[15px] font-bold text-ink">바로가기</h3>
          <ul className="flex flex-col">
            {anchors.map((a) => (
              <li key={a.href}>
                <a href={a.href} className="block rounded-chip px-3 py-[7px] text-sm text-ink-sub transition-colors hover:bg-fill hover:text-ink">{a.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {showList && list ? (
        <div className={`${SIDE_BLOCK} px-4 py-4 md:p-[18px]`}>
          <h3 className="text-[15px] font-bold text-ink">{list.title}</h3>
          <ul className="mt-1">
            {list.items.map((it) => (
              <li key={it.key} className="border-t border-fill first:border-t-0">
                <Link prefetch={it.prefetch} href={it.href} className="flex min-w-0 items-center justify-between gap-3 py-3 text-sm hover:text-brand">
                  <span className="min-w-0">
                    <span className="block break-words font-semibold text-ink">{it.label}</span>
                    {it.sub ? <span className="block break-words text-[13px] text-muted">{it.sub}</span> : null}
                  </span>
                  {it.tag ? <Badge tone="neutral" className="shrink-0">{it.tag}</Badge> : null}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={list.more.href} className="mt-2 block text-sm font-bold text-brand hover:underline">{list.more.label}</Link>
        </div>
      ) : null}
      {/* 광고 영역 (AdSense 미연동 — 연동 후 활성화)
      <div className="rounded-card border border-dashed border-line bg-surface p-7 text-center text-[13px] text-muted">광고 영역</div>
      */}
    </div>
  );
}
