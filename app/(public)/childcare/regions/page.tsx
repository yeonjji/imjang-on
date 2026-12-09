import { ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { RegionIndex } from '@/app/(public)/_components/region-index';
import { PageHeader } from '@/components/ui/page-header';
import { getSigunguList } from '@/lib/region';
import { getChildcareCountsBySigungu } from '@/lib/childcare';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '지역별 어린이집',
  description: '전국 시·도·시군구별 어린이집 분포를 보고 우리 동네 국공립·민간·가정 어린이집을 찾아보세요.',
  alternates: { canonical: '/childcare/regions' },
};

export const revalidate = 21_600;

export default async function ChildcareRegionsPage() {
  const [sigungus, counts] = await Promise.all([
    getSigunguList().catch(() => []),
    getChildcareCountsBySigungu().catch(() => new Map<string, number>()),
  ]);

  const bySido = new Map<string, typeof sigungus>();
  for (const sg of sigungus) {
    if (!sg.sigunguCode) continue;
    const arr = bySido.get(sg.sido) ?? [];
    arr.push(sg);
    bySido.set(sg.sido, arr);
  }

  const groups = [...bySido.entries()].map(([sido, items]) => ({
    sido,
    items: items.map((it) => ({ sigunguCode: it.sigunguCode!, sigungu: it.sigungu, count: counts.get(it.sigunguCode!) ?? 0 })),
  }));

  return (
    <>
      <PageHeader
        breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '어린이집찾기', href: '/childcare' }, { label: '지역별' }]} />}
        title="지역별 어린이집"
      />
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6">
        <RegionIndex groups={groups} hrefBase="/childcare" gridClassName={'sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'} />
      </div>
    </>
  );
}
