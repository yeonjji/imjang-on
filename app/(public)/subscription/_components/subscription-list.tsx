import { Suspense } from 'react';
import {
  getSubscriptionList,
  type SubscriptionStatus,
} from '@/lib/subscription';
import type { SubscriptionCategory } from '@prisma/client';
import { SubscriptionCard } from './subscription-card';
import { SubscriptionSortChips } from './subscription-sort-chips';
import { Block } from '@/components/ui/block';
import { SubscriptionPagination } from './subscription-pagination';

interface Props {
  categories: SubscriptionCategory[];
  sido?: string;
  status?: SubscriptionStatus;
  sort: 'recent' | 'notice';
  page: number;
}

export async function SubscriptionList({ categories, sido, status, sort, page }: Props) {
  const { rows, total, totalPages, perPage } = await getSubscriptionList({
    categories,
    sido,
    status,
    sort,
    page,
    perPage: 20,
  });

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3 md:px-0 md:pb-3 md:pt-0">
        <p className="text-sm font-bold text-ink md:text-base">
          청약 공고 <span className="tabular-nums">{total.toLocaleString('ko-KR')}</span>건
        </p>
        <Suspense>
          <SubscriptionSortChips sort={sort} />
        </Suspense>
      </div>

      {rows.length === 0 ? (
        <Block className="border-y border-line bg-surface px-4 py-12 text-center text-muted">
          조건에 맞는 청약 공고가 없습니다.
        </Block>
      ) : (
        <Block className="border-y border-line bg-surface md:overflow-hidden">
          {rows.map((item) => (
            <SubscriptionCard key={item.id} item={item} />
          ))}
        </Block>
      )}

      {totalPages > 1 && (
        <div className="mt-4 px-4 md:mt-6 md:px-0">
          <Suspense>
            <SubscriptionPagination
              current={page}
              totalPages={totalPages}
              totalItems={total}
              perPage={perPage}
            />
          </Suspense>
        </div>
      )}
    </>
  );
}
