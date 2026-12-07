import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChildcareCareEnv } from '@/app/(public)/childcare/[sigunguCode]/[id]/_components/childcare-care-env';
import type { Childcare } from '@prisma/client';
import type { ChildcareEnvSnapshot } from '@/lib/childcare-env/tiles';

(globalThis as unknown as { React: typeof React }).React = React;

// 운영 실측(마포구 국공립, 2026-12-01)
const item = {
  name: '신석어린이집', status: '정상', crType: '국공립', sigunguCode: '11440',
  capacity: 150, currentCount: 99, childCntTot: 99, emRoleTeacher: 22, roomSize: 481, waitCntTot: 168,
  dataStdDate: new Date('2026-12-01T00:00:00Z'),
} as unknown as Childcare;
const snap: ChildcareEnvSnapshot = {
  label: '마포구',
  byType: { '국공립': {
    fill: { n: 79, min: 37.7, median: 76.8, max: 96.7 },
    ratio: { n: 79, min: 2.2, median: 3.6, max: 5.8 },
    room: { n: 79, min: 2.9, median: 4.8, max: 16.3 },
    wait: { n: 70, min: 0.35, median: 1.38, max: 4.99 },
  } },
};
const html = (i: Childcare, s: ChildcareEnvSnapshot | null) => renderToStaticMarkup(createElement(ChildcareCareEnv, { item: i, snap: s }));

describe('ChildcareCareEnv SSR', () => {
  it('제목·자기 값·비교 문장(시안 값)', () => {
    const h = html(item, snap);
    expect(h).toContain('보육환경, 마포구 국공립 어린이집과 비교');
    expect(h).toContain('같은 유형 79곳과 비교');
    expect(h).toContain('66.0%');
    expect(h).toContain('마포구 국공립 79곳 중앙값 76.8% · 중앙값보다 낮음');
    expect(h).toContain('4.5명');
    expect(h).toContain('중앙값 3.6명 · 중앙값보다 높음');
    expect(h).toContain('1.12배'); // 대기 배수는 소수 2자리(리뷰 I1)
    expect(h).toContain('기준일 2026-12-01');
  });

  it('판단 문구를 쓰지 않는다', () => {
    const h = html(item, snap);
    for (const w of ['좋', '나쁨', '우수', '열악', '양호']) expect(h).not.toContain(w);
  });

  it("상태가 '정상'이 아니면 아무것도 그리지 않는다", () => {
    expect(html({ ...item, status: '휴지' } as Childcare, snap)).toBe('');
  });

  it('스냅샷 없음 → 자기 값만, 비교 문장·막대 없음', () => {
    const h = html(item, null);
    expect(h).toContain('66.0%');
    expect(h).toContain('<h2');
    expect(h).not.toContain('중앙값');
    expect(h).not.toContain('data-range');
  });

  it('유형이 null → 자기 값만', () => {
    const h = html({ ...item, crType: null } as Childcare, snap);
    expect(h).toContain('66.0%');
    expect(h).not.toContain('중앙값');
  });

  it('표본 부족 지표만 비교가 빠진다', () => {
    const thin: ChildcareEnvSnapshot = { label: '마포구', byType: { '국공립': { fill: snap.byType['국공립'].fill } } };
    const h = html(item, thin);
    expect(h).toContain('중앙값 76.8%');
    expect(h).not.toContain('중앙값 3.6명');
    expect((h.match(/data-range/g) ?? []).length).toBe(1);
  });

  it('대기가 적어도 0.0배로 보이지 않는다(리뷰 I1)', () => {
    const h = html({ ...item, capacity: 99, waitCntTot: 3 } as Childcare, snap);
    expect(h).toContain('0.03배');
    expect(h).not.toContain('0.0배');
  });

  it('안내 문장은 본문 크기(text-sm) — 한글 본문 14px 이상 원칙(리뷰 M2)', () => {
    expect(html(item, snap)).toMatch(/<ul class="[^"]*text-sm[^"]*"><li>정원과 현원/);
  });

  it('스냅샷 payload에 byType이 없어도 페이지가 깨지지 않는다(리뷰 M3)', () => {
    const h = html(item, {} as unknown as ChildcareEnvSnapshot);
    expect(h).toContain('66.0%');
    expect(h).not.toContain('중앙값');
  });

  it('대기 타일이 없으면 대기 안내 문구도 없다', () => {
    const h = html({ ...item, waitCntTot: 0 } as Childcare, snap);
    expect(h).not.toContain('정원 대비 대기');
    expect(h).not.toContain('함께 신청한');
  });
});
