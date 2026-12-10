import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LoanProduct } from '@prisma/client';
import { LoanHero } from '@/app/(public)/finance/[seq]/_components/loan-hero';
import { LoanSidebar, loanCtaHref } from '@/app/(public)/finance/[seq]/_components/loan-sidebar';
import { KeyValueList } from '@/app/(public)/finance/_components/detail-parts';
import { MobileStickyCta } from '@/app/(public)/finance/_components/mobile-sticky-cta';

(globalThis as unknown as { React: typeof React }).React = React;
const r = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('finance detail', () => {
  it('LoanHero: PageHeader 띠 + eyebrow + 기관 줄 + 자금용도 태그 + 핵심 수치, 🏦 없음', () => {
    const h = r(createElement(LoanHero, {
      product: { finprdnm: '디딤돌대출', ofrinstnm: '한국주택금융공사', instCtg: '공공기관', usageTags: ['주거'] } as unknown as LoanProduct,
      headline: [{ key: 'lnlmt', label: '대출한도(만원)', value: '40000' }, { key: 'irt', label: '금리', value: '최초 5년간 1.35 이후 2.3' }],
    }));
    expect(h).toContain('border-b border-line bg-surface');
    expect(h).toContain('주거금융 · 대출상품');
    expect(h).toContain('한국주택금융공사 · 공공기관');
    expect(h).toContain('bg-sub-open-bg text-sub-open">주거');
    expect(h).toMatch(/<dt class="text-\[13px\] font-medium text-muted">대출한도\(만원\)<\/dt><dd class="[^"]*break-words[^"]*tabular-nums[^"]*">40000<\/dd>/);
    expect(h).toContain('min-w-0');
    expect(h).not.toContain('🏦');
  });
  it('LoanHero: 머리 수치가 없으면 stats 구분선 없음', () => {
    const h = r(createElement(LoanHero, { product: { finprdnm: 'X', ofrinstnm: null, instCtg: null, usageTags: [] } as unknown as LoanProduct, headline: [] }));
    expect(h).not.toContain('border-t border-fill pt-4');
  });
  it('KeyValueList: 180 라벨 열, dd break-words, 첫 줄 구분선 없음', () => {
    const h = r(createElement(KeyValueList, { items: [{ label: '소득', value: '부부합산 연소득 6천만원 이하' }, { label: '신용', value: 'CB점수 350점 이상' }] }));
    for (const c of ['md:grid-cols-[180px_minmax(0,1fr)]', 'first:border-t-0', 'border-t border-fill', 'min-w-0 break-words']) expect(h).toContain(c);
  });
  it('LoanSidebar: 흰 블록, 바로가기는 lg에서만, 링크 아닌 rltsite는 문구', () => {
    const p = { ofrinstnm: '한국주택금융공사', instCtg: '공공기관', targetTags: ['금융취약계층'] } as unknown as LoanProduct;
    const a = r(createElement(LoanSidebar, { product: p, rltsite: 'https://hf.go.kr' }));
    expect(a).toMatch(/<div class="hidden lg:block">[\s\S]*관련 사이트에서 보기 →/);
    expect(a).toContain('bg-brand');
    expect(a).toContain('lg:mt-0 md:p-5');
    expect(a).not.toContain('md:mt-0');
    const b = r(createElement(LoanSidebar, { product: p, rltsite: '취급은행 홈페이지' }));
    expect(b).toContain('관련 사이트');
    expect(b).toContain('취급은행 홈페이지');
    expect(b).not.toContain('<a ');
    for (const bad of ['var(--color-', 'rounded-xl', 'shadow']) expect(a).not.toContain(bad);
    expect(loanCtaHref('취급은행 홈페이지')).toBeNull();
    expect(loanCtaHref(null)).toBeNull();
    expect(loanCtaHref('www.hf.go.kr')).toBe('https://www.hf.go.kr');
  });
  it('MobileStickyCta: lg 미만 하단 고정, brand 1차 버튼', () => {
    const h = r(createElement(MobileStickyCta, { href: 'https://x.kr', children: '관련 사이트에서 보기 →' }));
    for (const c of ['sticky bottom-0', 'lg:hidden', 'bg-brand', 'target="_blank"', 'rel="noopener noreferrer"']) expect(h).toContain(c);
  });
});

describe('읽어야 하는 안내 문장 14px (spec §2.3)', () => {
  const src = (p: string) => readFileSync(p, 'utf8');
  it('대출 상세 면책 상자는 text-sm', () => {
    const t = src('app/(public)/finance/[seq]/page.tsx');
    expect(t).toMatch(/rounded-field bg-fill-subtle[^"]*text-sm[^"]*text-muted">\s*데이터 기준일/);
  });
  it('전세보증 목록 헤더 면책 span은 text-sm', () => {
    const t = src('app/(public)/jeonse-guarantee/page.tsx');
    expect(t).toMatch(/block text-sm font-medium text-muted">\s*\{dataAsOf/);
  });
});
