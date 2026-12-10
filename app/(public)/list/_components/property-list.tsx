import type { PropertyType } from '@prisma/client';
import { getPropertyList, serializeProperty } from '@/lib/property';
import type { DealFilter, AreaRange, SortOption } from '@/lib/property';
import { Block } from '@/components/ui/block';
import { ListSortChips } from './list-sort-chips';
import { InfinitePropertyList } from './infinite-property-list';

interface Props {
  types: PropertyType[];
  deal: DealFilter;
  priceMin?: number;
  priceMax?: number;
  areaRange?: AreaRange;
  sort: SortOption;
  sigunguCode?: string;
  sido?: string;
  q?: string;
  stationId?: string;
  query: string;
}

export async function PropertyList({
  types,
  deal,
  priceMin,
  priceMax,
  areaRange,
  sort,
  sigunguCode,
  sido,
  q,
  stationId,
  query,
}: Props) {
  const { rows, total, totalCapped, totalPages } = await getPropertyList({
    types,
    deal,
    priceMin,
    priceMax,
    areaRange,
    sort,
    sigunguCode,
    sido,
    q,
    stationId,
    page: 1,
    perPage: 30,
  });

  const items = rows.map(serializeProperty);

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3 md:px-0 md:pb-3 md:pt-0">
        <p className="text-sm font-bold text-ink md:text-base">
          검색 결과 <span className="tabular-nums">{totalCapped ? '1,000+' : total.toLocaleString('ko-KR')}</span>건
        </p>
        <ListSortChips sort={sort} />
      </div>

      {items.length === 0 ? (
        <Block className="border-y border-line bg-surface px-4 py-12 text-center text-muted">
          조건에 맞는 매물이 없습니다.
        </Block>
      ) : (
        <InfinitePropertyList
          key={query}
          initialItems={items}
          totalPages={totalPages}
          deal={deal}
          query={query}
        />
      )}
    </>
  );
}
