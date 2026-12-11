import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SubscriptionBoardItem, boardBadgeTone } from '@/app/(public)/_components/subscription-board-item';
import type { WeeklyBoardItem } from '@/lib/subscription';

(globalThis as unknown as { React: typeof React }).React = React;

describe('boardBadgeTone', () => {
  const cases: Array<[WeeklyBoardItem['tone'], string, string]> = [
    ['orange', 'D-1', 'sub-d1'],
    ['orange', '마감일', 'sub-today'],
    ['orange', '오늘 마감', 'sub-today'],
    ['green', '접수시작', 'sub-start'],
    ['green', 'D-5', 'sub-open'],
    ['green', '진행중', 'sub-open'],
    ['blue', '예정', 'sub-upcoming'],
    ['gray', '마감', 'sub-closed'],
  ];
  it.each(cases)('%s + %s → %s', (tone, badge, want) => {
    expect(boardBadgeTone({ tone, badge })).toBe(want);
  });
});

describe('SubscriptionBoardItem SSR', () => {
  const item: WeeklyBoardItem = { id: '1', name: '공고1', regionShort: '마포구', tone: 'orange', badge: 'D-1' };
  it('className으로 카드 배경을 덮어쓴다', () => {
    const h = renderToStaticMarkup(createElement(SubscriptionBoardItem, { item, className: 'bg-fill-subtle' }));
    expect(h).toContain('bg-fill-subtle');
    expect(h).not.toContain('bg-white');
  });
  it('배지는 상태 톤 색을 쓴다', () => {
    const h = renderToStaticMarkup(createElement(SubscriptionBoardItem, { item }));
    expect(h).toContain('bg-sub-d1-bg');
    expect(h).toContain('D-1');
  });
  it('기본은 rounded-xl, 홈 보드가 넘기는 8px 모서리는 하나만 남는다', () => {
    const def = renderToStaticMarkup(createElement(SubscriptionBoardItem, { item }));
    expect(def).toContain('rounded-xl');
    const home = renderToStaticMarkup(createElement(SubscriptionBoardItem, { item, className: 'rounded-[8px]' }));
    expect(home).toContain('rounded-[8px]');
    expect(home).not.toContain('rounded-xl');
  });
});
