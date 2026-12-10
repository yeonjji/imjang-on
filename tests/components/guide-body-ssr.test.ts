import { readFileSync } from 'node:fs';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GuideBody } from '@/app/(public)/guide/[slug]/_components/guide-body';
import { BlockShell } from '@/app/(public)/guide/[slug]/_components/data-block';

// 컴포넌트는 자동 JSX 런타임을 쓰지만 vitest(esbuild)는 classic 런타임으로 변환한다. 전역 shim.
(globalThis as unknown as { React: typeof React }).React = React;

const r = renderToStaticMarkup;
const css = readFileSync('app/globals.css', 'utf8');

describe('GuideBody / BlockShell / guide-prose', () => {
  it('마크다운 조각은 board-prose + guide-prose, 표는 스크롤 래퍼 안', () => {
    const h = r(createElement(GuideBody, { body: '## 소제목\n본문\n\n| 가 | 나 | 다 | 라 | 마 | 바 | 사 | 아 |\n|---|--:|--:|--:|--:|--:|--:|--:|\n| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |' }));
    expect(h).toContain('<div class="board-prose guide-prose">');
    expect(h).toMatch(/<div class="overflow-x-auto"><table>/);
    expect(h).toContain('style="text-align:right"');
    expect(h).toMatch(/^<div class="mt-6 text-base leading-\[1\.8\] text-ink md:mt-\[26px\] md:text-\[17px\]">/);
    expect(h).not.toContain('var(--color-');
  });

  it('표식 없는 본문: 조각 하나, 표 없음(회귀 가드)', () => {
    const h = r(createElement(GuideBody, { body: '## 본문\n설명만 있습니다.' }));
    expect(h.match(/board-prose/g)).toHaveLength(1);
    expect(h).not.toContain('<table');
  });

  it('BlockShell: fill-subtle 블록, 13px 머리·기준일, 토큰만', () => {
    const h = r(createElement(BlockShell, { title: '충전 속도별 충전소 분포', note: 'N', sources: ['molit-rtms'], headers: ['구분', '개수'], rows: [['급속', 1234]], asOfText: '2026-11-12' }));
    expect(h).toMatch(/<section class="my-8 rounded-card border border-line bg-fill-subtle p-4 md:p-5">/);
    expect(h).toContain('<h3 class="text-base font-bold text-ink">충전 속도별 충전소 분포</h3>');
    expect(h).toContain('text-[13px] text-muted">데이터 기준일 2026.11.12');
    expect(h).toContain('>1,234<');
    expect(h).toContain('tabular-nums');
    for (const bad of ['var(--color-', 'bg-white', 'text-xs']) expect(h).not.toContain(bad);
  });

  it('globals.css: board-prose 원본 불변 + guide-prose 복합 선택자', () => {
    expect(css).toContain(".board-prose h2 {\n  font-size: 1.4rem;\n  font-weight: 800;\n  color: var(--color-blue-dark);");
    expect(css).toContain('.board-prose th { background: var(--color-soft); font-weight: 700; }');
    expect(css).toContain('.board-prose a { color: var(--color-blue); text-decoration: underline; }');
    const start = css.indexOf('.board-prose.guide-prose');
    const g = css.slice(start, css.indexOf('/* guide-prose 끝 */'));
    expect(start).toBeGreaterThan(css.indexOf('.board-prose strong'));
    for (const s of ['border-bottom: 0', 'var(--color-fill-subtle)', 'overflow-wrap: anywhere', 'tabular-nums', '@media (min-width: 48rem)', 'font-size: 22px'])
      expect(g).toContain(s);
    expect(g).not.toMatch(/--color-(blue|soft|text|blue-dark)\b/);
  });
});
