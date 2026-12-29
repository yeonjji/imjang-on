import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as unknown as { React: typeof React }).React = React;

// Radix Dialog는 포털이라 SSR에 나오지 않는다 — 구조만 확인하도록 통과형으로 대체한다.
vi.mock('@radix-ui/react-dialog', () => {
  const pass = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    Root: pass, Portal: pass, Overlay: pass, Content: pass, Title: pass,
    Close: ({ children, ...p }: Record<string, unknown>) => createElement('button', p, children as ReactNode),
  };
});

import { Modal } from '@/components/ui/modal';

describe('Modal', () => {
  it('아이콘뿐인 닫기 버튼에 접근 가능한 이름(닫기)이 있다', () => {
    const html = renderToStaticMarkup(
      createElement(Modal, { open: true, onOpenChange: () => {}, title: '제목', children: '본문' }),
    );
    expect(html).toContain('aria-label="닫기"');
  });
});
