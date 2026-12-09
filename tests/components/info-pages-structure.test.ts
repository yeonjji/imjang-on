import { describe, it, expect, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

vi.hoisted(() => {
  // 페이지 모듈이 import 시점에 JSX를 평가하므로 shim을 import보다 먼저 건다.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (globalThis as unknown as { React: unknown }).React = require('react');
});

import AboutPage from '@/app/(public)/about/page';
import ContactPage from '@/app/(public)/contact/page';
import DataSourcePage from '@/app/(public)/data-source/page';
import { updateCycles } from '@/lib/data-update-cycles';
import { isAmenityPublic } from '@/lib/amenity/visibility';
import { dataSourcesByCategory } from '@/lib/data-sources';

const r = renderToStaticMarkup;
const NO = ['var(--color-', 'font-black', 'bg-white', 'max-w-2xl'];

describe('about', () => {
  const h = r(createElement(AboutPage));
  it('띠 + 첫 블록 + 섹션 8개 순서', () => {
    expect(h).toContain('border-b border-line bg-surface');
    const ids = [...h.matchAll(/<section id="(about-[a-z]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual([
      'about-services', 'about-operator', 'about-method', 'about-writing',
      'about-cycles', 'about-history', 'about-errors', 'about-funding',
    ]);
    expect(h.indexOf('공공데이터를 자체 수집·정제·결합해')).toBeLessThan(h.indexOf('id="about-services"'));
    for (const b of NO) expect(h).not.toContain(b);
  });
  it('갱신 주기 표는 updateCycles 행 그대로, 블록 안 구분선 fill', () => {
    for (const c of updateCycles(isAmenityPublic())) expect(h).toContain(`>${c.cycle}</td>`);
    expect(h).toContain('border-b border-fill last:border-b-0');
    expect(h).toContain('overflow-x-auto');
  });
});

describe('contact', () => {
  const h = r(createElement(ContactPage));
  it('띠 + 섹션 3개 순서 + 이메일 줄', () => {
    expect(h).toContain('border-b border-line bg-surface');
    const ids = [...h.matchAll(/<section id="(contact-[a-z]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual(['contact-types', 'contact-steps', 'contact-operator']);
    expect(h).toContain('<p class="mt-3 text-lg font-bold text-ink">');
    expect(h.indexOf('mailto:')).toBeLessThan(h.indexOf('id="contact-types"'));
    for (const b of NO) expect(h).not.toContain(b);
  });
  it('표 머리선 line, 행 구분선 fill', () => {
    expect(h).toContain('border-b border-line');
    expect(h).toContain('border-b border-fill last:border-b-0');
  });
});

describe('data-source', () => {
  it('설명은 띠, 분류마다 섹션, 행 구분선, 면책은 fill-subtle 블록', () => {
    const h = r(createElement(DataSourcePage));
    expect(h).toMatch(/<p class="mt-1 text-sm text-ink-sub[^"]*">임장ON은 아래 공공데이터/);
    expect(h.match(/<section id="source-\d+"/g)).toHaveLength(dataSourcesByCategory().length);
    expect(h).toContain('min-w-0 break-keep border-t border-fill py-3');
    expect(h).toMatch(/class="[^"]*bg-fill-subtle[^"]*"[^>]*><p>본 서비스는 공공누리/);
    for (const b of [...NO, 'uppercase']) expect(h).not.toContain(b);
  });
});
