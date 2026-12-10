import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { DetailSection } from '@/components/ui/detail-section';
import { PageHeader } from '@/components/ui/page-header';
import { Section } from '@/components/ui/section';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

const OPTS = [{ key: 'ALL', label: '전체' }, { key: 'SALE', label: '매매' }, { key: 'JEONSE', label: '전세' }] as const;

describe('SegmentedControl', () => {
  it('group + aria-pressed 하나, fill 트랙·흰 선택 면, 검정·brand 면 없음', () => {
    const h = r(createElement(SegmentedControl, { options: OPTS, value: 'SALE', onChange: () => {}, ariaLabel: '거래유형' }));
    expect(h).toMatch(/^<div role="group" aria-label="거래유형" class="[^"]*bg-fill/);
    expect(h.match(/type="button"/g)).toHaveLength(3);
    expect(h.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(h).toMatch(/aria-pressed="true"[^>]*class="[^"]*bg-surface text-ink[^"]*">매매</);
    for (const c of ['rounded-field', 'p-[3px]', 'rounded-chip', 'text-ink-sub', 'flex-1', 'w-full', 'md:inline-flex', 'md:w-auto', 'focus-visible:outline-brand']) expect(h).toContain(c);
    expect(h).not.toMatch(/bg-ink\b|bg-brand(?![-\w])|text-white|var\(--color-(?!line)/);
  });
  it('disabled는 모든 버튼에', () => {
    const h = r(createElement(SegmentedControl, { options: OPTS, value: 'ALL', onChange: () => {}, ariaLabel: 'x', disabled: true }));
    expect(h.match(/disabled=""/g)).toHaveLength(3);
  });
  it('클릭 → onChange(key)', () => {
    const onChange = vi.fn();
    const el = SegmentedControl({ options: OPTS, value: 'ALL', onChange, ariaLabel: 'x' });
    const btns = React.Children.toArray(el.props.children) as React.ReactElement<{ onClick: () => void }>[];
    btns[2].props.onClick();
    expect(onChange).toHaveBeenCalledWith('JEONSE');
  });
});

describe('PageHeader stats', () => {
  it('fill 구분선 아래 핵심 수치, 없으면 그리지 않음, 긴 h1 줄바꿈', () => {
    const h = r(createElement(PageHeader, { title: 'T', stats: createElement('div', { 'data-s': '1' }) }));
    expect(h).toMatch(/border-t border-fill[^"]*"><div data-s="1"/);
    expect(h).toMatch(/<h1 class="[^"]*break-keep break-words/);
    expect(r(createElement(PageHeader, { title: 'T' }))).not.toContain('border-fill');
  });
});

describe('Section 확장 / DetailSection', () => {
  it('actionClassName이 없으면 기존 Section 마크업 그대로', () => {
    const before = '<div class="ml-auto flex items-center gap-1.5"><a href="/x">전체 →</a></div>';
    expect(r(createElement(Section, { titleId: 't', title: 'T', action: createElement('a', { href: '/x' }, '전체 →'), children: 'B' }))).toContain(before);
  });
  it('DetailSection: 36px 간격·첫 섹션 0·블록 md:p-6·모바일 전폭 액션', () => {
    const h = r(createElement(DetailSection, { id: 'summary', titleId: 'summary-h', title: '실거래가 핵심 요약', caption: 'C', action: createElement('button', null, 'A'), children: 'BODY' }));
    expect(h).toMatch(/<section[^>]*id="summary"/);
    expect(h).toContain('aria-labelledby="summary-h"');
    for (const c of ['md:mt-9', 'md:first:mt-0', 'md:rounded-section', 'md:p-6', 'max-md:ml-0', 'max-md:w-full', 'mt-2.5', 'border-y']) expect(h).toContain(c);
    expect(h).not.toContain('md:mt-12');
    const z = r(createElement(DetailSection, { titleId: 'a', title: 'T', bodyClassName: 'md:p-0', children: 'B' }));
    expect(z).toContain('md:p-0');
    expect(z).not.toContain('md:p-6');
  });
});
