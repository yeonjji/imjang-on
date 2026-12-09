import { ListBreadcrumb } from '@/app/(public)/_components/facility-list-layout';
import { RegionIndex } from '@/app/(public)/_components/region-index';
import { PageHeader } from '@/components/ui/page-header';
import { getSigunguList } from '@/lib/region';
import { getSchoolCountsBySigungu } from '@/lib/school';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '지역별 학교 찾기 — 전국 시군구',
  description: '전국 시·군·구별 초·중·고·특수학교를 지역으로 찾아보세요.',
  alternates: { canonical: '/school/regions' },
};

export const revalidate = 86_400;

export default async function SchoolRegionsPage() {
  const [sigungus, counts] = await Promise.all([
    getSigunguList().catch(() => []),
    getSchoolCountsBySigungu().catch(() => new Map<string, number>()),
  ]);

  const bySido = new Map<string, typeof sigungus>();
  for (const s of sigungus) {
    if (!s.sigunguCode) continue;
    const arr = bySido.get(s.sido) ?? [];
    arr.push(s);
    bySido.set(s.sido, arr);
  }

  const groups = [...bySido.entries()].map(([sido, list]) => ({
    sido,
    items: list.map((sg) => ({ sigunguCode: sg.sigunguCode!, sigungu: sg.sigungu, count: counts.get(sg.sigunguCode!) ?? 0 })),
  }));

  return (
    <>
      <PageHeader
        breadcrumb={<ListBreadcrumb items={[{ label: '홈', href: '/' }, { label: '학교찾기', href: '/school' }, { label: '지역별' }]} />}
        title="지역별 학교 찾기"
        description="시·군·구를 선택하면 해당 지역의 학교 목록으로 이동합니다."
      />
      <div className="mx-auto max-w-[1180px] pb-16 md:px-6">
        <RegionIndex groups={groups} hrefBase="/school" gridClassName={'sm:grid-cols-3 md:grid-cols-5'} />
      </div>
    </>
  );
}
