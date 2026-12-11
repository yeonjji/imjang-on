import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Childcare, School } from '@prisma/client';
import { DetailsCard } from '@/components/ui/details-card';
import { ChildcareHero } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-hero';
import { ChildcareInfo } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-info';
import { ChildcareCareEnv } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env';
import { ChildcareAgeBreakdown } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-age-breakdown';
import { NearbyChildcare } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/nearby-childcare';
import { ChildcareDetailSidebar } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-detail-sidebar';
import { SchoolHero } from '@/app/(public)/school/[sigunguCode]/[id]/_components/school-hero';
import { SchoolInfo } from '@/app/(public)/school/[sigunguCode]/[id]/_components/school-info';
import { SchoolEduEnv } from '@/app/(public)/school/[sigunguCode]/[id]/_components/school-edu-env';
import { SchoolDetailSidebar } from '@/app/(public)/school/[sigunguCode]/[id]/_components/school-detail-sidebar';
import type { ChildcareEnvSnapshot } from '@/lib/childcare-env/tiles';
import type { SchoolEduSnapshot, StatLike } from '@/lib/school-edu/blocks';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);
const crumbs = [{ label: '홈', href: '/' }, { label: '어린이집찾기', href: '/childcare' }, { label: '서울 마포구', href: '/childcare/11440' }, { label: '신석어린이집' }];

const cc = {
  id: 1n, name: '신석어린이집', status: '정상', crType: '국공립', sigunguCode: '11440', address: '서울 마포구 1', tel: '02-1', homepage: 'example.com',
  capacity: 150, currentCount: 99, childCntTot: 99, emRoleTeacher: 22, roomSize: 481, waitCntTot: 168,
  classCnt00: 2, childCnt00: 6, classCntTot: 24,
  dataStdDate: new Date('2026-12-01T00:00:00Z'),
} as unknown as Childcare;
const snap: ChildcareEnvSnapshot = { label: '마포구', byType: { '국공립': { fill: { n: 79, min: 37.7, median: 76.8, max: 96.7 } } } };

const school = {
  id: 1n, sourceId: 'S1', name: '가락고등학교', address: '서울 송파구 송이로 42', schoolKind: '고등학교', foundType: '공립', coeduType: '남여공학',
  region: '서울특별시', eduOffice: '서울특별시교육청', tel: '02-416-4658', homepage: 'school.kr', sigunguCode: '11710', hsType: '일반고', hsTrack: '일반계',
  specialPurpose: null, admissionPeriod: '후기', foundedAt: new Date('1988-12-23T00:00:00Z'), anniversaryAt: new Date('1989-04-28T00:00:00Z'), updatedAt: new Date(),
} as unknown as School;
const stats: StatLike[] = [
  { year: 2024, students: 843, perClass: 19.2, perTeacher: 16.2, grades: [] },
  { year: 2026, students: 656, perClass: 18.7, perTeacher: 16, grades: [82, 94, 102, 129, 121, 124] },
];
const eduSnap: SchoolEduSnapshot = {
  label: '강서구',
  byKind: { 초등학교: { n: 35, perClass: { n: 35, min: 8.2, median: 18.2, max: 29.5 }, perTeacher: { n: 35, min: 7, median: 15.4, max: 29.5 }, change: { n: 35, min: -40, median: -14.3, max: 12 }, zone: { n: 34, min: 4, median: 13.5, max: 48 } } },
  zoneById: {},
};

describe('어린이집·학교 상세 B안', () => {
  it('DetailsCard: details 바깥은 Section 모양, 본문 div가 md 블록, 요약 13px', () => {
    const h = r(createElement(DetailsCard, { id: 'staff', title: '교직원', summary: '총 7명', children: 'B' }));
    expect(h).toMatch(/^<details id="staff" class="scroll-mt-24 mt-2.5 border-y border-line bg-surface px-4 py-5 md:mt-9 md:border-0 md:bg-transparent md:p-0">/);
    expect(h).toMatch(/<summary class="[^"]*md:pointer-events-none[^"]*"><h2 class="text-\[19px\][^"]*text-ink md:text-xl">교직원<\/h2>/);
    expect(h).toContain('text-[13px] text-muted md:hidden">총 7명<');
    expect(h).toContain('<div class="mt-3 md:mt-0 md:rounded-section md:border md:border-line md:bg-surface md:p-6">B</div>');
    expect(h).not.toContain('var(--color-');
  });

  it('ChildcareHero: 배지 줄·정원 막대 stats / 정원 없으면 수치 띠 없음, 👶 없음', () => {
    const h = r(createElement(ChildcareHero, { item: cc, breadcrumb: crumbs }));
    expect(h).toContain('>국공립<');
    expect(h).toContain('정원 대비 현원');
    expect(h).toContain('99 / 150 · 66%');
    expect(h).toContain('bg-brand');
    expect(h).toContain('bg-fill');
    expect(h).toContain('rounded-full');
    expect(h).toContain('width:66%');
    expect(h).not.toContain('👶');
    for (const c of ['lucide-map-pin', '>서울 마포구 1<', 'lucide-phone', '>02-1<', 'lucide-globe', '>홈페이지<']) expect(h).toContain(c);
    for (const bad of ['📍', '📞', '🔗']) expect(h).not.toContain(bad);
    expect(h).not.toContain('line-clamp-2');
    expect(h).not.toContain('var(--color-');
    expect(r(createElement(ChildcareHero, { item: { ...cc, capacity: null } as unknown as Childcare, breadcrumb: crumbs }))).not.toContain('border-t border-fill');
  });

  it('SchoolHero: 개교 N년 ink, 일반고 배지, breadcrumb 없으면 nav 없음', () => {
    const h = r(createElement(SchoolHero, { school, nowYear: 2026 }));
    expect(h).toContain('>일반고<');
    expect(h).toMatch(/font-semibold text-ink">개교 \d+년</);
    expect(h).not.toContain('<nav');
    expect(h).not.toContain('🏫');
    for (const c of ['lucide-map-pin', '>서울 송파구 송이로 42<', 'lucide-phone', '>02-416-4658<', 'lucide-globe', '>홈페이지<']) expect(h).toContain(c);
    for (const bad of ['📍', '📞', '🔗']) expect(h).not.toContain(bad);
    expect(h).not.toContain('var(--color-');
    expect(r(createElement(SchoolHero, { school, nowYear: 2026, breadcrumb: crumbs }))).toContain('<nav');
  });

  it('Info 2종: id="info", 정보 행 border-fill, truncate 없음, 제목 그대로', () => {
    const c = r(createElement(ChildcareInfo, { item: cc, regionFullName: '서울 마포구' }));
    const s = r(createElement(SchoolInfo, { school, regionFullName: '서울 송파구' }));
    expect(c).toContain('id="info"'); expect(c).toContain('>기본 정보</h2>'); expect(c).toContain('border-fill');
    expect(s).toContain('id="info"'); expect(s).toContain('>학교 정보</h2>'); expect(s).toContain('border-fill');
    for (const h of [c, s]) { expect(h).not.toContain('truncate'); expect(h).not.toContain('var(--color-'); }
  });

  it('CareEnv·EduEnv: 캡션, 타일 border-fill, 중앙값 bg-ink, 주의 목록 text-sm', () => {
    const c = r(createElement(ChildcareCareEnv, { item: cc, snap }));
    expect(c).toContain('id="care-env"');
    expect(c).toMatch(/<ul class="[^"]*text-sm[^"]*"><li>정원과 현원/);
    expect(c).toContain('border-fill');
    expect(c).toContain('bg-ink');
    expect(c).not.toContain('var(--color-');
    expect(c).not.toContain('mt-3 grid');
    const e = r(createElement(SchoolEduEnv, { school: { id: 9001n, name: '서울수명초등학교', schoolKind: '초등학교' }, stats, snap: eduSnap }));
    expect(e).toContain('id="edu-env"');
    expect(e).toMatch(/<ul class="[^"]*text-sm[^"]*">/);
    expect(e).toContain('border-fill');
    expect(e).toContain('bg-ink');
    expect(e).toContain('bg-brand');
    expect(e).not.toContain('var(--color-');
  });

  it('AgeBreakdown: 합계 행 유지, th 13px muted, tabular-nums, font-mono 없음', () => {
    const h = r(createElement(ChildcareAgeBreakdown, { item: cc }));
    expect(h).toMatch(/<tr[^>]*>(?:(?!<\/tr>).)*합계/);
    expect(h).toContain('text-[13px] font-semibold text-muted');
    expect(h).toContain('tabular-nums');
    expect(h).toContain('overflow-x-auto');
    expect(h).toContain('bg-fill-subtle');
    expect(h).not.toContain('font-mono');
    expect(h).not.toContain('var(--color-');
    const empty = r(createElement(ChildcareAgeBreakdown, { item: { classCntTot: null, childCntTot: null } as unknown as Childcare }));
    expect(empty).toContain('공시 데이터 없음');
    expect(empty).not.toContain('var(--color-');
  });

  it('NearbyChildcare: id·제목 그대로, 타일·truncate 없음 / 빈 목록 null', () => {
    const items = [{ id: 2n, name: '이웃어린이집', sigunguCode: '11440', distanceMeters: 320, crType: '민간', capacity: 40 }] as never;
    const h = r(createElement(NearbyChildcare, { items }));
    expect(h).toContain('id="nearby-childcare"');
    expect(h).toContain('근처 어린이집 (1km)');
    expect(h).toContain('320m');
    expect(h).not.toContain('👶');
    expect(h).not.toContain('truncate');
    expect(h).not.toContain('var(--color-');
    expect(r(createElement(NearbyChildcare, { items: [] }))).toBe('');
  });

  it('사이드바 2종: 바로가기 앵커 그대로 + 목록 글머리 없음 + 전체 보기', () => {
    const c = r(createElement(ChildcareDetailSidebar, { basePath: '/childcare/11440', others: [{ id: 5n, name: '옆어린이집' }] }));
    expect(c).toContain('href="#age-breakdown"');
    expect(c).toContain('지역 어린이집 전체 보기 →');
    expect(c).toContain('옆어린이집');
    expect(c).not.toContain('>· ');
    const s = r(createElement(SchoolDetailSidebar, { basePath: '/school/11710', others: [{ id: 6n, name: '옆학교' } as unknown as School] }));
    expect(s).toContain('href="#info"');
    expect(s).toContain('지역 학교 전체 보기 →');
    expect(s).not.toContain('>· ');
    expect(c).not.toContain('var(--color-');
  });
});
