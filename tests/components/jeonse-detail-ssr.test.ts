import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JeonseHero } from '@/app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-hero';
import { JeonseSidebar } from '@/app/(public)/jeonse-guarantee/[grntDvcd]/_components/jeonse-sidebar';
import type { JeonseGuaranteeProduct } from '@prisma/client';

(globalThis as unknown as { React: typeof React }).React = React;

const r = (el: React.ReactElement) => renderToStaticMarkup(el);

const P = {
  grntDvcd: 'A1',
  rcmdProdNm: '청년전용 버팀목전세자금보증',
  rcmdGrntProdDvcd: '01',
  grntReqTrgtDvcd: '01',
  maxLoanLmtAmt: 200_000_000,
  rentGrntMaxLoanLmtRate: 80,
  exptGrfeRateCont: '연 0.02~0.04%',
} as unknown as JeonseGuaranteeProduct;

describe('JeonseHero', () => {
  it('빵부스러기 3단·h1·neutral 태그·핵심 수치 3칸(— 폴백)', () => {
    const h = r(createElement(JeonseHero, { product: P }));
    expect(h).toContain('<a href="/jeonse-guarantee">맞춤 전세보증 찾기</a>');
    expect(h).toContain('청년전용 버팀목전세자금보증</h1>');
    for (const l of ['상품 최대한도', '임차보증금 대비 한도비율', '예상 보증료율']) expect(h).toContain(`>${l}</dt>`);
    expect(h).toContain('>80%</dd>');
    expect(h).toContain('>2억원</dd>');
    expect(h).toContain('bg-fill text-ink-sub">일반(청년 포함)');
    expect(h).toContain('bg-fill text-ink-sub">청년');
    expect(r(createElement(JeonseHero, { product: { ...P, exptGrfeRateCont: null } }))).toContain('>—</dd>');
  });

  it('종류·대상이 없거나 대상이 전체면 태그 줄 없음', () => {
    const h = r(createElement(JeonseHero, { product: { ...P, rcmdGrntProdDvcd: null, grntReqTrgtDvcd: '00' } as unknown as JeonseGuaranteeProduct }));
    expect(h).not.toContain('bg-fill text-ink-sub');
    expect(h).not.toContain('전체');
  });
});

describe('JeonseSidebar', () => {
  it('흰 블록, 은행 neutral, HF 링크 lg만, 면책 14px fill-subtle', () => {
    const h = r(createElement(JeonseSidebar, { banks: ['우리은행', '국민은행'], contact: 'HF 1688-8114', guidUrl: 'https://hf.go.kr/x', updatedAt: new Date('2026-12-02T00:00:00Z') }));
    expect(h).toContain('bg-fill text-ink-sub">우리은행');
    expect(h).toMatch(/class="hidden lg:block[^"]*bg-brand[^"]*"[^>]*>HF에서 신청·자세히 보기 ↗/);
    expect(h).toMatch(/rounded-field bg-fill-subtle[^"]*text-sm[^"]*text-muted[^"]*">[^<]*2026\.12\.02/);
    expect(h).toContain('lg:mt-0 md:p-5');
    expect(h).not.toContain('md:mt-0');
    expect(h).toContain('실제와 다를 수 있습니다');
    expect(h).toContain('2026.12.02');
    expect(h).toContain('HF 1688-8114');
    for (const bad of ['var(--color-', 'text-[12px]', 'rounded-xl']) expect(h).not.toContain(bad);
    expect(r(createElement(JeonseSidebar, { banks: [], contact: null, guidUrl: null, updatedAt: new Date('2026-12-02T00:00:00Z') }))).not.toContain('<a ');
  });
});
