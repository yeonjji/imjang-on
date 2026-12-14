import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi } from 'vitest';

// HeroSearch(자식)가 next/navigation의 useRouter를 쓴다. renderToStaticMarkup은
// App Router 컨텍스트 없이 호출되므로 실제 훅을 그대로 두면 "invariant expected
// app router to be mounted"로 죽는다. router.push만 있으면 되므로 최소로 스텁한다.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {} }),
}));

import { HeroSection } from '@/app/(public)/_components/hero-section';

(globalThis as unknown as { React: typeof React }).React = React;

const html = () => renderToStaticMarkup(<HeroSection popularRegions={[]} />);

describe('HeroSection', () => {
  // 2열 배치는 page.tsx의 래퍼가 정한다. 히어로가 스스로 그리드가 되면 자기 높이가
  // 옆 카드에 끌려가 아래에 죽은 여백이 생긴다(이 작업이 없애려는 바로 그 문제).
  it('스스로 2열 그리드가 되지 않는다', () => {
    const out = html();
    // 'grid-cols-'를 그대로 찾으면 TypeIconGrid 자신의 아이콘용 grid-cols-4와
    // 충돌해 항상 실패한다(이 작업 대상이 아닌 컴포넌트). 히어로가 실제로 켰던
    // 트리거 클래스(xl:grid-cols-[1.65fr_1fr])로 좁혀서 검사한다.
    expect(out).not.toContain('xl:grid-cols-');
  });

  it('통계를 품지 않는다 — 통계는 히어로 밖 전체폭 밴드로 갔다', () => {
    const out = html();
    expect(out).not.toContain('실거래 데이터');
    expect(out).not.toContain('생활편의시설');
  });

  it('검색·버튼은 그대로 있다', () => {
    const out = html();
    expect(out).toContain('단지명·지역명으로 검색');
    expect(out).toContain('실거래가 찾기');
    expect(out).toContain('청약 일정 보기');
  });

  // 2026-12-08 홈 개편: 검색 중심 문구 → 주거 선택·비교 문구. 이모지 아이콘 8개는 목적별 카드(히어로 밖)로 바뀌고
  // 각 경로는 실거래 허브·생활권 허브에 남는다.
  it('서비스 가치 문구로 바뀌고, 이모지 아이콘 그리드는 히어로에 없다', () => {
    const out = html();
    expect(out).toContain('살고 싶은 동네');
    expect(out).toContain('실제 거래가격, 청약 일정, 주거비와 주변 생활시설을 한곳에서 확인하고 비교해 보세요.');
    expect(out).not.toContain('어디든');
    expect(out).not.toContain('EV충전소');
    // 검색창 안 돋보기(🔍)는 기존 검색 컴포넌트 그대로 — 버튼·배지의 이모지만 뺐다
    expect(out).not.toMatch(/📅|📍|🔍 실거래가 찾기/);
  });

  it('popularRegions가 비어 있어도 렌더가 죽지 않는다', () => {
    expect(() => html()).not.toThrow();
  });
});

describe('B안 히어로', () => {
  it('카드 껍데기 없이 띠·2px brand 검색·유틸리티 색만 쓴다', () => {
    const out = html();
    // 히어로 자신(첫 section 태그)은 카드 껍데기가 없다. 안쪽 목적별 바로가기 카드는 rounded-card를 쓴다.
    expect(out.match(/^<section[^>]*>/)?.[0]).not.toContain('rounded-card');
    for (const c of ['bg-surface', 'border-b', 'xl:bg-transparent', 'xl:border-0', 'md:text-[38px]', 'text-[27px]']) {
      expect(out).toContain(c);
    }
    expect(out).toContain('border-2');
    expect(out).toContain('border-brand');
    expect(out).not.toContain('🔍');
    expect(out).not.toContain('var(--color-');
    const withRegions = renderToStaticMarkup(
      <HeroSection popularRegions={[{ sido: '서울', sigungu: '송파구', sigunguCode: '11710' }]} />,
    );
    expect(withRegions).toContain('# 송파구');
    expect(withRegions).toMatch(/rounded-chip[^"]*bg-fill|bg-fill[^"]*rounded-chip/);
  });
});

describe('D안: 목적별 바로가기가 히어로 안에 있다', () => {
  it('버튼 아래에 카드 4개(제목·경로·링크 문구 그대로)', () => {
    const out = html();
    const buttons = out.indexOf('실거래가 찾기');
    for (const t of ['우리 동네 집값', '청약 기회 찾기', '내 주거비 계산', '동네 생활환경']) {
      expect(out).toContain(t);
      expect(out.indexOf(t)).toBeGreaterThan(buttons);
    }
    for (const href of ['/list', '/subscription', '#housing-cost', '#life']) expect(out).toContain(`href="${href}"`);
    expect(out).not.toContain('어떤 정보를 찾고 계세요?');
  });
});
