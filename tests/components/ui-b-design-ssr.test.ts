import { describe, it, expect } from 'vitest';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Badge, dealTypeTone } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

(globalThis as unknown as { React: typeof React }).React = React;

const render = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('공통 UI B안 클래스', () => {
  it('Button primary/tertiary', () => {
    const p = render(createElement(Button, null, '확인'));
    expect(p).toContain('rounded-field');
    expect(p).toContain('bg-brand');
    expect(p).toContain('hover:bg-brand-strong');
    expect(p).not.toContain('rounded-full');
    expect(p).not.toContain('blue-dark');
    const t = render(createElement(Button, { variant: 'tertiary' }, '확인'));
    expect(t).toContain('bg-fill');
  });

  it('Chip active/inactive', () => {
    const a = render(createElement(Chip, { active: true }, '칩'));
    expect(a).toContain('aria-pressed="true"');
    expect(a).toContain('bg-brand-soft');
    expect(a).toContain('text-brand-strong');
    expect(a).toContain('shadow-[inset_0_0_0_1px_var(--color-brand-line)]');
    expect(a).not.toContain('bg-ink');
    const i = render(createElement(Chip, null, '칩'));
    expect(i).toContain('bg-fill');
    expect(i).toContain('rounded-chip');
  });

  it('Badge', () => {
    const d = render(createElement(Badge, { tone: 'sub-d1' }, 'D-1'));
    expect(d).toContain('rounded-tag');
    expect(d).toContain('bg-sub-d1-bg text-sub-d1');
    expect(render(createElement(Badge, { tone: 'blue' }, 'x'))).toContain('bg-brand-soft');
    expect(dealTypeTone('JEONSE')).toBe('deal-jeonse');
  });

  it('Card', () => {
    const c = render(createElement(Card, null, 'x'));
    expect(c).toContain('rounded-card border border-line');
    expect(c).not.toContain('shadow');
  });

  it('Input', () => {
    const i = render(createElement(Input));
    expect(i).toContain('rounded-field');
    expect(i).toContain('focus:border-brand');
    expect(i).toContain('focus:ring-brand-soft');
  });
});
