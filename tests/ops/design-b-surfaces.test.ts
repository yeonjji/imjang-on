import { describe, it, expect } from 'vitest';
import { transformClassName } from '@/scripts/codemod/design-b-surfaces';

describe('transformClassName', () => {
  it('rounded-[22px] → rounded-card, 그림자 → border border-line', () => {
    expect(transformClassName('rounded-[22px] bg-white p-6 shadow-[var(--shadow-soft)]')).toBe(
      'rounded-card bg-white p-6 border border-line',
    );
  });
  it('rounded-[var(--radius-card)] → rounded-card', () => {
    expect(transformClassName('rounded-[var(--radius-card)] p-4')).toBe('rounded-card p-4');
  });
  it('border가 이미 있으면 그림자만 삭제', () => {
    expect(transformClassName('border border-slate-200 shadow-[var(--shadow-soft)]')).toBe(
      'border border-slate-200',
    );
  });
  it('border-t 도 border로 인정', () => {
    expect(transformClassName('border-t shadow-[var(--shadow-soft)]')).toBe('border-t');
  });
  it('hover 그림자 → hover:border-brand', () => {
    expect(transformClassName('hover:shadow-[var(--shadow-soft)] transition')).toBe(
      'hover:border-brand transition',
    );
  });
  it('다른 variant 접두 그림자는 삭제(border 없으면 md:border md:border-line)', () => {
    expect(transformClassName('p-2 md:shadow-[var(--shadow-soft)]')).toBe('p-2 md:border md:border-line');
    expect(transformClassName('border p-2 md:shadow-[var(--shadow-soft)]')).toBe('border p-2');
  });
  it('rounded-full 은 그대로', () => {
    expect(transformClassName('rounded-full px-3')).toBe('rounded-full px-3');
  });
  it('중복 공백 없음', () => {
    expect(transformClassName('a shadow-[var(--shadow-soft)] b')).toBe('a border border-line b');
    expect(transformClassName('a md:shadow-[var(--shadow-soft)] border b')).toBe('a border b');
    expect(transformClassName('shadow-[var(--shadow-soft)] border b')).toBe('border b');
  });
});
